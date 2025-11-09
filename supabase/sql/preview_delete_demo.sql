-- preview_delete_demo.sql
-- Preview rows related to demo/test accounts before deletion.
-- Run this in the Supabase SQL editor to review what will be removed.

BEGIN;

-- Users matching demo emails
SELECT id, email, role_id, created_at FROM public.users
WHERE email IN ('admin@gymflow.com','trainer1@gymflow.com','member1@example.com');

-- Members rows for those users
SELECT m.* FROM public.members m
JOIN public.users u ON m.user_id = u.id
WHERE u.email IN ('admin@gymflow.com','trainer1@gymflow.com','member1@example.com');

-- Trainers rows for those users
SELECT t.* FROM public.trainers t
JOIN public.users u ON t.user_id = u.id
WHERE u.email IN ('admin@gymflow.com','trainer1@gymflow.com','member1@example.com');

-- Invoices for those members
SELECT i.* FROM public.invoices i
JOIN public.members m ON i.member_id = m.id
JOIN public.users u ON m.user_id = u.id
WHERE u.email IN ('admin@gymflow.com','trainer1@gymflow.com','member1@example.com');

-- Payments for those invoices
SELECT p.* FROM public.payments p
JOIN public.invoices i ON p.invoice_id = i.id
JOIN public.members m ON i.member_id = m.id
JOIN public.users u ON m.user_id = u.id
WHERE u.email IN ('admin@gymflow.com','trainer1@gymflow.com','member1@example.com');

-- Attendance for those members
SELECT a.* FROM public.attendance a
JOIN public.members m ON a.member_id = m.id
JOIN public.users u ON m.user_id = u.id
WHERE u.email IN ('admin@gymflow.com','trainer1@gymflow.com','member1@example.com');

-- Class bookings for those members
SELECT cb.* FROM public.class_bookings cb
JOIN public.members m ON cb.member_id = m.id
JOIN public.users u ON m.user_id = u.id
WHERE u.email IN ('admin@gymflow.com','trainer1@gymflow.com','member1@example.com');

ROLLBACK;

-- Note: the script wraps queries in a transaction with ROLLBACK so nothing is changed.
-- Review results, then run the delete script when you're ready.
