import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { USER_ROLES } from '../utils/constants.js';

const BCRYPT_SALT_ROUNDS = 10;

/**
 * Signs a compact JWT containing only the user's id (sub) and role.
 */
export function signAuthToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

/**
 * Strips sensitive fields so only safe user metadata leaves the service layer.
 */
function toSafeUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

/**
 * Registers a new customer account. Role is always forced to CUSTOMER server-side.
 */
export async function registerUser({ name, email, password }) {
  try {
    if (!name || !email || !password) {
      throw new AppError('Name, email, and password are required', 400, 'VALIDATION_ERROR');
    }

    if (typeof password !== 'string' || password.length < 8) {
      throw new AppError('Password must be at least 8 characters long', 400, 'VALIDATION_ERROR');
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      throw new AppError('An account with this email already exists', 409, 'EMAIL_ALREADY_EXISTS');
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      passwordHash,
      role: USER_ROLES.CUSTOMER,
    });

    const token = signAuthToken(user);
    return { user: toSafeUser(user), token };
  } catch (err) {
    if (err instanceof AppError || err.code === 11000 || err.name === 'ValidationError') {
      throw err;
    }
    throw new AppError(`Registration failed: ${err.message}`, 500, 'AUTH_REGISTER_ERROR');
  }
}

/**
 * Authenticates a user by email and password using a generic error message
 * so attackers cannot enumerate registered email addresses.
 */
export async function loginUser({ email, password }) {
  try {
    if (!email || !password) {
      throw new AppError('Email and password are required', 400, 'VALIDATION_ERROR');
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

    if (!user) {
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    const isMatch = await user.comparePassword(String(password));
    if (!isMatch) {
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    const token = signAuthToken(user);
    return { user: toSafeUser(user), token };
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    throw new AppError(`Login failed: ${err.message}`, 500, 'AUTH_LOGIN_ERROR');
  }
}
