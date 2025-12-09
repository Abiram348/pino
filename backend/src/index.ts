import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server } from 'socket.io';
import rateLimit from 'express-rate-limit';
import { PrismaClient } from '@prisma/client';
import { createClient, RedisClientType } from 'redis';
import Bull from 'bull';

// Import routes
import authRoutes from './routes/auth';
import marketRoutes from './routes/markets';
import portfolioRoutes from './routes/portfolio';
import aiRoutes from './routes/ai';
import companyRoutes from './routes/companies';
import documentRoutes from './routes/documents';

// Import middleware
import { errorHandler } from './middleware/errorHandler';
import { authenticateToken } from './middleware/auth';

// Import services
import { MarketDataService } from './services/MarketDataService';
import { AIService } from './services/AIService';
import { DocumentService } from './services/DocumentService';

// Load environment variables
dotenv.config();

// Validate critical environment variables
if (!process.env.DATABASE_URL) {
  console.warn('⚠️  DATABASE_URL not set. Using default or will fail on connection.');
}
if (!process.env.REDIS_URL) {
  console.warn('⚠️  REDIS_URL not set. Using default redis://localhost:6379');
}
if (!process.env.JWT_SECRET) {
  console.warn('⚠️  JWT_SECRET not set. Authentication will fail!');
}

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    methods: ['GET', 'POST']
  }
});

// Initialize services
const prisma = new PrismaClient();
const redisClient = createClient({ 
  url: process.env.REDIS_URL || 'redis://localhost:6379',
  socket: {
    reconnectStrategy: (retries) => {
      if (retries > 10) {
        console.error('❌ Redis reconnection failed after 10 attempts');
        return new Error('Redis connection failed');
      }
      return Math.min(retries * 100, 3000);
    }
  }
}) as RedisClientType<any>;
const marketQueue = new Bull('market data', process.env.REDIS_URL || 'redis://localhost:6379');

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'), // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'),
  message: 'Too many requests from this IP, please try again later.'
});

// Middleware
app.use(helmet());
app.use(compression());
app.use(morgan('combined'));
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(limiter);

// Initialize services
const marketDataService = new MarketDataService(prisma, redisClient);
const aiService = new AIService();
const documentService = new DocumentService(prisma, aiService);

// Make services available to routes
app.locals.prisma = prisma;
app.locals.redis = redisClient;
app.locals.marketDataService = marketDataService;
app.locals.aiService = aiService;
app.locals.documentService = documentService;
app.locals.io = io;

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/markets', marketRoutes);
app.use('/api/portfolio', authenticateToken, portfolioRoutes);
app.use('/api/ai', authenticateToken, aiRoutes);
app.use('/api/companies', companyRoutes);
app.use('/api/documents', authenticateToken, documentRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  
  socket.on('subscribe', (symbol: string) => {
    socket.join(`market:${symbol}`);
    console.log(`Client ${socket.id} subscribed to ${symbol}`);
  });
  
  socket.on('unsubscribe', (symbol: string) => {
    socket.leave(`market:${symbol}`);
    console.log(`Client ${socket.id} unsubscribed from ${symbol}`);
  });
  
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// Background jobs
marketQueue.process('update-market-data', async (job) => {
  const { symbol } = job.data;
  try {
    const marketData = await marketDataService.getRealTimeQuote(symbol);
    io.to(`market:${symbol}`).emit('market-update', marketData);
  } catch (error) {
    console.error('Error updating market data:', error);
  }
});

// Error handling middleware
app.use(errorHandler);

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully');
  await prisma.$disconnect();
  await redisClient.quit();
  server.close(() => {
    console.log('Process terminated');
  });
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully');
  await prisma.$disconnect();
  await redisClient.quit();
  server.close(() => {
    console.log('Process terminated');
  });
});

const PORT = process.env.PORT || 3001;

// Start server
const startServer = async () => {
  try {
    // Connect to Redis with error handling
    try {
      await redisClient.connect();
      console.log('✅ Connected to Redis');
    } catch (redisError: any) {
      console.error('❌ Failed to connect to Redis:', redisError.message);
      console.warn('⚠️  Continuing without Redis cache. Some features may be limited.');
    }
    
    // Connect to PostgreSQL with error handling
    try {
      await prisma.$connect();
      console.log('✅ Connected to PostgreSQL');
    } catch (dbError: any) {
      console.error('❌ Failed to connect to PostgreSQL:', dbError.message);
      console.error('💡 Make sure PostgreSQL is running and DATABASE_URL is correct');
      throw dbError; // Database is critical, so we should exit
    }
    
    server.listen(PORT, () => {
      console.log(`🚀 Fino Backend Server running on port ${PORT}`);
      console.log(`📊 Market data service initialized`);
      console.log(`🤖 AI service initialized`);
      console.log(`📄 Document service initialized`);
    });
  } catch (error: any) {
    console.error('❌ Failed to start server:', error.message);
    console.error('Stack:', error.stack);
    process.exit(1);
  }
};

startServer();

export default app;
