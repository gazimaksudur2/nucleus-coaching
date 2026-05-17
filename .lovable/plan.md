## Nucleus Coaching Platform — Build Plan

Your spec describes a large multi-role platform (Admin, Teacher, Accountant, Guardian, Student) with attendance, exams, fees, reports, etc. A few important notes before we start:

### Stack reality check
- This Lovable project runs on **TanStack Start (React 19 + TypeScript + Tailwind v4)** with **serverless functions** for backend logic, not a separate Node.js/Express server. A standalone Node backend isn't supported in this environment.
- For database, auth, storage, and server logic I'll use **Lovable Cloud** (Postgres + auth + storage + server functions) instead of the FastAPI backend in your spec. Same data model, just hosted here.
- If you must integrate with your existing FastAPI backend instead, say so and I'll wire the React app to call it via `VITE_API_URL` instead of Lovable Cloud.

### Scope: too big for one shot
Your spec is ~50+ screens. Building it all in one turn would produce shallow, broken code. I'll deliver it in **phases**, each shippable and reviewable.

### Phase 1 (this turn) — Foundation
1. Enable Lovable Cloud (Postgres + auth)
2. Design system: Nucleus brand tokens (deep indigo + amber accent), typography (Sora + Inter), layout primitives
3. Database schema + RLS:
   - `profiles`, `user_roles` (enum: super_admin, admin, accountant, teacher, guardian, student)
   - `students`, `batches`, `batch_students`
   - `attendance_sessions`, `attendance_records`
   - `exams`, `exam_results`, `exam_subject_marks`
   - `invoices`, `payments`
4. Auth flow: login, signup, role-based redirect, protected routes via `_authenticated` layout
5. Role-aware shell: sidebar nav + topbar that adapts to user role
6. Landing page (`/`) — marketing intro for the platform
7. Login (`/login`) and Dashboard (`/dashboard`) with role-specific stat cards (real data)
8. Students list + create (`/students`) — admin/teacher only

### Phase 2 — Attendance
Sessions list, create session, mark attendance grid, finalize, audit log

### Phase 3 — Exams & Results
Exam CRUD, per-subject marks entry, publish/lock, student-facing report cards

### Phase 4 — Fees & Payments
Invoice generation, payment recording, defaulter list, receipts (PDF)

### Phase 5 — Reports & Polish
Charts (Recharts), Excel/PDF exports, guardian/student portals, settings, notifications

### Confirm before I start
1. **Backend:** Lovable Cloud (recommended) or wire to your existing FastAPI?
2. **Phase 1 scope above** look right, or do you want a different first slice (e.g., start with attendance instead of students)?
3. **Brand:** any logo / color preferences, or should I pick (deep indigo + amber, modern edu-tech)?

Reply with answers (or just "go" to accept defaults) and I'll build Phase 1.
