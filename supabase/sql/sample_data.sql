-- sample_data.sql
-- Creates sample membership plans, users (admin, trainers, members), member memberships,
-- trainer assignments, invoices, payments, and attendance (sessions).
-- Run this in Supabase SQL editor in your project. Review before executing.

BEGIN;

-- Ensure roles exist
INSERT INTO public.roles (name)
VALUES ('Admin'), ('Trainer'), ('Member')
ON CONFLICT (name) DO NOTHING;

-- Create membership plans
INSERT INTO public.membership_plans (name, duration_days, price, benefits, is_active)
VALUES
  ('Basic', 30, 29.99, 'Access to gym equipment during staffed hours', true),
  ('Standard', 90, 79.99, 'Group classes + standard access', true),
  ('Premium', 365, 299.99, 'All classes, free PT sessions, premium support', true)
ON CONFLICT (name) DO NOTHING;

-- Create sample users (application profile rows). These IDs are generated server-side.
-- NOTE: If you use Supabase Auth, you may want to create matching auth users separately.
WITH role_ids AS (
  SELECT id as admin_id FROM public.roles WHERE name = 'Admin'
), trainer_role AS (
  SELECT id as trainer_id FROM public.roles WHERE name = 'Trainer'
), member_role AS (
  SELECT id as member_id FROM public.roles WHERE name = 'Member'
)
INSERT INTO public.users (id, role_id, email, password_hash, first_name, last_name, phone)
SELECT gen_random_uuid(), (SELECT admin_id FROM role_ids), 'admin@gymflow.com', '', 'Admin', 'User', '+10000000001'
UNION ALL
SELECT gen_random_uuid(), (SELECT trainer_id FROM trainer_role), 'trainer1@gymflow.com', '', 'Alex', 'Coach', '+10000000002'
UNION ALL
SELECT gen_random_uuid(), (SELECT trainer_id FROM trainer_role), 'trainer2@gymflow.com', '', 'Taylor', 'Coach', '+10000000003'
UNION ALL
SELECT gen_random_uuid(), (SELECT member_id FROM member_role), 'member1@example.com', '', 'Sam', 'Member', '+10000000004'
UNION ALL
SELECT gen_random_uuid(), (SELECT member_id FROM member_role), 'member2@example.com', '', 'Jordan', 'Member', '+10000000005'
UNION ALL
SELECT gen_random_uuid(), (SELECT member_id FROM member_role), 'member3@example.com', '', 'Casey', 'Member', '+10000000006'
;

-- Link trainers and members and create member rows
-- Match users to their generated ids
WITH t AS (
  SELECT id FROM public.users WHERE email = 'trainer1@gymflow.com' LIMIT 1
), t2 AS (
  SELECT id FROM public.users WHERE email = 'trainer2@gymflow.com' LIMIT 1
), m1 AS (
  SELECT id FROM public.users WHERE email = 'member1@example.com' LIMIT 1
), m2 AS (
  SELECT id FROM public.users WHERE email = 'member2@example.com' LIMIT 1
), m3 AS (
  SELECT id FROM public.users WHERE email = 'member3@example.com' LIMIT 1
)
INSERT INTO public.trainers (user_id, bio, certifications)
SELECT t.id, 'Certified strength coach', 'NASM' FROM t
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO public.trainers (user_id, bio, certifications)
SELECT t2.id, 'Group fitness instructor', 'ACE' FROM t2
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO public.members (user_id, emergency_contact_name, emergency_contact_phone, status)
SELECT m1.id, 'Taylor Parent', '+10000000111', 'Active' FROM m1
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO public.members (user_id, emergency_contact_name, emergency_contact_phone, status)
SELECT m2.id, 'Jordan Parent', '+10000000222', 'Active' FROM m2
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO public.members (user_id, emergency_contact_name, emergency_contact_phone, status)
SELECT m3.id, 'Casey Parent', '+10000000333', 'Active' FROM m3
ON CONFLICT (user_id) DO NOTHING;

-- Assign members to trainers
INSERT INTO public.trainer_members (trainer_id, member_id)
SELECT tr.id, m.id FROM public.trainers tr
JOIN public.members m ON m.user_id IN (
  (SELECT id FROM public.users WHERE email = 'member1@example.com'),
  (SELECT id FROM public.users WHERE email = 'member2@example.com')
)
WHERE tr.user_id = (SELECT id FROM public.users WHERE email = 'trainer1@gymflow.com')
ON CONFLICT (trainer_id, member_id) DO NOTHING;

-- Assign member3 to trainer2
INSERT INTO public.trainer_members (trainer_id, member_id)
SELECT tr.id, m.id FROM public.trainers tr, public.members m
WHERE tr.user_id = (SELECT id FROM public.users WHERE email = 'trainer2@gymflow.com')
AND m.user_id = (SELECT id FROM public.users WHERE email = 'member3@example.com')
ON CONFLICT (trainer_id, member_id) DO NOTHING;

-- Create memberships for members
INSERT INTO public.member_memberships (member_id, plan_id, start_date, end_date, is_active)
SELECT m.id, p.id, CURRENT_DATE - INTERVAL '15 days', CURRENT_DATE + (p.duration_days || ' days')::interval, true
FROM public.members m
JOIN public.users u ON u.id = m.user_id
JOIN public.membership_plans p ON p.name = 'Standard'
WHERE u.email IN ('member1@example.com','member2@example.com')
ON CONFLICT DO NOTHING;

-- member3 gets Premium
INSERT INTO public.member_memberships (member_id, plan_id, start_date, end_date, is_active)
SELECT m.id, p.id, CURRENT_DATE - INTERVAL '40 days', CURRENT_DATE + (p.duration_days || ' days')::interval, true
FROM public.members m
JOIN public.users u ON u.id = m.user_id
JOIN public.membership_plans p ON p.name = 'Premium'
WHERE u.email = 'member3@example.com'
ON CONFLICT DO NOTHING;

-- Create invoices and payments (monthly revenue sample)
INSERT INTO public.invoices (member_id, plan_id, amount, due_date, status)
SELECT m.id, mm.plan_id, p.price, CURRENT_DATE - INTERVAL '10 days', 'paid'
FROM public.members m
JOIN public.member_memberships mm ON mm.member_id = m.id
JOIN public.membership_plans p ON p.id = mm.plan_id
WHERE m.id IN (SELECT id FROM public.members)
ON CONFLICT DO NOTHING;

-- Link payments to invoices
INSERT INTO public.payments (invoice_id, amount, method, paid_at, reference)
SELECT i.id, i.amount, 'card', i.created_at, 'TX-' || substring(i.id::text, 1, 8)
FROM public.invoices i
WHERE i.id IN (SELECT id FROM public.invoices)
ON CONFLICT DO NOTHING;

-- Create attendance records (sessions) with trainer_id to represent trainer-led sessions
INSERT INTO public.attendance (member_id, trainer_id, checkin_time, checkout_time)
SELECT m.id,
  (SELECT id FROM public.trainers WHERE user_id = (SELECT id FROM public.users WHERE email = 'trainer1@gymflow.com')),
  now() - (INTERVAL '3 days' * floor(random()*5)), now() - (INTERVAL '3 days' * floor(random()*5)) + INTERVAL '1 hour'
FROM public.members m
WHERE m.id IN (SELECT id FROM public.members)
ON CONFLICT DO NOTHING;

COMMIT;

-- Quick verification queries (run separately if desired):
-- SELECT u.email, m.id as member_id, mp.name as plan_name FROM public.users u JOIN public.members m ON m.user_id = u.id JOIN public.member_memberships mm ON mm.member_id = m.id JOIN public.membership_plans mp ON mp.id = mm.plan_id;
-- SELECT tr.user_id, count(tm.member_id) as assigned_count FROM public.trainer_members tm JOIN public.trainers tr ON tr.id = tm.trainer_id GROUP BY tr.user_id;
-- SELECT date_trunc('month', paid_at) as month, sum(amount) as revenue FROM public.payments GROUP BY 1 ORDER BY 1 DESC LIMIT 12;
