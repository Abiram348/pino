import express from 'express';
import Joi from 'joi';
import { createError } from '../middleware/errorHandler';
import { authenticate } from '../middleware/auth'; // ✅ Fixed Import
import {
  register,
  login,
  verifyOTP,
  googleLogin,
  setPin,
  verifyPin,
  updateProfile
} from '../controllers/authController';

const router = express.Router();

// --- Joi Schemas ---
const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  username: Joi.string().alphanum().min(3).max(30).required(),
  password: Joi.string().min(6).required(),
  confirmPassword: Joi.any().valid(Joi.ref('password')).required().messages({
    "any.only": "Passwords do not match"
  }),
  firstName: Joi.string().min(1).max(50).required(),
  lastName: Joi.string().min(1).max(50).required()
});

const loginSchema = Joi.object({
  email: Joi.string().required(), // Accepts Username or Email
  password: Joi.string().required()
});

const otpSchema = Joi.object({
  email: Joi.string().email().required(),
  otp: Joi.string().length(6).required()
});

const googleSchema = Joi.object({
  credential: Joi.string().required()
});

const pinSchema = Joi.object({
  userId: Joi.string().required(),
  pin: Joi.string().length(4).pattern(/^[0-9]+$/).required()
});

// --- Middleware for Validation ---
const validate = (schema: Joi.ObjectSchema) => (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const { error } = schema.validate(req.body);
  if (error) return next(createError(error.details[0].message, 400));
  next();
};

// --- ROUTES ---
router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.post('/verify-otp', validate(otpSchema), verifyOTP);
router.post('/google', validate(googleSchema), googleLogin);
router.post('/set-pin', validate(pinSchema), setPin);
router.post('/verify-pin', validate(pinSchema), verifyPin);

// ✅ Added 'authenticate' middleware here to fix the crash
router.put('/profile', authenticate, updateProfile);

export default router;