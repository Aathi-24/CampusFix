import mongoose from 'mongoose';
import { Notification } from '../models/Notification';
import { User } from '../models/User';
import { NotificationType, ROLES } from '../utils/constants';
import { AppError } from '../utils/AppError';

interface CreateNotificationInput {
  recipient: mongoose.Types.ObjectId | string;
  title: string;
  message: string;
  type: NotificationType;
  relatedComplaint?: mongoose.Types.ObjectId | string | null;
}

export async function createNotification(input: CreateNotificationInput) {
  return Notification.create({
    recipient: input.recipient,
    title: input.title,
    message: input.message,
    type: input.type,
    relatedComplaint: input.relatedComplaint ?? null,
  });
}

export async function notifyAdmins(
  title: string,
  message: string,
  type: NotificationType,
  relatedComplaint?: mongoose.Types.ObjectId | string | null
) {
  const admins = await User.find({ role: ROLES.ADMIN, isActive: true }).select('_id');
  if (admins.length === 0) return;

  await Notification.insertMany(
    admins.map((admin) => ({
      recipient: admin._id,
      title,
      message,
      type,
      relatedComplaint: relatedComplaint ?? null,
    }))
  );
}

export async function listUserNotifications(
  userId: mongoose.Types.ObjectId | string,
  page = 1,
  limit = 20
) {
  const skip = (page - 1) * limit;
  const [items, total, unreadCount] = await Promise.all([
    Notification.find({ recipient: userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('relatedComplaint', 'complaintId title status'),
    Notification.countDocuments({ recipient: userId }),
    Notification.countDocuments({ recipient: userId, isRead: false }),
  ]);

  return {
    notifications: items,
    unreadCount,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

export async function markNotificationAsRead(
  notificationId: string,
  userId: mongoose.Types.ObjectId | string
) {
  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, recipient: userId },
    { isRead: true },
    { new: true }
  );

  if (!notification) {
    throw new AppError('Notification not found.', 404);
  }

  return notification;
}

export async function markAllNotificationsAsRead(userId: mongoose.Types.ObjectId | string) {
  const result = await Notification.updateMany(
    { recipient: userId, isRead: false },
    { isRead: true }
  );
  return { modifiedCount: result.modifiedCount };
}
