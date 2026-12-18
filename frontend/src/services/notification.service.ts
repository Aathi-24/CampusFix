import { api } from './api';
import { ApiResponse, NotificationItem, PaginationMeta } from '../types';

export const notificationService = {
  async list(page = 1, limit = 20) {
    const { data } = await api.get<
      ApiResponse<{
        notifications: NotificationItem[];
        unreadCount: number;
        pagination: PaginationMeta;
      }>
    >('/notifications', { params: { page, limit } });
    return data.data;
  },

  async markAsRead(id: string) {
    const { data } = await api.patch<ApiResponse<{ notification: NotificationItem }>>(
      `/notifications/${id}/read`
    );
    return data.data.notification;
  },

  async markAllAsRead() {
    const { data } = await api.patch<ApiResponse<{ modifiedCount: number }>>(
      '/notifications/read-all'
    );
    return data.data;
  },
};
