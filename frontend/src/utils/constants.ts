import { ComplaintCategory, ComplaintPriority, ComplaintStatus } from '../types';

export const COMPLAINT_CATEGORIES: ComplaintCategory[] = [
  'Electrical Issues',
  'Plumbing and Water Supply',
  'Internet and Wi-Fi',
  'Classroom Maintenance',
  'Laboratory Equipment',
  'Furniture and Infrastructure',
  'Cleanliness',
  'Other',
];

export const COMPLAINT_PRIORITIES: ComplaintPriority[] = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

export const STUDENT_PRIORITIES: ComplaintPriority[] = ['LOW', 'MEDIUM', 'HIGH'];

export const COMPLAINT_STATUSES: ComplaintStatus[] = [
  'OPEN',
  'ASSIGNED',
  'IN_PROGRESS',
  'RESOLVED',
  'CLOSED',
  'REOPENED',
];

export const STATUS_LABELS: Record<ComplaintStatus, string> = {
  OPEN: 'Open',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
  REOPENED: 'Reopened',
};

export const PRIORITY_LABELS: Record<ComplaintPriority, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  URGENT: 'Urgent',
};
