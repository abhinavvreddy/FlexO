sample_data.sql README

This file creates sample/demo data for testing the dashboard and reporting features.

What it creates:
- membership_plans: Basic, Standard, Premium
- users (profile rows): admin@gymflow.com, trainer1@gymflow.com, trainer2@gymflow.com, member1@example.com, member2@example.com, member3@example.com
- trainers rows for trainer1/trainer2
- members rows for member1..member3
- trainer_members assignments: member1+member2 -> trainer1, member3 -> trainer2
- member_memberships linking members to plans (Standard or Premium)
- invoices and payments for the memberships
- attendance records (sessions) with trainer_id populated

How to run
1. Open your Supabase project -> SQL editor.
2. Paste `supabase/sql/sample_data.sql` and run it.
3. Verify created rows via SELECT queries or use the preview script in `supabase/sql/preview_delete_demo.sql` (not directly related).

Notes
- These sample profile rows are created in `public.users`. If you also want matching Supabase Auth users (in `auth.users`), you should create auth users via the Supabase dashboard or API and use their `id` values as `users.id` so authentication works end-to-end.
- The SQL uses `gen_random_uuid()` and joins to find created ids to link data.
- Feel free to modify emails, names, or counts to match your desired demo dataset.
