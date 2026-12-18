# CampusFix Testing Documentation

## Automated Tests

### Backend (`backend/tests/`)
Framework: **Vitest + Supertest + MongoDB Memory Server**

Run command:
```bash
cd backend && npm test
```

Covered scenarios:
- `tests/auth.test.ts` (6 tests):
  - Student registration & HTTP-only cookie issuance
  - Privilege escalation prevention (attempting `role: "ADMIN"` on register still creates `STUDENT`)
  - Duplicate email rejection (409)
  - Login + session persistence via `/api/auth/me`
  - Invalid login rejection (401)
  - Unauthenticated access rejection (401) and non-admin restriction (403)
- `tests/complaints.test.ts` (2 comprehensive integration tests):
  - Student cannot set `URGENT` priority (403)
  - Complaint creation with `CF-YYYY-XXXXXX` ID & `OPEN` status
  - Editing allowed while `OPEN`, blocked after `ASSIGNED`
  - Student isolation (other student gets 403)
  - Inactive staff assignment blocked (400)
  - Admin assignment -> staff notification
  - Staff status transitions & invalid transition rejection (400)
  - Internal comment isolation (hidden from student, visible to staff/admin)
  - Student reopen (`RESOLVED -> REOPENED`) and confirm (`RESOLVED -> CLOSED`)
  - Dashboard summary & analytics aggregations
  - Missing record 404 handling and pagination metadata

### Frontend (`frontend/src/test/`)
Framework: **Vitest + React Testing Library + jsdom**

Run command:
```bash
cd frontend && npm test
```

Covered scenarios:
- `LoginPage.test.tsx`: Validation errors and server error alert display
- `RegisterPage.test.tsx`: Required field validation
- `Badges.test.tsx`: Status and priority badge rendering
- `ProtectedRoute.test.tsx`: Unauthenticated redirect to `/login`

## Manual End-to-End Verification Checklist

1. **Student Registration & Login**: Register -> verify Student Dashboard -> refresh browser -> verify session persists.
2. **Complaint Submission**: Submit complaint with optional image -> verify in My Complaints.
3. **Admin Assignment**: Log in as seeded Admin -> assign complaint to active Staff -> verify Staff notification.
4. **Staff Resolution**: Log in as Staff -> mark `IN_PROGRESS` -> add comment -> mark `RESOLVED`.
5. **Student Confirmation & Reopen**: Log in as Student -> test Reopen -> resolve again -> Confirm Resolution -> verify `CLOSED`.
