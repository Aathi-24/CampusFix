export type UserRole = 'STUDENT' | 'STAFF' | 'ADMIN';

export type ComplaintStatus =
  | 'OPEN'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'CLOSED'
  | 'REOPENED';

export type ComplaintPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export type ComplaintCategory =
  | 'Electrical Issues'
  | 'Plumbing and Water Supply'
  | 'Internet and Wi-Fi'
  | 'Classroom Maintenance'
  | 'Laboratory Equipment'
  | 'Furniture and Infrastructure'
  | 'Cleanliness'
  | 'Other';

export interface User {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  phone?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Attachment {
  url: string;
  publicId?: string;
  filename: string;
  mimeType: string;
  size: number;
}

export interface StatusHistoryEntry {
  previousStatus: ComplaintStatus | null;
  newStatus: ComplaintStatus;
  updatedBy: Pick<User, '_id' | 'name' | 'role'> | string;
  note?: string;
  timestamp: string;
}

export interface Complaint {
  _id: string;
  complaintId: string;
  title: string;
  description: string;
  category: ComplaintCategory;
  location: string;
  room?: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  submittedBy: Pick<User, '_id' | 'name' | 'email' | 'department'>;
  assignedTo?: (Pick<User, '_id' | 'name' | 'email' | 'department'> & { isActive?: boolean }) | null;
  resolvedAt?: string | null;
  attachments: Attachment[];
  statusHistory: StatusHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface CommentItem {
  _id: string;
  complaint: string;
  author: Pick<User, '_id' | 'name' | 'role' | 'department'>;
  message: string;
  isInternal: boolean;
  createdAt: string;
}

export interface ActivityLogItem {
  _id: string;
  complaint: string;
  performedBy: Pick<User, '_id' | 'name' | 'role' | 'department'>;
  action: string;
  previousValue?: string;
  newValue?: string;
  description: string;
  createdAt: string;
}

export interface NotificationItem {
  _id: string;
  recipient: string;
  title: string;
  message: string;
  type: string;
  relatedComplaint?: {
    _id: string;
    complaintId: string;
    title: string;
    status: ComplaintStatus;
  } | null;
  isRead: boolean;
  createdAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: Array<{ field?: string; message: string }>;
}
