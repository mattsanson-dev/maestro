# DEVELOPMENT STATUS

Product: MAESTRO.ONLINE  
Philosophy: SIMPLE BY DESIGN.

## Current phase

**Working local workspace with student capacity and honest subscription billing.**  
Authentication, teacher profiles, classroom records, attendance, grades, and the remaining teacher modules save real data. Student capacity is calculated on the server. Payment checkout is still not connected.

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
- Teacher subscription at PHP 299/month with 50 base student slots
- Capacity add-on packages: +25 for PHP 99, +50 for PHP 179, +100 for PHP 299
- Server-side capacity, proration, add-on cancellation, and enrollment limits

## Working now

- Teacher accounts and sessions, including the provisioned local workspace account
- Live dashboard counts from saved records
- Classroom, attendance, and grade workflows
- Remaining modules persist teacher-entered data
- Profile photos and student photos stored in the teacher database, with local files kept as a fallback
- Login stays on the form when the teacher database cannot be opened, instead of crashing the page
- Proxy redirects only page visits, so login and logout server actions can finish
- Local development still uses SQLite when `DATABASE_URL` is unset
- Hosted Postgres login, sessions, classroom writes, and photo uploads work when `DATABASE_URL` is set
- Reload recovers a stale page after a new deployment instead of leaving a crashed form action
- New teachers start with a 14-day trial and 50 student slots
- Adding a student is blocked when the current capacity is full
- Subscription & Student Capacity shows live slot counts, package prices, and purchase history
- Confirming an add-on purchase does not increase capacity unless a payment is verified

## Not connected yet

- Supabase cloud database, because no project credentials are configured
- Outgoing email, so verification and reset links appear in the app
- Payment checkout, so plans and capacity add-ons cannot be purchased yet
- OCR, so Maestro Snap saves teacher-reviewed text only
- Cloud sync / PWA background sync
- Student portal, teacher QR enrollment, and an admin dashboard, which are not part of the current teacher workspace

## Notes

Missing grades are never treated as zero. Payments and OCR are not simulated. Docker/Supabase is not required for the current local workspace. Authentication is structured around hashed passwords and session cookies so a hosted provider can replace the local store later. The live site cannot keep the local SQLite file, so production login uses hosted Postgres through `DATABASE_URL`. Capacity add-ons stay inactive until a configured payment provider verifies the payment. Existing student records are kept if capacity later falls below the current student count.
