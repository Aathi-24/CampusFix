import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { User } from '../src/models/User';
import { ROLES } from '../src/utils/constants';

const app = createApp();

async function createAndLoginUser(userData: {
  name: string;
  email: string;
  password: string;
  department: string;
  role: 'STUDENT' | 'STAFF' | 'ADMIN';
  isActive?: boolean;
}) {
  const user = await User.create({
    name: userData.name,
    email: userData.email,
    password: userData.password,
    department: userData.department,
    role: userData.role,
    isActive: userData.isActive ?? true,
  });

  const agent = request.agent(app);
  if (userData.isActive !== false) {
    await agent.post('/api/auth/login').send({
      email: userData.email,
      password: userData.password,
    });
  }

  return { user, agent };
}

describe('Complaints, Workflow, Comments, Notifications & Dashboard API', () => {
  it('completes full complaint lifecycle: submit -> assign -> in progress -> resolve -> confirm & reopen', async () => {
    const { agent: studentAgent } = await createAndLoginUser({
      name: 'Student A',
      email: 'studenta@campus.edu',
      password: 'Password123!',
      department: 'CSE',
      role: ROLES.STUDENT,
    });
    const { agent: otherStudentAgent } = await createAndLoginUser({
      name: 'Student B',
      email: 'studentb@campus.edu',
      password: 'Password123!',
      department: 'ECE',
      role: ROLES.STUDENT,
    });
    const { user: staffUser, agent: staffAgent } = await createAndLoginUser({
      name: 'Staff Member',
      email: 'staff@campus.edu',
      password: 'Password123!',
      department: 'Electrical',
      role: ROLES.STAFF,
    });
    const { user: inactiveStaff } = await createAndLoginUser({
      name: 'Inactive Staff',
      email: 'inactive@campus.edu',
      password: 'Password123!',
      department: 'Plumbing',
      role: ROLES.STAFF,
      isActive: false,
    });
    const { agent: adminAgent } = await createAndLoginUser({
      name: 'Admin User',
      email: 'admin@campus.edu',
      password: 'Password123!',
      department: 'Admin',
      role: ROLES.ADMIN,
    });

    // 1. Student cannot set URGENT priority
    const urgentAttempt = await studentAgent.post('/api/complaints').send({
      title: 'Broken AC in Lab',
      description: 'The air conditioner in Lab 3 is leaking water.',
      category: 'Electrical Issues',
      location: 'Academic Block A',
      priority: 'URGENT',
    });
    expect(urgentAttempt.status).toBe(403);

    // 2. Student submits valid complaint
    const createRes = await studentAgent.post('/api/complaints').send({
      title: 'Projector not working in Room 204',
      description: 'The HDMI input and power indicator are unresponsive.',
      category: 'Classroom Maintenance',
      location: 'Academic Block B',
      room: '204',
      priority: 'HIGH',
    });
    expect(createRes.status).toBe(201);
    const complaint = createRes.body.data.complaint;
    expect(complaint.complaintId).toMatch(/^CF-\d{4}-[A-F0-9]{6}$/);
    expect(complaint.status).toBe('OPEN');

    // 3. Student can edit while OPEN
    const editRes = await studentAgent.patch(`/api/complaints/${complaint._id}`).send({
      room: '204-A',
    });
    expect(editRes.status).toBe(200);
    expect(editRes.body.data.complaint.room).toBe('204-A');

    // 4. Other student cannot view private complaint
    const forbiddenView = await otherStudentAgent.get(`/api/complaints/${complaint._id}`);
    expect(forbiddenView.status).toBe(403);

    // 5. Admin cannot assign to inactive staff
    const inactiveAssign = await adminAgent.patch(`/api/complaints/${complaint._id}/assign`).send({
      staffId: inactiveStaff._id.toString(),
    });
    expect(inactiveAssign.status).toBe(400);

    // 6. Admin assigns to active staff
    const assignRes = await adminAgent.patch(`/api/complaints/${complaint._id}/assign`).send({
      staffId: staffUser._id.toString(),
      note: 'Please check projector power supply',
    });
    expect(assignRes.status).toBe(200);
    expect(assignRes.body.data.complaint.status).toBe('ASSIGNED');

    // 7. Staff receives notification
    const staffNotifs = await staffAgent.get('/api/notifications');
    expect(staffNotifs.status).toBe(200);
    expect(staffNotifs.body.data.unreadCount).toBeGreaterThanOrEqual(1);

    // 8. Student cannot edit after assignment
    const editAfterAssign = await studentAgent.patch(`/api/complaints/${complaint._id}`).send({
      title: 'Changed title',
    });
    expect(editAfterAssign.status).toBe(400);

    // 9. Staff invalid status transition rejected (cannot move directly to CLOSED)
    const invalidStatus = await staffAgent.patch(`/api/complaints/${complaint._id}/status`).send({
      status: 'CLOSED',
    });
    expect(invalidStatus.status).toBe(400);

    // 10. Staff moves to IN_PROGRESS and adds internal + public comments
    const inProgRes = await staffAgent.patch(`/api/complaints/${complaint._id}/status`).send({
      status: 'IN_PROGRESS',
      note: 'Inspecting ceiling mount',
    });
    expect(inProgRes.status).toBe(200);
    expect(inProgRes.body.data.complaint.status).toBe('IN_PROGRESS');

    await staffAgent.post(`/api/complaints/${complaint._id}/comments`).send({
      message: 'Internal: need replacement fuse',
      isInternal: true,
    });
    await staffAgent.post(`/api/complaints/${complaint._id}/comments`).send({
      message: 'Replacing the power cable now.',
      isInternal: false,
    });

    // Student should NOT see internal comments
    const studentComments = await studentAgent.get(`/api/complaints/${complaint._id}/comments`);
    expect(studentComments.status).toBe(200);
    expect(studentComments.body.data.comments).toHaveLength(1);
    expect(studentComments.body.data.comments[0].isInternal).toBe(false);

    // Admin sees both comments
    const adminComments = await adminAgent.get(`/api/complaints/${complaint._id}/comments`);
    expect(adminComments.body.data.comments).toHaveLength(2);

    // 11. Staff resolves complaint
    const resolveRes = await staffAgent.patch(`/api/complaints/${complaint._id}/status`).send({
      status: 'RESOLVED',
      note: 'Power cable replaced and tested.',
    });
    expect(resolveRes.status).toBe(200);
    expect(resolveRes.body.data.complaint.status).toBe('RESOLVED');

    // 12. Student reopens complaint
    const reopenRes = await studentAgent.post(`/api/complaints/${complaint._id}/reopen`).send({
      reason: 'Projector flickers after 5 minutes.',
    });
    expect(reopenRes.status).toBe(200);
    expect(reopenRes.body.data.complaint.status).toBe('REOPENED');

    // 13. Staff resolves again and Student confirms -> CLOSED
    await staffAgent.patch(`/api/complaints/${complaint._id}/status`).send({
      status: 'RESOLVED',
      note: 'Replaced HDMI splitter as well.',
    });

    const confirmRes = await studentAgent.post(`/api/complaints/${complaint._id}/confirm`).send({});
    expect(confirmRes.status).toBe(200);
    expect(confirmRes.body.data.complaint.status).toBe('CLOSED');

    // 14. Dashboard summary & analytics return real counts
    const summaryRes = await adminAgent.get('/api/dashboard/summary');
    expect(summaryRes.status).toBe(200);
    expect(summaryRes.body.data.kpis.total).toBe(1);
    expect(summaryRes.body.data.kpis.closed).toBe(1);

    const analyticsRes = await adminAgent.get('/api/dashboard/analytics');
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.data.totals.students).toBe(2);
  });

  it('returns 404 for missing complaint records and supports pagination', async () => {
    const { agent: studentAgent } = await createAndLoginUser({
      name: 'Pagination Student',
      email: 'page@campus.edu',
      password: 'Password123!',
      department: 'IT',
      role: ROLES.STUDENT,
    });

    const notFound = await studentAgent.get('/api/complaints/64b1f9c2e1b2c3d4e5f6a7b8');
    expect(notFound.status).toBe(404);

    for (let i = 1; i <= 3; i++) {
      await studentAgent.post('/api/complaints').send({
        title: `Test Complaint ${i}`,
        description: `Detailed description for complaint number ${i}.`,
        category: 'Other',
        location: 'Main Building',
        priority: 'LOW',
      });
    }

    const page1 = await studentAgent.get('/api/complaints?page=1&limit=2');
    expect(page1.status).toBe(200);
    expect(page1.body.data.complaints).toHaveLength(2);
    expect(page1.body.data.pagination.total).toBe(3);
    expect(page1.body.data.pagination.totalPages).toBe(2);
  });
});
