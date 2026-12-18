import { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import {
  getAuthCookieOptions,
  loginUser,
  registerStudent,
  sanitizeUser,
} from '../services/auth.service';
import { sendSuccess } from '../utils/apiResponse';

export async function register(req: Request, res: Response, next: NextFunction) {
  try {
    const { user, token } = await registerStudent(req.body);
    res.cookie(env.COOKIE_NAME, token, getAuthCookieOptions());
    return sendSuccess(res, 201, 'Registration successful', { user });
  } catch (error) {
    next(error);
  }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const { user, token } = await loginUser(req.body);
    res.cookie(env.COOKIE_NAME, token, getAuthCookieOptions());
    return sendSuccess(res, 200, 'Login successful', { user });
  } catch (error) {
    next(error);
  }
}

export async function logout(_req: Request, res: Response) {
  const isProd = env.NODE_ENV === 'production';
  res.clearCookie(env.COOKIE_NAME, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
  });
  return sendSuccess(res, 200, 'Logged out successfully', null);
}

export async function getMe(req: AuthenticatedRequest, res: Response) {
  return sendSuccess(res, 200, 'Current user retrieved', {
    user: sanitizeUser(req.user!),
  });
}
