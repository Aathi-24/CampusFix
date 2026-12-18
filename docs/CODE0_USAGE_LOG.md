# Code0 AI Development Usage Log

This document tracks the five required Code0 (`frigga.code0` VS Code extension) development activities for the CampusFix Frigga Labs assessment.

> [!NOTE]
> Because automated execution in this environment cannot directly invoke the interactive `frigga.code0` VS Code extension UI, the prompts below are prepared for you to run in Code0 inside VS Code. Save your genuine Code0 screenshots in `docs/code0-evidence/` and update the status of each activity from **PENDING USER EXECUTION** to **COMPLETED** once verified.

---

## Activity 1: Project Understanding and Architecture
- **Status:** PENDING USER EXECUTION
- **Objective:** Inspect the CampusFix repository structure, validate separation of concerns, and identify architectural risks.
- **Prompt to run in Code0:**
  > "Inspect the CampusFix repository (`backend/` and `frontend/`). Summarize the MVC/service architecture, database schema relationships, and identify any potential security or maintainability risks."
- **Files / Components:** `backend/src/app.ts`, `backend/src/models/*`, `frontend/src/routes/AppRoutes.tsx`
- **Verification Checklist:** Confirm all 5 Mongoose models, role-based routes, and API response conventions match the specification.

## Activity 2: Backend Development
- **Status:** PENDING USER EXECUTION
- **Objective:** Review backend complaint workflow, status transition rules, and RBAC enforcement.
- **Prompt to run in Code0:**
  > "Review `backend/src/services/complaint.service.ts` and `backend/src/middleware/auth.middleware.ts`. Verify that students cannot escalate priority to URGENT, cannot view internal comments, and that staff status transitions are strictly validated."
- **Files / Components:** `backend/src/services/complaint.service.ts`, `backend/src/middleware/*`
- **Verification Checklist:** Run `cd backend && npm test` and inspect test assertions.

## Activity 3: Frontend Development
- **Status:** PENDING USER EXECUTION
- **Objective:** Review reusable React components, form validation, and responsive layout.
- **Prompt to run in Code0:**
  > "Review `frontend/src/pages/shared/ComplaintDetailPage.tsx` and `frontend/src/pages/student/SubmitComplaintPage.tsx`. Check Zod validation, loading/error states, and role-based UI controls."
- **Files / Components:** `frontend/src/pages/shared/ComplaintDetailPage.tsx`, `frontend/src/pages/student/SubmitComplaintPage.tsx`
- **Verification Checklist:** Run `cd frontend && npm run build && npm test` and test mobile/desktop views in browser.

## Activity 4: Debugging and Refactoring
- **Status:** PENDING USER EXECUTION
- **Objective:** Identify edge cases, regex injection risks, or duplicate logic for refactoring.
- **Prompt to run in Code0:**
  > "Audit `backend/src/controllers/` and `frontend/src/utils/formatters.ts` for error handling, input sanitization, and code duplication. Suggest any targeted improvements."
- **Files / Components:** `backend/src/controllers/*`, `frontend/src/utils/formatters.ts`
- **Verification Checklist:** Apply any approved refactoring and re-run both backend and frontend test suites.

## Activity 5: Testing and Code Review
- **Status:** PENDING USER EXECUTION
- **Objective:** Review test coverage and perform final pre-submission code review.
- **Prompt to run in Code0:**
  > "Review `backend/tests/complaints.test.ts` and `frontend/src/test/`. Identify any untested edge cases in the complaint lifecycle or authentication flow."
- **Files / Components:** `backend/tests/*`, `frontend/src/test/*`
- **Verification Checklist:** Execute `npm test` in both `backend/` and `frontend/` and verify zero failures.
