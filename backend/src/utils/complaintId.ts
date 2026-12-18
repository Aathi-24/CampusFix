import crypto from 'crypto';

export function generateComplaintId(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `CF-${year}-${suffix}`;
}
