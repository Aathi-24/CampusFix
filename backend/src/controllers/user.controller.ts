import { NextFunction, Response } from 'express';
import mongoose from 'mongoose';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { User } from '../models/User';
import { sanitizeUser } from '../services/auth.service';
import { AppError } from '../utils/AppError';
import { sendSuccess } from '../utils/apiResponse';
import { ROLES } from '../utils/constants';

export async function listUsers(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const role = req.query.role as string | undefined;
    const isActive = req.query.isActive as string | undefined;
    const search = req.query.search as string | undefined;

    const filter: Record<string, unknown> = {};
    if (role && Object.values(ROLES).includes(role as (typeof ROLES)[keyof typeof ROLES])) {
      filter.role = role;
    }
    if (isActive === 'true') filter.isActive = true;
    if (isActive === 'false') filter.isActive = false;
    if (search && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [{ name: regex }, { email: regex }, { department: regex }];
    }

    const users = await User.find(filter).sort({ createdAt: -1 });
    return sendSuccess(res, 200, 'Users retrieved', {
      users: users.map(sanitizeUser),
    });
  } catch (error) {
    next(error);
  }
}

export async function getUserById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError('Invalid user ID.', 400);
    }
    if (req.user!.role !== ROLES.ADMIN && req.user!._id.toString() !== id) {
      throw new AppError('You do not have permission to view this user.', 403);
    }

    const user = await User.findById(id);
    if (!user) {
      throw new AppError('User not found.', 404);
    }
    return sendSuccess(res, 200, 'User retrieved', { user: sanitizeUser(user) });
  } catch (error) {
    next(error);
  }
}

export async function createStaffAccount(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { name, email, password, department, phone, role } = req.body;
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      throw new AppError('An account with this email already exists.', 409);
    }

    const staff = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      department,
      phone: phone || undefined,
      role: role || ROLES.STAFF,
      isActive: true,
    });

    return sendSuccess(res, 201, 'Staff account created successfully', {
      user: sanitizeUser(staff),
    });
  } catch (error) {
    next(error);
  }
}

export async function updateUserStatus(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const id = String(req.params.id);
    const { isActive } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError('Invalid user ID.', 400);
    }

    if (req.user!._id.toString() === id && !isActive) {
      throw new AppError('You cannot deactivate your own administrator account.', 400);
    }

    const user = await User.findByIdAndUpdate(id, { isActive }, { new: true });
    if (!user) {
      throw new AppError('User not found.', 404);
    }

    return sendSuccess(
      res,
      200,
      `User account ${isActive ? 'activated' : 'deactivated'} successfully`,
      { user: sanitizeUser(user) }
    );
  } catch (error) {
    next(error);
  }
}

export async function updateUserProfile(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError('Invalid user ID.', 400);
    }

    if (req.user!.role !== ROLES.ADMIN && req.user!._id.toString() !== id) {
      throw new AppError('You can only update your own profile.', 403);
    }

    const updates: Record<string, unknown> = {};
    if (req.body.name !== undefined) updates.name = req.body.name;
    if (req.body.department !== undefined) updates.department = req.body.department;
    if (req.body.phone !== undefined) updates.phone = req.body.phone || undefined;

    const user = await User.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
    if (!user) {
      throw new AppError('User not found.', 404);
    }

    return sendSuccess(res, 200, 'Profile updated successfully', {
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
}
