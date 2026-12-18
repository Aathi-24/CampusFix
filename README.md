# CampusFix — Smart Campus Issue Reporting and Management System

**Tagline:** *Making Campus Better, One Report at a Time.*

CampusFix is a full-stack MERN (MongoDB, Express.js, React, Node.js) + TypeScript web application built for the **Frigga Labs** technical assessment. It replaces informal campus maintenance reporting with a transparent, role-based complaint tracking, assignment, and analytics platform.

---

## Problem Statement

Educational institutions often handle campus infrastructure complaints (electrical issues, plumbing, Wi-Fi outages, classroom equipment, furniture, cleanliness) through verbal reports or informal messaging. This leads to:
- Unnoticed or forgotten complaints.
- No visibility for students to track resolution progress.
- Difficulty prioritizing urgent issues for maintenance teams.
- Lack of centralized records and performance analytics for administrators.

## Solution Overview

CampusFix centralizes campus issue reporting with strict role-based workflows:
- **Students** submit complaints with optional image attachments, track status timelines, edit open complaints, communicate with staff, confirm resolution, or reopen recently resolved issues within 7 days.
- **Maintenance Staff** view their assigned queue, update work progress (`IN_PROGRESS`, `RESOLVED`), and add public or internal notes.
- **Administrators** oversee all complaints, assign/reassign staff (with inactive-account safeguards), escalate priorities (`URGENT`), manage user/staff accounts, and inspect real-time MongoDB-aggregated analytics.

---

## Technologies Used

### Frontend
- React 18, TypeScript, Vite
- Tailwind CSS (light-themed SaaS interface)
- React Router DOM v7
- Axios (with `withCredentials: true` for HTTP-only cookie auth)
- TanStack Query v5
- React Hook Form + Zod
- Recharts (analytics visualizations)
- Lucide React Icons

### Backend
- Node.js, Express.js, TypeScript
- MongoDB + Mongoose ODM
- JWT authentication stored in HTTP-only cookies
- `bcryptjs` password hashing
- Zod request validation
- `cookie-parser`, `helmet`, `cors`, `express-rate-limit`
- `multer` + local/Cloudinary storage abstraction

### Testing
- Vitest, Supertest, MongoDB Memory Server (backend integration tests)
- Vitest, React Testing Library, jsdom (frontend unit/component tests)

---

## Application Architecture

```mermaid
flowchart LR
    U[Browser: React + Vite + Tailwind] -->|HTTP-only Cookie + JSON/FormData| API[Express.js REST API]
    API --> MW[Auth, RBAC, Zod Validation, Rate Limit, Multer]
    MW --> SVC[Business Services]
    SVC --> DB[(MongoDB / Atlas)]
    SVC --> ST[Storage: Local Uploads or Cloudinary]
```

---

## Folder Structure

```text
CampusFix/
├── backend/
│   ├── src/
│   │   ├── config/          # env validation, MongoDB, Cloudinary
│   │   ├── controllers/     # HTTP request/response handlers
│   │   ├── middleware/      # auth, RBAC, Zod validation, multer, error handling
│   │   ├── models/          # User, Complaint, Comment, Notification, ActivityLog
│   │   ├── routes/          # Express route definitions
│   │   ├── scripts/         # Admin seed script
│   │   ├── services/        # Business logic & aggregations
│   │   ├── utils/           # Constants, AppError, response helpers
│   │   ├── validators/      # Zod schemas
│   │   ├── app.ts
│   │   └── server.ts
│   ├── tests/               # Vitest + Supertest + MongoDB Memory Server tests
│   ├── uploads/             # Local image uploads (development fallback)
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable UI, layout, timeline, comments, badges
│   │   ├── context/         # AuthContext, ToastContext
│   │   ├── layouts/         # DashboardLayout
│   │   ├── pages/           # Auth, Student, Staff, Admin, Shared pages
│   │   ├── routes/          # ProtectedRoute & AppRoutes
│   │   ├── services/        # Centralized Axios API modules
│   │   ├── test/            # Vitest + React Testing Library tests
│   │   ├── types/           # TypeScript domain interfaces
│   │   └── utils/           # Constants & formatters
│   └── .env.example
└── docs/
    ├── API_DOCUMENTATION.md
    ├── TESTING.md
    ├── DEPLOYMENT.md
    ├── CODE0_USAGE_LOG.md
    ├── CampusFix.postman_collection.json
    └── code0-evidence/
```

---

## MongoDB Database Design

- **Users**: `name`, `email` (unique), `password` (hashed, excluded by default), `role` (`STUDENT` | `STAFF` | `ADMIN`), `department`, `phone`, `isActive`, timestamps.
- **Complaints**: `complaintId` (unique `CF-YYYY-XXXXXX`), `title`, `description`, `category`, `location`, `room`, `priority`, `status`, `submittedBy` (ref `User`), `assignedTo` (ref `User`), `resolvedAt`, `attachments`, `statusHistory`, timestamps. Indexed on `complaintId`, `submittedBy`, `assignedTo`, `status`, `category`, `priority`, `createdAt`.
- **Comments**: `complaint` (ref `Complaint`), `author` (ref `User`), `message`, `isInternal` (hidden from students), timestamps.
- **Notifications**: `recipient` (ref `User`), `title`, `message`, `type`, `relatedComplaint` (ref `Complaint`), `isRead`, timestamps.
- **ActivityLogs**: `complaint` (ref `Complaint`), `performedBy` (ref `User`), `action`, `previousValue`, `newValue`, `description`, `createdAt`.

---

## API Endpoint Overview

See [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md) for full request/response details and [docs/CampusFix.postman_collection.json](docs/CampusFix.postman_collection.json) for the Postman collection.

- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- **Users**: `GET /api/users`, `GET /api/users/:id`, `POST /api/users/staff`, `PATCH /api/users/:id/status`, `PATCH /api/users/:id`
- **Complaints**: `POST /api/complaints`, `GET /api/complaints`, `GET /api/complaints/:id`, `PATCH /api/complaints/:id`, `PATCH /api/complaints/:id/assign`, `PATCH /api/complaints/:id/status`, `POST /api/complaints/:id/confirm`, `POST /api/complaints/:id/reopen`, `GET /api/complaints/:id/activity`, `GET /api/complaints/:id/assignment-history`
- **Comments**: `GET /api/complaints/:id/comments`, `POST /api/complaints/:id/comments`
- **Notifications**: `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all`
- **Dashboard**: `GET /api/dashboard/summary`, `GET /api/dashboard/analytics`, `GET /api/dashboard/staff-workload`

---

## Setup & Installation Instructions

### 1. Prerequisites
- Node.js v20+ (tested on v22.22.2)
- npm v10+
- MongoDB Atlas URI or local MongoDB instance

### 2. Configure Environment Variables

Copy `.env.example` to `.env` in both `backend/` and `frontend/`:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Update `backend/.env` with your `MONGODB_URI`, a strong `JWT_SECRET`, and `SEED_ADMIN_*` credentials.

### 3. Install Dependencies

```bash
cd backend && npm install
cd ../frontend && npm install
```

### 4. Seed Initial Administrator

```bash
cd backend
npm run seed
```

### 5. Run Development Servers

Backend (port 5000):
```bash
cd backend && npm run dev
```

Frontend (port 5173):
```bash
cd frontend && npm run dev
```

---

## Running Tests

### Backend Integration Tests (Vitest + Supertest + MongoDB Memory Server)
```bash
cd backend && npm test
```
Observed result: 2 test files, 8 tests passed (covering auth, role escalation protection, full complaint lifecycle, inactive staff assignment rejection, internal comment isolation, notifications, pagination, and dashboard aggregations).

### Frontend Component & Unit Tests (Vitest + React Testing Library)
```bash
cd frontend && npm test
```
Observed result: 4 test files, 6 tests passed (covering login validation/error handling, registration validation, badge rendering, and protected route redirects).

---

## Code0 AI Development Requirement

Five structured Code0 activities are documented in [docs/CODE0_USAGE_LOG.md](docs/CODE0_USAGE_LOG.md) with prompts ready for execution in VS Code using the `frigga.code0` extension. Evidence screenshots should be saved in `docs/code0-evidence/` after running those prompts in VS Code.

---

## Known Limitations & Future Enhancements

- **Local Image Storage on Ephemeral Hosts**: When Cloudinary credentials are omitted, images are stored in `backend/uploads/`. Production deployments on ephemeral filesystems (like Render free tier) should configure Cloudinary.
- **Email Notifications**: In-app notifications are persisted in MongoDB; email/SMS delivery is not yet integrated and is planned as a future enhancement.
- **Deployment**: Deployment instructions are provided in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md); a live URL should be added here once deployed.
