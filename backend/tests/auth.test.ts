import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { User } from '../src/models/User';
import { ROLES } from '../src/utils/constants';

const app = createApp();

describe('Authentication & Authorization API', () => {
  it('registers a student account and sets an HTTP-only auth cookie', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Aarav Sharma',
      email: 'aarav@campus.edu',
      password: 'Password123!',
      department: 'Computer Science',
      role: 'ADMIN', // Attempted privilege escalation must be ignored
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.role).toBe(ROLES.STUDENT);
    expect(res.body.data.user.password).toBeUndefined();
    expect(res.headers['set-cookie']).toBeDefined();
    expect(res.headers['set-cookie'][0]).toContain('HttpOnly');
  });

  it('rejects duplicate email registration', async () => {
    await User.create({
      name: 'Existing User',
      email: 'dup@campus.edu',
      password: 'Password123!',
      department: 'Physics',
      role: ROLES.STUDENT,
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'New User',
      email: 'dup@campus.edu',
      password: 'Password123!',
      department: 'Physics',
    });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('logs in with valid credentials and persists session via /api/auth/me', async () => {
    const agent = request.agent(app);

    await agent.post('/api/auth/register').send({
      name: 'Priya Nair',
      email: 'priya@campus.edu',
      password: 'Password123!',
      department: 'Electronics',
    });

    await agent.post('/api/auth/logout');

    const loginRes = await agent.post('/api/auth/login').send({
      email: 'priya@campus.edu',
      password: 'Password123!',
    });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.user.email).toBe('priya@campus.edu');

    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.name).toBe('Priya Nair');
  });

  it('rejects invalid login credentials', async () => {
    await User.create({
      name: 'Test User',
      email: 'test@campus.edu',
      password: 'Password123!',
      department: 'Math',
      role: ROLES.STUDENT,
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'test@campus.edu',
      password: 'WrongPassword!',
    });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('blocks unauthenticated access to protected endpoints', async () => {
    const res = await request(app).get('/api/complaints');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('blocks non-admin users from admin-only endpoints', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send({
      name: 'Student One',
      email: 'student1@campus.edu',
      password: 'Password123!',
      department: 'Civil',
    });

    const res = await agent.get('/api/users');
    expect(res.status).toBe(403);
  });
});
