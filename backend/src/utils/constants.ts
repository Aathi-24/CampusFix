export const ROLES = {
  STUDENT: 'STUDENT',
  STAFF: 'STAFF',
  ADMIN: 'ADMIN',
} as const;

export type UserRole = (typeof ROLES)[keyof typeof ROLES];

export const COMPLAINT_CATEGORIES = [
  'Electrical Issues',
  'Plumbing and Water Supply',
  'Internet and Wi-Fi',
  'Classroom Maintenance',
  'Laboratory Equipment',
  'Furniture and Infrastructure',
  'Cleanliness',
  'Other',
] as const;

export type ComplaintCategory = (typeof COMPLAINT_CATEGORIES)[number];

export const COMPLAINT_PRIORITIES = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  URGENT: 'URGENT',
} as const;

export type ComplaintPriority = (typeof COMPLAINT_PRIORITIES)[keyof typeof COMPLAINT_PRIORITIES];

export const STUDENT_ALLOWED_PRIORITIES = [
  COMPLAINT_PRIORITIES.LOW,
  COMPLAINT_PRIORITIES.MEDIUM,
  COMPLAINT_PRIORITIES.HIGH,
] as const;

export const COMPLAINT_STATUSES = {
  OPEN: 'OPEN',
  ASSIGNED: 'ASSIGNED',
  IN_PROGRESS: 'IN_PROGRESS',
  RESOLVED: 'RESOLVED',
  CLOSED: 'CLOSED',
  REOPENED: 'REOPENED',
} as const;

export type ComplaintStatus = (typeof COMPLAINT_STATUSES)[keyof typeof COMPLAINT_STATUSES];

export const NOTIFICATION_TYPES = {
  COMPLAINT_SUBMITTED: 'COMPLAINT_SUBMITTED',
  COMPLAINT_ASSIGNED: 'COMPLAINT_ASSIGNED',
  COMPLAINT_REASSIGNED: 'COMPLAINT_REASSIGNED',
  STATUS_UPDATED: 'STATUS_UPDATED',
  COMMENT_ADDED: 'COMMENT_ADDED',
  COMPLAINT_REOPENED: 'COMPLAINT_REOPENED',
} as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[keyof typeof NOTIFICATION_TYPES];

export const REOPEN_WINDOW_DAYS = 7;
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
