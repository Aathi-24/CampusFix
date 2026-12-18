import { api } from './api';
import {
  ActivityLogItem,
  ApiResponse,
  CommentItem,
  Complaint,
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStatus,
  PaginationMeta,
} from '../types';

export interface ComplaintQueryParams {
  search?: string;
  status?: string;
  priority?: string;
  category?: string;
  sort?: string;
  page?: number;
  limit?: number;
}

export const complaintService = {
  async list(params: ComplaintQueryParams = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
    );
    const { data } = await api.get<
      ApiResponse<{ complaints: Complaint[]; pagination: PaginationMeta }>
    >('/complaints', { params: cleanParams });
    return data.data;
  },

  async getById(id: string) {
    const { data } = await api.get<ApiResponse<{ complaint: Complaint }>>(`/complaints/${id}`);
    return data.data.complaint;
  },

  async create(payload: {
    title: string;
    description: string;
    category: ComplaintCategory;
    location: string;
    room?: string;
    priority: ComplaintPriority;
    attachment?: File | null;
  }) {
    const formData = new FormData();
    formData.append('title', payload.title);
    formData.append('description', payload.description);
    formData.append('category', payload.category);
    formData.append('location', payload.location);
    if (payload.room) formData.append('room', payload.room);
    formData.append('priority', payload.priority);
    if (payload.attachment) formData.append('attachment', payload.attachment);

    const { data } = await api.post<ApiResponse<{ complaint: Complaint }>>(
      '/complaints',
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      }
    );
    return data.data.complaint;
  },

  async update(
    id: string,
    payload: Partial<{
      title: string;
      description: string;
      category: ComplaintCategory;
      location: string;
      room: string;
      priority: ComplaintPriority;
    }>
  ) {
    const { data } = await api.patch<ApiResponse<{ complaint: Complaint }>>(
      `/complaints/${id}`,
      payload
    );
    return data.data.complaint;
  },

  async assign(id: string, payload: { staffId: string; note?: string }) {
    const { data } = await api.patch<ApiResponse<{ complaint: Complaint }>>(
      `/complaints/${id}/assign`,
      payload
    );
    return data.data.complaint;
  },

  async updateStatus(id: string, payload: { status: ComplaintStatus; note?: string }) {
    const { data } = await api.patch<ApiResponse<{ complaint: Complaint }>>(
      `/complaints/${id}/status`,
      payload
    );
    return data.data.complaint;
  },

  async confirm(id: string, note?: string) {
    const { data } = await api.post<ApiResponse<{ complaint: Complaint }>>(
      `/complaints/${id}/confirm`,
      { note }
    );
    return data.data.complaint;
  },

  async reopen(id: string, reason: string) {
    const { data } = await api.post<ApiResponse<{ complaint: Complaint }>>(
      `/complaints/${id}/reopen`,
      { reason }
    );
    return data.data.complaint;
  },

  async getActivity(id: string) {
    const { data } = await api.get<ApiResponse<{ activity: ActivityLogItem[] }>>(
      `/complaints/${id}/activity`
    );
    return data.data.activity;
  },

  async getAssignmentHistory(id: string) {
    const { data } = await api.get<ApiResponse<{ history: ActivityLogItem[] }>>(
      `/complaints/${id}/assignment-history`
    );
    return data.data.history;
  },

  async getComments(id: string) {
    const { data } = await api.get<ApiResponse<{ comments: CommentItem[] }>>(
      `/complaints/${id}/comments`
    );
    return data.data.comments;
  },

  async addComment(id: string, payload: { message: string; isInternal?: boolean }) {
    const { data } = await api.post<ApiResponse<{ comment: CommentItem }>>(
      `/complaints/${id}/comments`,
      payload
    );
    return data.data.comment;
  },
};
