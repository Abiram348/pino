// 1. Load Environment Variables
import dotenv from 'dotenv';
import path from 'path';

// Load .env from root
const result = dotenv.config({ path: path.resolve(__dirname, '../.env') });
if (result.error) dotenv.config();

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

// ✅ FIX: Changed './routes/market' -> './routes/markets'
// This matches your actual filename (markets.ts)
import authRoutes from './routes/auth';
import marketRoutes from './routes/markets';

import portfolioRoutes from './routes/portfolio';
import aiRoutes from './routes/ai';
import documentRoutes from './routes/documents';

import { errorHandler } from './middleware/errorHandler';
import { authenticate } from './middleware/auth';

import { MarketDataService } from './services/MarketDataService';
import { AIService } from './services/AIService';
import { DocumentService } from './services/DocumentService';

if (!process.env.DATABASE_URL) console.warn('⚠️  DATABASE_URL not set.');
if (!process.env.GOOGLE_API_KEY) console.warn('⚠️  GOOGLE_API_KEY is missing! AI features disabled.');

const app = express();
const server = createServer(app);

// --- CHANGED: Dynamic CORS for Socket.IO ---
const io = new Server(server, {
  cors: {
    origin: (origin, callback) => {
      // Allow any localhost origin for WebSockets
      if (!origin || origin.startsWith('http://localhost:')) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'), false);
    },
    methods: ['GET', 'POST']
  }
});

// Initialize Clients
const prisma = new PrismaClient();
const redisClient = createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379',
  socket: {
    reconnectStrategy: (retries) => {
      if (retries > 10) return new Error('Redis connection failed');
      return Math.min(retries * 100, 3000);
    }
  }
}) as RedisClientType<any>;

// Middleware
app.use(helmet());
app.use(morgan('dev'));

// --- CHANGED: Dynamic CORS for Express API ---
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    // ALLOW ANY LOCALHOST PORT (3000, 3001, 3002, etc.)
    if (origin.startsWith("http://localhost:")) {
      return callback(null, true);
    }
    
    // Block anything else
    const msg = 'The CORS policy for this site does not allow access from the specified Origin.';
    return callback(new Error(msg), false);
  },
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 5000 }));

const startServer = async () => {
  try {
    // 1. Connect Redis
    try {
      await redisClient.connect();
      console.log('✅ Connected to Redis');
    } catch (e: any) {
      console.error('❌ Redis failed:', e.message);
    }

    // 2. Connect Database
    try {
      await prisma.$connect();
      console.log('✅ Connected to Database');
    } catch (e: any) {
      console.error('❌ Database failed:', e.message);
      throw e;
    }

    // 3. Init Services
    const aiService = new AIService();
    const marketDataService = new MarketDataService(prisma, redisClient);
    const documentService = new DocumentService(prisma, aiService, redisClient);

    // 4. Globals
    app.locals.prisma = prisma;
    app.locals.redis = redisClient;
    app.locals.marketDataService = marketDataService;
    app.locals.aiService = aiService;
    app.locals.documentService = documentService;
    app.locals.io = io;

    // 5. Routes
    app.use('/api/auth', authRoutes);
    app.use('/api/markets', marketRoutes); // ✅ Uses the correct plural import
    app.use('/api/portfolio', authenticate, portfolioRoutes);
    app.use('/api/ai', authenticate, aiRoutes);
    app.use('/api/documents', authenticate, documentRoutes);

    app.get('/health', (req, res) => res.json({ status: 'OK', uptime: process.uptime() }));
    app.use(errorHandler);

    // 6. Start
    const PORT = process.env.PORT || 5001;
    server.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📊 Market Service: Ready`);
    });

  } catch (error: any) {
    console.error('❌ Startup failed:', error.message);
    process.exit(1);
  }
};

startServer();

process.on('SIGTERM', async () => {
  await prisma.$disconnect();
  await redisClient.quit();
  server.close();
});

export default app;