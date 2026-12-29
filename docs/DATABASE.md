# DATABASE

The current workspace uses a local SQLite database at `data/maestro.db` because Supabase credentials are not configured.

Tables in use:

1. users
2. sessions
3. email_tokens
4. profiles
5. subscriptions
6. subjects
7. classes
8. students
9. student_enrollments
10. attendance_sessions
11. attendance_records
12. grading_periods
13. grade_categories
14. assessments
15. questions
16. grades
17. lesson_plans
18. documents
19. calendar_events
20. notifications
21. learning_materials

Every teacher-owned record is keyed by UUID and filtered by the signed-in user. Supabase Row Level Security remains the planned cloud model when credentials are available.
