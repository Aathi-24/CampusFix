import { api } from './api';
import { ApiResponse, User } from '../types';

export const authService = {
  async register(payload: {
    name: string;
    email: string;
    password: string;
    department: string;
    phone?: string;
  }) {
    const { data } = await api.post<ApiResponse<{ user: User }>>('/auth/register', payload);
    return data.data.user;
  },

  async login(payload: { email: string; password: string }) {
    const { data } = await api.post<ApiResponse<{ user: User }>>('/auth/login', payload);
    return data.data.user;
  },

  async logout() {
    await api.post('/auth/logout');
  },

  async getMe() {
    const { data } = await api.get<ApiResponse<{ user: User }>>('/auth/me');
    return data.data.user;
  },
};
