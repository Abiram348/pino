import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import nodemailer from 'nodemailer';
import { OAuth2Client } from 'google-auth-library';
import { createError } from '../middleware/errorHandler';

const prisma = new PrismaClient();
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// --- EMAIL CONFIGURATION ---
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS, // App Password
  },
});

// Helper: Generate Token
const generateToken = (userId: string, email: string) => {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) throw new Error('JWT_SECRET is not configured');
  
  return jwt.sign({ userId, email }, jwtSecret, {
    expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as SignOptions['expiresIn']
  });
};

// Helper: Generate OTP
const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

// --- 1. REGISTER (Send OTP) ---
export const register = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, username, password, firstName, lastName } = req.body;

    const existingUser = await prisma.user.findFirst({
      where: { OR: [{ email }, { username }] }
    });

    if (existingUser) {
      throw createError('User with this email or username already exists', 409);
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const otp = generateOTP();
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 mins

    // Create User (NOT Verified)
    await prisma.user.create({
      data: {
        email,
        username,
        password: hashedPassword,
        firstName,
        lastName,
        isVerified: false,
        otp,
        otpExpires
      }
    });

    // Send Email
    await transporter.sendMail({
      from: `"Pino Security" <${process.env.SMTP_USER}>`,
      to: email,
      subject: 'Verify your Pino Account',
      html: `<h3>Your Verification Code:</h3><h1>${otp}</h1><p>Expires in 10 minutes.</p>`
    });

    res.status(201).json({ 
      success: true, 
      message: 'Registration successful. OTP sent to email.',
      data: {
        token: null,  
        user: {
          email: email,
          username: username
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// --- 2. VERIFY OTP ---
export const verifyOTP = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, otp } = req.body;

    // Use findFirst instead of findUnique to ensure we get the latest data structure with 'pin'
    const user = await prisma.user.findFirst({ where: { email } });

    if (!user || user.otp !== otp || !user.otpExpires || user.otpExpires < new Date()) {
      throw createError('Invalid or expired OTP', 400);
    }

    // Activate User & Clear OTP
    const updatedUser = await prisma.user.update({
      where: { email },
      data: { isVerified: true, otp: null, otpExpires: null }
    });

    const token = generateToken(updatedUser.id, updatedUser.email);

    // Remove password from the user object before sending to frontend
    const { password: _, ...userWithoutPassword } = updatedUser;

    res.json({
      success: true,
      message: 'Account verified successfully',
      data: { 
        user: userWithoutPassword,
        token 
      }
    });
  } catch (error) {
    next(error);
  }
};

// --- 3. LOGIN (Password + PIN flow; no OTP) ---
export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body;
    const identifier = email; // email or username

    // 1. Find user by Email OR Username
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: identifier },
          { username: identifier }
        ]
      }
    });

    if (!user) throw createError('Invalid credentials', 401);
    if (!user.isVerified) throw createError('Please verify your email first', 403);
    if (!user.isActive) throw createError('Account is deactivated', 401);

    // 4. Check Password
    const isValid = await bcrypt.compare(password, user.password!);
    if (!isValid) throw createError('Invalid credentials', 401);

    // 5. Issue token immediately; frontend will prompt for PIN to unlock
    const token = generateToken(user.id, user.email);

    // Remove password before sending
    const { password: _password, ...safeUser } = user;

    res.json({
      success: true,
      message: 'Login successful',
      data: { 
        user: safeUser,
        token,
        requiresPin: !user.pin // true if user has not set a PIN yet
      }
    });

  } catch (error) {
    next(error);
  }
};

// --- 4. GOOGLE LOGIN ---
export const googleLogin = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { credential } = req.body;

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    if (!payload || !payload.email) throw createError('Invalid Google Token', 400);

    const { email, given_name, family_name, sub: googleId } = payload;

    let user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      // Create new verified user
      user = await prisma.user.create({
        data: {
          email,
          firstName: given_name || 'User',
          lastName: family_name || '',
          username: email.split('@')[0] + Math.floor(Math.random() * 10000),
          password: await bcrypt.hash(Math.random().toString(36), 10), // Random password
          googleId,
          isVerified: true,
          isActive: true
        }
      });
    } else if (!user.googleId) {
      // Link Google ID
      user = await prisma.user.update({
        where: { email },
        data: { googleId, isVerified: true }
      });
    }

    const token = generateToken(user.id, user.email);
    const { password: _, ...userWithoutPassword } = user; // Clean user object

    res.json({
      success: true,
      message: 'Google login successful',
      data: { user: userWithoutPassword, token }
    });
  } catch (error) {
    next(error);
  }
};

// --- 5. SET PIN (First Time Setup) ---
export const setPin = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId, pin } = req.body;

    if (!pin || pin.length !== 4) {
      throw createError('PIN must be exactly 4 digits', 400);
    }

    // Hash the PIN for security
    const hashedPin = await bcrypt.hash(pin, 10);

    await prisma.user.update({
      where: { id: userId },
      data: { pin: hashedPin }
    });

    res.json({
      success: true,
      message: 'PIN set successfully'
    });
  } catch (error) {
    next(error);
  }
};

// --- 6. VERIFY PIN (Unlock App) ---
export const verifyPin = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId, pin } = req.body;

    const user = await prisma.user.findFirst({ where: { id: userId } });
    if (!user || !user.pin) throw createError('PIN not found', 404);

    const isValid = await bcrypt.compare(pin, user.pin);
    if (!isValid) throw createError('Invalid PIN', 401);

    res.json({
      success: true,
      message: 'PIN verified'
    });
  } catch (error) {
    next(error);
  }
};

// --- 7. UPDATE PROFILE ---
export const updateProfile = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authUser = (req as any).user;
    if (!authUser) {
      throw createError('Unauthorized', 401);
    }

    const { firstName, lastName, username, email } = req.body;

    const updatedUser = await prisma.user.update({
      where: { id: authUser.id },
      data: {
        firstName,
        lastName,
        username,
        // email updates can be restricted later; for now, keep current email
      }
    });

    const { password: _, ...safeUser } = updatedUser;

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: { user: safeUser }
    });
  } catch (error) {
    next(error);
  }
};

