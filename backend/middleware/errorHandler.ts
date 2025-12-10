import { Request, Response, NextFunction } from 'express';

// 1. Custom Error Object
export class AppError extends Error {
  statusCode: number;
  
  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
    Error.captureStackTrace(this, this.constructor);
  }
}

// 2. Helper function to create errors easily
export const createError = (message: string, statusCode: number) => {
  return new AppError(message, statusCode);
};

// 3. The actual Middleware that Express uses
export const errorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
  const statusCode = err.statusCode || 500;
  const message = err.message || "Internal Server Error";

  // Log the error in your terminal so you can see it
  console.error(`❌ Error: ${message}`);

  res.status(statusCode).json({
    success: false,
    message: message,
    // Only show detailed stack trace if we are in development mode
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
};