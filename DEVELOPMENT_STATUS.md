# DEVELOPMENT STATUS

Product: MAESTRO.ONLINE  
Philosophy: SIMPLE BY DESIGN.

## Current phase

**Working local workspace with account profiles and student photos.**  
Authentication, teacher profiles, classroom records, attendance, grades, and the remaining teacher modules save real data.

## Completed

### Phase 1 — Foundation, branding, landing page, and navigation

- Next.js App Router project with TypeScript and Tailwind CSS
- Brand identity, Inter typography, and reusable design tokens
- Public landing page, marketing navigation, and workspace shell

### Working application

- Local SQLite database at `data/maestro.db`
- Hosted Postgres path when `DATABASE_URL` is set
- Register, email verification, login, logout, password reset, and profile
- Protected workspace routes
- Classroom subjects, classes, students, and enrollment
- Attendance save and history
- Gradebook with missing-score rules and weighted finals
- Assessment questions, documents, lessons, calendar, notifications, and reports
- Honest subscription, Maestro Snap, and offline status screens
- Individual teacher profiles with photo upload
- Student profiles with search, filters, and 5 MB photo upload
- Account-based data isolation for each teacher workspace

## Working now

- Teacher accounts and sessions, including the provisioned local workspace account
- Live dashboard counts from saved records
- Classroom, attendance, and grade workflows
- Remaining modules persist teacher-entered data
- Profile photos and student photos stored under `data/uploads`
- Login stays on the form when the teacher database cannot be opened, instead of crashing the page
- Proxy redirects only page visits, so login and logout server actions can finish
- Local development still uses SQLite when `DATABASE_URL` is unset
- Hosted Postgres login, sessions, and classroom writes work when `DATABASE_URL` is set

## Not connected yet

- Supabase cloud database, because no project credentials are configured
- Live Vercel login still needs `DATABASE_URL` on the project and a deploy of the hosted database code
- Outgoing email, so verification and reset links appear in the app
- Payment checkout, so plans cannot be purchased yet
- OCR, so Maestro Snap saves teacher-reviewed text only
- Cloud sync / PWA background sync
- Persistent photo storage on Vercel. Profile and student photos still write to the local filesystem

## Notes

Missing grades are never treated as zero. Payments and OCR are not simulated. Docker/Supabase is not required for the current local workspace. Authentication is structured around hashed passwords and session cookies so a hosted provider can replace the local store later. The live site cannot keep the local SQLite file, so production login uses hosted Postgres through `DATABASE_URL`.
