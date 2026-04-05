// 1. Load Environment Variables (Robust Fix)
import dotenv from 'dotenv';
import path from 'path';

// Force load from the backend root directory (one level up from src)
const result = dotenv.config({ path: path.resolve(__dirname, '../.env') });

if (result.error) {
  // If that fails, try default (in case running from root)
  dotenv.config();
}

console.log("Current Directory:", __dirname);
console.log("Loaded GOOGLE_API_KEY:", process.env.GOOGLE_API_KEY ? "✅ Yes" : "❌ No");

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { createServer } from 'http';
import { Server } from 'socket.io';
import rateLimit from 'express-rate-limit';
import { PrismaClient } from '@prisma/client';
import { createClient, RedisClientType } from 'redis';

// Import routes
import authRoutes from './routes/auth';
import marketRoutes from './routes/markets';
import portfolioRoutes from './routes/portfolio';
import aiRoutes from './routes/ai';
import documentRoutes from './routes/documents';
import analysisRoutes from './routes/analysis';

// Import middleware
import { errorHandler } from './middleware/errorHandler';
import { authenticateToken } from './middleware/auth';

// Import services
import { MarketDataService } from './services/MarketDataService';
import { AIService } from './services/AIService';
import { DocumentService } from './services/DocumentService';
import { AnalysisService } from './services/AnalysisService';

// Validate critical environment variables
if (!process.env.DATABASE_URL) {
  console.warn('⚠️  DATABASE_URL not set. Using default or will fail on connection.');
}
if (!process.env.GOOGLE_API_KEY) {
  console.error('❌ GOOGLE_API_KEY is missing! AI features will fail.');
  process.exit(1); 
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

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'), // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'),
  message: 'Too many requests from this IP, please try again later.'
});

// Middleware
app.use(helmet());
app.use(morgan('dev'));
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(limiter);

// Start Server Logic
const startServer = async () => {
  try {
    // 1. Connect to Redis
    try {
      await redisClient.connect();
      console.log('✅ Connected to Redis');
    } catch (redisError: any) {
      console.error('❌ Failed to connect to Redis:', redisError.message);
      console.warn('⚠️  Continuing without Redis cache. Some features may be limited.');
    }
    
    // 2. Connect to Database (MongoDB)
    try {
      await prisma.$connect();
      console.log('✅ Connected to Database');
    } catch (dbError: any) {
      console.error('❌ Failed to connect to Database:', dbError.message);
      throw dbError; // Critical failure
    }

    // 3. Initialize Services (Order matters!)
    const aiService = new AIService();
    const marketDataService = new MarketDataService(prisma, redisClient);
    const documentService = new DocumentService(prisma, aiService, redisClient);
    const analysisService = new AnalysisService(prisma, aiService, marketDataService);

    // 4. Make services available globally
    app.locals.prisma = prisma;
    app.locals.redis = redisClient;
    app.locals.marketDataService = marketDataService;
    app.locals.aiService = aiService;
    app.locals.documentService = documentService;
    app.locals.analysisService = analysisService;
    app.locals.io = io;

    // 5. Register Routes
    app.use('/api/auth', authRoutes);
    app.use('/api/markets', marketRoutes);
    app.use('/api/portfolio', authenticateToken, portfolioRoutes); // Protected
    app.use('/api/ai', authenticateToken, aiRoutes); // Protected
    app.use('/api/documents', authenticateToken, documentRoutes); // Protected
    app.use('/api/analysis', analysisRoutes); // Public analysis endpoints

    // Health check
    app.get('/health', (req, res) => {
      res.json({ 
        status: 'OK', 
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
      });
    });

    // Error handling
    app.use(errorHandler);

    // Socket.io
    io.on('connection', (socket) => {
      console.log('Client connected:', socket.id);
      socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id);
      });
    });

    const PORT = process.env.PORT || 5000;
    
    server.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📊 Market Service: Ready`);
      console.log(`🤖 AI Service: Ready (Gemini + Pinecone)`);
    });

  } catch (error: any) {
    console.error('❌ Server startup failed:', error.message);
    process.exit(1);
  }
};

startServer();

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received. Shutting down...');
  await prisma.$disconnect();
  await redisClient.quit();
  server.close(() => console.log('Process terminated'));
});

export default app;