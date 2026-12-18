# CampusFix API Documentation

Base URL: `http://localhost:5000/api`

All protected endpoints require a valid HTTP-only cookie (`campusfix_token`) set during login/registration (or `Authorization: Bearer <token>`).

## Standard Response Format

Success:
```json
{
  "success": true,
  "message": "Descriptive message",
  "data": {}
}
```

Error:
```json
{
  "success": false,
  "message": "Error description",
  "errors": []
}
```

---

## Authentication

- `POST /auth/register` — Public student registration (`name`, `email`, `password`, `department`, `phone?`). Always creates `STUDENT` role.
- `POST /auth/login` — Authenticates user (`email`, `password`) and sets HTTP-only JWT cookie.
- `POST /auth/logout` — Clears auth cookie.
- `GET /auth/me` — Returns currently authenticated user profile.

## Users

- `GET /users` *(Admin)* — List users with optional `role`, `isActive`, `search` query params.
- `GET /users/:id` *(Admin or Self)* — Fetch user details.
- `POST /users/staff` *(Admin)* — Create `STAFF` or `ADMIN` account.
- `PATCH /users/:id/status` *(Admin)* — Activate or deactivate user (`{ "isActive": boolean }`).
- `PATCH /users/:id` *(Admin or Self)* — Update `name`, `department`, `phone`.

## Complaints

- `POST /complaints` *(Student, Admin)* — `multipart/form-data` (`title`, `description`, `category`, `location`, `room?`, `priority`, `attachment?`). Max 5 MB JPEG/PNG/WebP.
- `GET /complaints` — Role-scoped list (`search`, `status`, `priority`, `category`, `startDate`, `endDate`, `sort`, `page`, `limit`).
- `GET /complaints/:id` — Role-scoped complaint details (accepts Mongo `_id` or `CF-YYYY-XXXXXX`).
- `PATCH /complaints/:id` — Student can edit while `OPEN` (cannot set `URGENT`); Admin can edit and set `URGENT`.
- `PATCH /complaints/:id/assign` *(Admin)* — Assign/reassign to active staff (`{ "staffId": "...", "note": "..." }`).
- `PATCH /complaints/:id/status` *(Staff, Admin)* — Transition status (`ASSIGNED`/`REOPENED` -> `IN_PROGRESS` -> `RESOLVED` for staff; any valid status for admin).
- `POST /complaints/:id/confirm` *(Student owner, Admin)* — Confirms `RESOLVED` complaint and sets status to `CLOSED`.
- `POST /complaints/:id/reopen` *(Student owner, Admin)* — Reopens `RESOLVED` complaint within 7 days (`{ "reason": "..." }`).
- `GET /complaints/:id/activity` — Returns full activity log.
- `GET /complaints/:id/assignment-history` — Returns `ASSIGNED` / `REASSIGNED` entries.

## Comments

- `GET /complaints/:id/comments` — Returns chronological comments (excludes `isInternal: true` for students).
- `POST /complaints/:id/comments` — Adds comment (`{ "message": "...", "isInternal": boolean }`).

## Notifications

- `GET /notifications` — Paginated user notifications and `unreadCount`.
- `PATCH /notifications/:id/read` — Marks a notification as read.
- `PATCH /notifications/read-all` — Marks all user notifications as read.

## Dashboard

- `GET /dashboard/summary` — Role-specific KPIs and recent complaints.
- `GET /dashboard/analytics` *(Admin)* — Status, category, and priority distributions.
- `GET /dashboard/staff-workload` *(Admin)* — Per-staff complaint counts.
