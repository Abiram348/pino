import dotenv from 'dotenv';
dotenv.config(); // Load environment variables first

import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import authRoutes from './src/routes/auth'; // Import your new auth routes
import { errorHandler } from './middleware/errorHandler'; // Import your error handler

// --- CONFIGURATION ---
const app = express();
const PORT = process.env.PORT || 5001;

// --- MIDDLEWARE ---
app.use(cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    credentials: true
}));
app.use(express.json()); // Allow parsing JSON bodies

// --- ROUTES ---
// Mount the auth routes at /auth
// Example: POST /auth/google, POST /auth/login
app.use('/api/auth', authRoutes);

// Test Route
app.get('/', (req: Request, res: Response) => {
    res.send('✅ Pino API is running (TypeScript)');
});

// --- ERROR HANDLING ---
// This must be the last middleware used
app.use(errorHandler);

// --- START SERVER ---
app.listen(PORT, () => {
    console.log(`\n🚀 Server running on port ${PORT}`);
    console.log(`   - Frontend: ${process.env.FRONTEND_URL}`);
    console.log(`   - Database: Prisma (Connected via Client)`);
    console.log(`   - Auth Mode: TypeScript Enabled\n`);
});