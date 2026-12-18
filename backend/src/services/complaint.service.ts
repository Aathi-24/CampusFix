import mongoose, { FilterQuery } from 'mongoose';
import { Complaint, IComplaint } from '../models/Complaint';
import { Comment } from '../models/Comment';
import { ActivityLog } from '../models/ActivityLog';
import { User, IUser } from '../models/User';
import { AppError } from '../utils/AppError';
import { generateComplaintId } from '../utils/complaintId';
import {
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStatus,
  NOTIFICATION_TYPES,
  REOPEN_WINDOW_DAYS,
  ROLES,
  STUDENT_ALLOWED_PRIORITIES,
} from '../utils/constants';
import { saveAttachment } from './storage.service';
import { createNotification, notifyAdmins } from './notification.service';

const STAFF_ALLOWED_TRANSITIONS: Record<string, ComplaintStatus[]> = {
  [COMPLAINT_STATUSES.ASSIGNED]: [COMPLAINT_STATUSES.IN_PROGRESS, COMPLAINT_STATUSES.RESOLVED],
  [COMPLAINT_STATUSES.REOPENED]: [COMPLAINT_STATUSES.IN_PROGRESS, COMPLAINT_STATUSES.RESOLVED],
  [COMPLAINT_STATUSES.IN_PROGRESS]: [COMPLAINT_STATUSES.RESOLVED],
};

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function findComplaintByIdOrCode(idOrCode: string): Promise<IComplaint> {
  const query = mongoose.Types.ObjectId.isValid(idOrCode)
    ? { _id: idOrCode }
    : { complaintId: idOrCode.toUpperCase() };

  const complaint = await Complaint.findOne(query)
    .populate('submittedBy', 'name email department role phone')
    .populate('assignedTo', 'name email department role phone isActive')
    .populate('statusHistory.updatedBy', 'name role');

  if (!complaint) {
    throw new AppError('Complaint not found.', 404);
  }
  return complaint;
}

function assertComplaintAccess(complaint: IComplaint, user: IUser): void {
  if (user.role === ROLES.ADMIN) return;

  const submittedById =
    complaint.submittedBy instanceof mongoose.Types.ObjectId
      ? complaint.submittedBy.toString()
      : (complaint.submittedBy as unknown as { _id: mongoose.Types.ObjectId })._id.toString();

  if (user.role === ROLES.STUDENT) {
    if (submittedById !== user._id.toString()) {
      throw new AppError('You do not have permission to access this complaint.', 403);
    }
    return;
  }

  if (user.role === ROLES.STAFF) {
    const assignedToId = complaint.assignedTo
      ? complaint.assignedTo instanceof mongoose.Types.ObjectId
        ? complaint.assignedTo.toString()
        : (complaint.assignedTo as unknown as { _id: mongoose.Types.ObjectId })._id.toString()
      : null;

    if (assignedToId !== user._id.toString()) {
      throw new AppError('You can only access complaints assigned to you.', 403);
    }
  }
}

export async function createComplaint(
  user: IUser,
  input: {
    title: string;
    description: string;
    category: ComplaintCategory;
    location: string;
    room?: string;
    priority: ComplaintPriority;
  },
  file?: Express.Multer.File
) {
  if (
    user.role === ROLES.STUDENT &&
    !STUDENT_ALLOWED_PRIORITIES.includes(
      input.priority as (typeof STUDENT_ALLOWED_PRIORITIES)[number]
    )
  ) {
    throw new AppError('Only administrators can designate a complaint as Urgent.', 403);
  }

  let complaintId = generateComplaintId();
  while (await Complaint.exists({ complaintId })) {
    complaintId = generateComplaintId();
  }

  const attachments = [];
  if (file) {
    const saved = await saveAttachment(file);
    attachments.push(saved);
  }

  const complaint = await Complaint.create({
    complaintId,
    title: input.title,
    description: input.description,
    category: input.category,
    location: input.location,
    room: input.room || undefined,
    priority: input.priority,
    status: COMPLAINT_STATUSES.OPEN,
    submittedBy: user._id,
    attachments,
    statusHistory: [
      {
        previousStatus: null,
        newStatus: COMPLAINT_STATUSES.OPEN,
        updatedBy: user._id,
        note: 'Complaint submitted',
        timestamp: new Date(),
      },
    ],
  });

  await ActivityLog.create({
    complaint: complaint._id,
    performedBy: user._id,
    action: 'CREATED',
    newValue: COMPLAINT_STATUSES.OPEN,
    description: `Complaint ${complaint.complaintId} submitted by ${user.name}`,
  });

  await Promise.all([
    createNotification({
      recipient: user._id,
      title: 'Complaint Submitted',
      message: `Your complaint ${complaint.complaintId} ("${complaint.title}") has been received.`,
      type: NOTIFICATION_TYPES.COMPLAINT_SUBMITTED,
      relatedComplaint: complaint._id,
    }),
    notifyAdmins(
      'New Complaint Submitted',
      `${user.name} submitted ${complaint.complaintId}: "${complaint.title}" (${complaint.priority}).`,
      NOTIFICATION_TYPES.COMPLAINT_SUBMITTED,
      complaint._id
    ),
  ]);

  return findComplaintByIdOrCode(complaint._id.toString());
}

export async function listComplaints(
  user: IUser,
  queryParams: {
    search?: string;
    status?: string;
    priority?: string;
    category?: string;
    startDate?: string;
    endDate?: string;
    sort?: string;
    page?: string;
    limit?: string;
  }
) {
  const filter: FilterQuery<IComplaint> = {};

  if (user.role === ROLES.STUDENT) {
    filter.submittedBy = user._id;
  } else if (user.role === ROLES.STAFF) {
    filter.assignedTo = user._id;
  }

  if (queryParams.status) {
    filter.status = queryParams.status;
  }
  if (queryParams.priority) {
    filter.priority = queryParams.priority;
  }
  if (queryParams.category) {
    filter.category = queryParams.category;
  }
  if (queryParams.search && queryParams.search.trim()) {
    const regex = new RegExp(escapeRegex(queryParams.search.trim()), 'i');
    filter.$or = [{ complaintId: regex }, { title: regex }, { location: regex }];
  }

  if (queryParams.startDate || queryParams.endDate) {
    filter.createdAt = {};
    if (queryParams.startDate) {
      filter.createdAt.$gte = new Date(queryParams.startDate);
    }
    if (queryParams.endDate) {
      const end = new Date(queryParams.endDate);
      end.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = end;
    }
  }

  const page = Math.max(1, parseInt(queryParams.page || '1', 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(queryParams.limit || '10', 10) || 10));
  const skip = (page - 1) * limit;
  const sortOrder = queryParams.sort === 'oldest' ? 1 : -1;

  const [complaints, total] = await Promise.all([
    Complaint.find(filter)
      .sort({ createdAt: sortOrder })
      .skip(skip)
      .limit(limit)
      .populate('submittedBy', 'name email department')
      .populate('assignedTo', 'name email department'),
    Complaint.countDocuments(filter),
  ]);

  return {
    complaints,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

export async function getComplaintDetails(user: IUser, idOrCode: string) {
  const complaint = await findComplaintByIdOrCode(idOrCode);
  assertComplaintAccess(complaint, user);
  return complaint;
}

export async function updateComplaint(
  user: IUser,
  idOrCode: string,
  updates: {
    title?: string;
    description?: string;
    category?: ComplaintCategory;
    location?: string;
    room?: string;
    priority?: ComplaintPriority;
  }
) {
  const complaint = await findComplaintByIdOrCode(idOrCode);
  assertComplaintAccess(complaint, user);

  if (user.role === ROLES.STAFF) {
    throw new AppError('Maintenance staff cannot edit complaint details.', 403);
  }

  if (user.role === ROLES.STUDENT) {
    if (complaint.status !== COMPLAINT_STATUSES.OPEN) {
      throw new AppError('Complaints can only be edited while they are still OPEN.', 400);
    }
    if (updates.priority === COMPLAINT_PRIORITIES.URGENT) {
      throw new AppError('Only administrators can set priority to Urgent.', 403);
    }
  }

  const previousPriority = complaint.priority;

  if (updates.title !== undefined) complaint.title = updates.title;
  if (updates.description !== undefined) complaint.description = updates.description;
  if (updates.category !== undefined) complaint.category = updates.category;
  if (updates.location !== undefined) complaint.location = updates.location;
  if (updates.room !== undefined) complaint.room = updates.room || undefined;
  if (updates.priority !== undefined) complaint.priority = updates.priority;

  await complaint.save();

  const isPriorityChange =
    updates.priority !== undefined && updates.priority !== previousPriority;

  await ActivityLog.create({
    complaint: complaint._id,
    performedBy: user._id,
    action: isPriorityChange ? 'PRIORITY_CHANGED' : 'EDITED',
    previousValue: isPriorityChange ? previousPriority : undefined,
    newValue: isPriorityChange ? complaint.priority : undefined,
    description: isPriorityChange
      ? `Priority changed from ${previousPriority} to ${complaint.priority} by ${user.name}`
      : `Complaint details updated by ${user.name}`,
  });

  return findComplaintByIdOrCode(complaint._id.toString());
}

export async function assignComplaint(
  admin: IUser,
  idOrCode: string,
  staffId: string,
  note?: string
) {
  if (admin.role !== ROLES.ADMIN) {
    throw new AppError('Only administrators can assign complaints.', 403);
  }

  const complaint = await findComplaintByIdOrCode(idOrCode);

  if (!mongoose.Types.ObjectId.isValid(staffId)) {
    throw new AppError('Invalid staff member ID.', 400);
  }

  const staff = await User.findById(staffId);
  if (!staff) {
    throw new AppError('Selected staff member not found.', 404);
  }

  if (staff.role !== ROLES.STAFF && staff.role !== ROLES.ADMIN) {
    throw new AppError('Complaints can only be assigned to maintenance staff or administrators.', 400);
  }

  if (!staff.isActive) {
    throw new AppError(
      `Cannot assign complaint to ${staff.name} because this staff account is inactive.`,
      400
    );
  }

  const previousAssignee = complaint.assignedTo
    ? (complaint.assignedTo as unknown as { _id: mongoose.Types.ObjectId; name: string })
    : null;
  const isReassignment = Boolean(previousAssignee);
  const previousStatus = complaint.status;

  complaint.assignedTo = staff._id;

  // Move OPEN or REOPENED complaints to ASSIGNED; keep IN_PROGRESS if already in progress on reassign
  if (
    complaint.status === COMPLAINT_STATUSES.OPEN ||
    complaint.status === COMPLAINT_STATUSES.REOPENED
  ) {
    complaint.status = COMPLAINT_STATUSES.ASSIGNED;
    complaint.statusHistory.push({
      previousStatus,
      newStatus: COMPLAINT_STATUSES.ASSIGNED,
      updatedBy: admin._id,
      note: note || `Assigned to ${staff.name}`,
      timestamp: new Date(),
    });
  }

  await complaint.save();

  await ActivityLog.create({
    complaint: complaint._id,
    performedBy: admin._id,
    action: isReassignment ? 'REASSIGNED' : 'ASSIGNED',
    previousValue: previousAssignee ? previousAssignee.name : 'Unassigned',
    newValue: staff.name,
    description: isReassignment
      ? `Reassigned from ${previousAssignee?.name} to ${staff.name} by ${admin.name}${note ? ` (${note})` : ''}`
      : `Assigned to ${staff.name} by ${admin.name}${note ? ` (${note})` : ''}`,
  });

  const submittedById =
    complaint.submittedBy instanceof mongoose.Types.ObjectId
      ? complaint.submittedBy
      : (complaint.submittedBy as unknown as { _id: mongoose.Types.ObjectId })._id;

  await Promise.all([
    createNotification({
      recipient: staff._id,
      title: isReassignment ? 'Complaint Reassigned to You' : 'New Complaint Assigned',
      message: `Complaint ${complaint.complaintId} ("${complaint.title}") has been assigned to you.`,
      type: isReassignment
        ? NOTIFICATION_TYPES.COMPLAINT_REASSIGNED
        : NOTIFICATION_TYPES.COMPLAINT_ASSIGNED,
      relatedComplaint: complaint._id,
    }),
    createNotification({
      recipient: submittedById,
      title: 'Complaint Assigned',
      message: `Your complaint ${complaint.complaintId} has been assigned to ${staff.name}.`,
      type: NOTIFICATION_TYPES.COMPLAINT_ASSIGNED,
      relatedComplaint: complaint._id,
    }),
  ]);

  return findComplaintByIdOrCode(complaint._id.toString());
}

export async function updateComplaintStatus(
  user: IUser,
  idOrCode: string,
  newStatus: ComplaintStatus,
  note?: string
) {
  const complaint = await findComplaintByIdOrCode(idOrCode);
  assertComplaintAccess(complaint, user);

  if (user.role === ROLES.STUDENT) {
    throw new AppError(
      'Students cannot directly change status. Use confirm resolution or reopen instead.',
      403
    );
  }

  const previousStatus = complaint.status;
  if (previousStatus === newStatus) {
    throw new AppError(`Complaint is already in ${newStatus} status.`, 400);
  }

  if (user.role === ROLES.STAFF) {
    const allowed = STAFF_ALLOWED_TRANSITIONS[previousStatus] || [];
    if (!allowed.includes(newStatus)) {
      throw new AppError(
        `Invalid status transition from ${previousStatus} to ${newStatus} for maintenance staff.`,
        400
      );
    }
  }

  complaint.status = newStatus;
  if (newStatus === COMPLAINT_STATUSES.RESOLVED) {
    complaint.resolvedAt = new Date();
  } else if (
    newStatus === COMPLAINT_STATUSES.OPEN ||
    newStatus === COMPLAINT_STATUSES.ASSIGNED ||
    newStatus === COMPLAINT_STATUSES.IN_PROGRESS ||
    newStatus === COMPLAINT_STATUSES.REOPENED
  ) {
    complaint.resolvedAt = null;
  }

  complaint.statusHistory.push({
    previousStatus,
    newStatus,
    updatedBy: user._id,
    note,
    timestamp: new Date(),
  });

  await complaint.save();

  await ActivityLog.create({
    complaint: complaint._id,
    performedBy: user._id,
    action: 'STATUS_CHANGED',
    previousValue: previousStatus,
    newValue: newStatus,
    description: `Status changed from ${previousStatus} to ${newStatus} by ${user.name}${note ? ` — ${note}` : ''}`,
  });

  const submittedById =
    complaint.submittedBy instanceof mongoose.Types.ObjectId
      ? complaint.submittedBy
      : (complaint.submittedBy as unknown as { _id: mongoose.Types.ObjectId })._id;

  await createNotification({
    recipient: submittedById,
    title: 'Complaint Status Updated',
    message: `Your complaint ${complaint.complaintId} is now ${newStatus.replace('_', ' ')}.`,
    type: NOTIFICATION_TYPES.STATUS_UPDATED,
    relatedComplaint: complaint._id,
  });

  return findComplaintByIdOrCode(complaint._id.toString());
}

export async function confirmResolution(user: IUser, idOrCode: string, note?: string) {
  const complaint = await findComplaintByIdOrCode(idOrCode);
  assertComplaintAccess(complaint, user);

  if (user.role === ROLES.STAFF) {
    throw new AppError('Only the submitting student or an administrator can confirm resolution.', 403);
  }

  if (complaint.status !== COMPLAINT_STATUSES.RESOLVED) {
    throw new AppError('Only RESOLVED complaints can be confirmed and closed.', 400);
  }

  const previousStatus = complaint.status;
  complaint.status = COMPLAINT_STATUSES.CLOSED;
  complaint.statusHistory.push({
    previousStatus,
    newStatus: COMPLAINT_STATUSES.CLOSED,
    updatedBy: user._id,
    note: note || 'Resolution confirmed by student',
    timestamp: new Date(),
  });

  await complaint.save();

  await ActivityLog.create({
    complaint: complaint._id,
    performedBy: user._id,
    action: 'CONFIRMED',
    previousValue: previousStatus,
    newValue: COMPLAINT_STATUSES.CLOSED,
    description: `Resolution confirmed and closed by ${user.name}`,
  });

  if (complaint.assignedTo) {
    const assignedId =
      complaint.assignedTo instanceof mongoose.Types.ObjectId
        ? complaint.assignedTo
        : (complaint.assignedTo as unknown as { _id: mongoose.Types.ObjectId })._id;

    await createNotification({
      recipient: assignedId,
      title: 'Resolution Confirmed',
      message: `Complaint ${complaint.complaintId} has been confirmed as resolved and closed.`,
      type: NOTIFICATION_TYPES.STATUS_UPDATED,
      relatedComplaint: complaint._id,
    });
  }

  return findComplaintByIdOrCode(complaint._id.toString());
}

export async function reopenComplaint(user: IUser, idOrCode: string, reason: string) {
  const complaint = await findComplaintByIdOrCode(idOrCode);
  assertComplaintAccess(complaint, user);

  if (user.role === ROLES.STAFF) {
    throw new AppError('Maintenance staff cannot reopen complaints.', 403);
  }

  if (complaint.status !== COMPLAINT_STATUSES.RESOLVED) {
    throw new AppError('Only RESOLVED complaints can be reopened.', 400);
  }

  if (user.role === ROLES.STUDENT && complaint.resolvedAt) {
    const daysSinceResolved =
      (Date.now() - new Date(complaint.resolvedAt).getTime()) / (1000 * 60 * 60 * 24);
    if (daysSinceResolved > REOPEN_WINDOW_DAYS) {
      throw new AppError(
        `Complaints can only be reopened within ${REOPEN_WINDOW_DAYS} days of resolution.`,
        400
      );
    }
  }

  const previousStatus = complaint.status;
  complaint.status = COMPLAINT_STATUSES.REOPENED;
  complaint.resolvedAt = null;
  complaint.statusHistory.push({
    previousStatus,
    newStatus: COMPLAINT_STATUSES.REOPENED,
    updatedBy: user._id,
    note: reason,
    timestamp: new Date(),
  });

  await complaint.save();

  await ActivityLog.create({
    complaint: complaint._id,
    performedBy: user._id,
    action: 'REOPENED',
    previousValue: previousStatus,
    newValue: COMPLAINT_STATUSES.REOPENED,
    description: `Complaint reopened by ${user.name}: ${reason}`,
  });

  const notifyPromises: Promise<unknown>[] = [
    notifyAdmins(
      'Complaint Reopened',
      `Complaint ${complaint.complaintId} was reopened by ${user.name}: ${reason}`,
      NOTIFICATION_TYPES.COMPLAINT_REOPENED,
      complaint._id
    ),
  ];

  if (complaint.assignedTo) {
    const assignedId =
      complaint.assignedTo instanceof mongoose.Types.ObjectId
        ? complaint.assignedTo
        : (complaint.assignedTo as unknown as { _id: mongoose.Types.ObjectId })._id;

    notifyPromises.push(
      createNotification({
        recipient: assignedId,
        title: 'Complaint Reopened',
        message: `Complaint ${complaint.complaintId} was reopened: "${reason}"`,
        type: NOTIFICATION_TYPES.COMPLAINT_REOPENED,
        relatedComplaint: complaint._id,
      })
    );
  }

  await Promise.all(notifyPromises);

  return findComplaintByIdOrCode(complaint._id.toString());
}

export async function getComplaintActivity(user: IUser, idOrCode: string) {
  const complaint = await findComplaintByIdOrCode(idOrCode);
  assertComplaintAccess(complaint, user);

  return ActivityLog.find({ complaint: complaint._id })
    .sort({ createdAt: -1 })
    .populate('performedBy', 'name role department');
}

export async function getAssignmentHistory(user: IUser, idOrCode: string) {
  const complaint = await findComplaintByIdOrCode(idOrCode);
  assertComplaintAccess(complaint, user);

  return ActivityLog.find({
    complaint: complaint._id,
    action: { $in: ['ASSIGNED', 'REASSIGNED'] },
  })
    .sort({ createdAt: -1 })
    .populate('performedBy', 'name role');
}

export async function getComments(user: IUser, idOrCode: string) {
  const complaint = await findComplaintByIdOrCode(idOrCode);
  assertComplaintAccess(complaint, user);

  const filter: FilterQuery<typeof Comment> = { complaint: complaint._id };
  if (user.role === ROLES.STUDENT) {
    filter.isInternal = false;
  }

  return Comment.find(filter)
    .sort({ createdAt: 1 })
    .populate('author', 'name role department');
}

export async function addComment(
  user: IUser,
  idOrCode: string,
  input: { message: string; isInternal?: boolean }
) {
  const complaint = await findComplaintByIdOrCode(idOrCode);
  assertComplaintAccess(complaint, user);

  if (user.role === ROLES.STUDENT && input.isInternal) {
    throw new AppError('Students cannot create internal comments.', 403);
  }

  const isInternal = user.role === ROLES.STUDENT ? false : Boolean(input.isInternal);

  const comment = await Comment.create({
    complaint: complaint._id,
    author: user._id,
    message: input.message,
    isInternal,
  });

  await ActivityLog.create({
    complaint: complaint._id,
    performedBy: user._id,
    action: 'COMMENTED',
    description: `${isInternal ? 'Internal note' : 'Comment'} added by ${user.name}`,
  });

  const submittedById =
    complaint.submittedBy instanceof mongoose.Types.ObjectId
      ? complaint.submittedBy.toString()
      : (complaint.submittedBy as unknown as { _id: mongoose.Types.ObjectId })._id.toString();

  const assignedToId = complaint.assignedTo
    ? complaint.assignedTo instanceof mongoose.Types.ObjectId
      ? complaint.assignedTo.toString()
      : (complaint.assignedTo as unknown as { _id: mongoose.Types.ObjectId })._id.toString()
    : null;

  const recipients = new Set<string>();
  if (!isInternal && submittedById !== user._id.toString()) {
    recipients.add(submittedById);
  }
  if (assignedToId && assignedToId !== user._id.toString()) {
    recipients.add(assignedToId);
  }

  await Promise.all(
    Array.from(recipients).map((recipientId) =>
      createNotification({
        recipient: recipientId,
        title: isInternal ? 'New Internal Note' : 'New Comment on Complaint',
        message: `${user.name} commented on ${complaint.complaintId}: "${input.message.slice(0, 80)}"`,
        type: NOTIFICATION_TYPES.COMMENT_ADDED,
        relatedComplaint: complaint._id,
      })
    )
  );

  return Comment.findById(comment._id).populate('author', 'name role department');
}
