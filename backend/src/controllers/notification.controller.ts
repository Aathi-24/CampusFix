import { NextFunction, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import * as notificationService from '../services/notification.service';
import { sendSuccess } from '../utils/apiResponse';

export async function getNotifications(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const page = Math.max(1, parseInt((req.query.page as string) || '1', 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt((req.query.limit as string) || '20', 10) || 20));
    const result = await notificationService.listUserNotifications(req.user!._id, page, limit);
    return sendSuccess(res, 200, 'Notifications retrieved', result);
  } catch (error) {
    next(error);
  }
}

export async function markAsRead(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const notification = await notificationService.markNotificationAsRead(
      String(req.params.id),
      req.user!._id
    );
    return sendSuccess(res, 200, 'Notification marked as read', { notification });
  } catch (error) {
    next(error);
  }
}

export async function markAllAsRead(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await notificationService.markAllNotificationsAsRead(req.user!._id);
    return sendSuccess(res, 200, 'All notifications marked as read', result);
  } catch (error) {
    next(error);
  }
}
