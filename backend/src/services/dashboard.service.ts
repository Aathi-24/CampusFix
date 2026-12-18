import { Complaint } from '../models/Complaint';
import { User, IUser } from '../models/User';
import { COMPLAINT_STATUSES, ROLES } from '../utils/constants';

export async function getDashboardSummary(user: IUser) {
  if (user.role === ROLES.STUDENT) {
    const [total, open, assigned, inProgress, resolved, closed, reopened, recent] =
      await Promise.all([
        Complaint.countDocuments({ submittedBy: user._id }),
        Complaint.countDocuments({ submittedBy: user._id, status: COMPLAINT_STATUSES.OPEN }),
        Complaint.countDocuments({ submittedBy: user._id, status: COMPLAINT_STATUSES.ASSIGNED }),
        Complaint.countDocuments({
          submittedBy: user._id,
          status: COMPLAINT_STATUSES.IN_PROGRESS,
        }),
        Complaint.countDocuments({ submittedBy: user._id, status: COMPLAINT_STATUSES.RESOLVED }),
        Complaint.countDocuments({ submittedBy: user._id, status: COMPLAINT_STATUSES.CLOSED }),
        Complaint.countDocuments({ submittedBy: user._id, status: COMPLAINT_STATUSES.REOPENED }),
        Complaint.find({ submittedBy: user._id })
          .sort({ createdAt: -1 })
          .limit(5)
          .populate('assignedTo', 'name department'),
      ]);

    return {
      role: user.role,
      kpis: {
        total,
        open: open + assigned + reopened,
        inProgress,
        resolved: resolved + closed,
        pendingConfirmation: resolved,
      },
      statusBreakdown: [
        { status: 'OPEN', count: open },
        { status: 'ASSIGNED', count: assigned },
        { status: 'IN_PROGRESS', count: inProgress },
        { status: 'RESOLVED', count: resolved },
        { status: 'CLOSED', count: closed },
        { status: 'REOPENED', count: reopened },
      ],
      recentComplaints: recent,
    };
  }

  if (user.role === ROLES.STAFF) {
    const [total, assigned, inProgress, resolved, reopened, priorityAgg, recent] =
      await Promise.all([
        Complaint.countDocuments({ assignedTo: user._id }),
        Complaint.countDocuments({ assignedTo: user._id, status: COMPLAINT_STATUSES.ASSIGNED }),
        Complaint.countDocuments({
          assignedTo: user._id,
          status: COMPLAINT_STATUSES.IN_PROGRESS,
        }),
        Complaint.countDocuments({
          assignedTo: user._id,
          status: { $in: [COMPLAINT_STATUSES.RESOLVED, COMPLAINT_STATUSES.CLOSED] },
        }),
        Complaint.countDocuments({ assignedTo: user._id, status: COMPLAINT_STATUSES.REOPENED }),
        Complaint.aggregate([
          { $match: { assignedTo: user._id } },
          { $group: { _id: '$priority', count: { $sum: 1 } } },
        ]),
        Complaint.find({ assignedTo: user._id })
          .sort({ updatedAt: -1 })
          .limit(5)
          .populate('submittedBy', 'name department'),
      ]);

    return {
      role: user.role,
      kpis: {
        total,
        pendingAssignments: assigned + reopened,
        inProgress,
        resolved,
      },
      priorityBreakdown: priorityAgg.map((p) => ({ priority: p._id, count: p.count })),
      recentComplaints: recent,
    };
  }

  // ADMIN
  const [total, open, assigned, inProgress, resolved, closed, reopened, recent, recentlyResolved] =
    await Promise.all([
      Complaint.countDocuments(),
      Complaint.countDocuments({ status: COMPLAINT_STATUSES.OPEN }),
      Complaint.countDocuments({ status: COMPLAINT_STATUSES.ASSIGNED }),
      Complaint.countDocuments({ status: COMPLAINT_STATUSES.IN_PROGRESS }),
      Complaint.countDocuments({ status: COMPLAINT_STATUSES.RESOLVED }),
      Complaint.countDocuments({ status: COMPLAINT_STATUSES.CLOSED }),
      Complaint.countDocuments({ status: COMPLAINT_STATUSES.REOPENED }),
      Complaint.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('submittedBy', 'name department')
        .populate('assignedTo', 'name department'),
      Complaint.find({
        status: { $in: [COMPLAINT_STATUSES.RESOLVED, COMPLAINT_STATUSES.CLOSED] },
      })
        .sort({ updatedAt: -1 })
        .limit(5)
        .populate('submittedBy', 'name')
        .populate('assignedTo', 'name'),
    ]);

  return {
    role: user.role,
    kpis: {
      total,
      open,
      assigned,
      inProgress,
      resolved,
      closed,
      reopened,
    },
    recentComplaints: recent,
    recentlyResolved,
  };
}

export async function getAnalyticsData() {
  const [statusDist, categoryDist, priorityDist, totalUsers, activeStaff] = await Promise.all([
    Complaint.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Complaint.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Complaint.aggregate([
      { $group: { _id: '$priority', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    User.countDocuments({ role: ROLES.STUDENT }),
    User.countDocuments({ role: ROLES.STAFF, isActive: true }),
  ]);

  return {
    statusDistribution: statusDist.map((item) => ({ name: item._id, value: item.count })),
    categoryDistribution: categoryDist.map((item) => ({ name: item._id, count: item.count })),
    priorityDistribution: priorityDist.map((item) => ({ name: item._id, count: item.count })),
    totals: {
      students: totalUsers,
      activeStaff,
    },
  };
}

export async function getStaffWorkload() {
  const staffMembers = await User.find({ role: ROLES.STAFF })
    .select('name email department isActive')
    .sort({ name: 1 });

  const workloadAgg = await Complaint.aggregate([
    { $match: { assignedTo: { $ne: null } } },
    {
      $group: {
        _id: '$assignedTo',
        total: { $sum: 1 },
        assigned: {
          $sum: { $cond: [{ $eq: ['$status', COMPLAINT_STATUSES.ASSIGNED] }, 1, 0] },
        },
        inProgress: {
          $sum: { $cond: [{ $eq: ['$status', COMPLAINT_STATUSES.IN_PROGRESS] }, 1, 0] },
        },
        resolved: {
          $sum: {
            $cond: [
              { $in: ['$status', [COMPLAINT_STATUSES.RESOLVED, COMPLAINT_STATUSES.CLOSED]] },
              1,
              0,
            ],
          },
        },
      },
    },
  ]);

  const workloadMap = new Map(workloadAgg.map((item) => [item._id.toString(), item]));

  return staffMembers.map((staff) => {
    const stats = workloadMap.get(staff._id.toString());
    return {
      _id: staff._id,
      name: staff.name,
      email: staff.email,
      department: staff.department,
      isActive: staff.isActive,
      total: stats?.total || 0,
      assigned: stats?.assigned || 0,
      inProgress: stats?.inProgress || 0,
      resolved: stats?.resolved || 0,
    };
  });
}
