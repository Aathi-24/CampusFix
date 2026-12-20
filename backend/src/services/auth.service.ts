import jwt, { SignOptions } from 'jsonwebtoken';
import { CookieOptions } from 'express';
import { User, IUser } from '../models/User';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';
import { ROLES } from '../utils/constants';

export function signAuthToken(user: IUser): string {
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  };
  return jwt.sign(
    { userId: user._id.toString(), role: user.role },
    env.JWT_SECRET,
    options
  );
}

export function getAuthCookieOptions(): CookieOptions {
  const isProd = env.NODE_ENV === 'production';
  const sameSite = env.COOKIE_SAMESITE || (env.COOKIE_NAME === '__session' ? 'lax' : isProd ? 'none' : 'lax');
  return {
    httpOnly: true,
    secure: isProd,
    sameSite,
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    path: '/',
  };
}

export function sanitizeUser(user: IUser) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    department: user.department,
    phone: user.phone || '',
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function registerStudent(input: {
  name: string;
  email: string;
  password: string;
  department: string;
  phone?: string;
}) {
  const existing = await User.findOne({ email: input.email.toLowerCase() });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  // Public registration always creates STUDENT accounts only
  const user = await User.create({
    name: input.name,
    email: input.email.toLowerCase(),
    password: input.password,
    department: input.department,
    phone: input.phone || undefined,
    role: ROLES.STUDENT,
    isActive: true,
  });

  const token = signAuthToken(user);
  return { user: sanitizeUser(user), token };
}

export async function loginUser(input: { email: string; password: string }) {
  const user = await User.findOne({ email: input.email.toLowerCase() }).select('+password');
  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (!user.isActive) {
    throw new AppError('Your account has been deactivated. Contact an administrator.', 403);
  }

  const isMatch = await user.comparePassword(input.password);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401);
  }

  const token = signAuthToken(user);
  return { user: sanitizeUser(user), token };
}
