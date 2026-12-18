import { api } from './api';
import { ApiResponse, User, UserRole } from '../types';

export const userService = {
  async list(params?: { role?: UserRole; isActive?: boolean; search?: string }) {
    const cleanParams = params
      ? Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== ''))
      : {};
    const { data } = await api.get<ApiResponse<{ users: User[] }>>('/users', {
      params: cleanParams,
    });
    return data.data.users;
  },

  async createStaff(payload: {
    name: string;
    email: string;
    password: string;
    department: string;
    phone?: string;
    role?: 'STAFF' | 'ADMIN';
  }) {
    const { data } = await api.post<ApiResponse<{ user: User }>>('/users/staff', payload);
    return data.data.user;
  },

  async updateStatus(id: string, isActive: boolean) {
    const { data } = await api.patch<ApiResponse<{ user: User }>>(`/users/${id}/status`, {
      isActive,
    });
    return data.data.user;
  },

  async updateProfile(
    id: string,
    payload: { name?: string; department?: string; phone?: string }
  ) {
    const { data } = await api.patch<ApiResponse<{ user: User }>>(`/users/${id}`, payload);
    return data.data.user;
  },
};
