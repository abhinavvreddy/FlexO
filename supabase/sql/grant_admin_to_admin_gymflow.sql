-- Grant Admin role to admin@gymflow.com
--
-- This script will upsert a profile row in public.users for admin@gymflow.com
-- and set its role to 'Admin'. It does NOT create a Supabase Auth user in
-- the `auth.users` table. If you intend to sign in with this email, create
-- the corresponding auth user in Supabase Auth (dashboard or API) and make
-- sure the `users.id` matches the auth user's id if you want sign-in to work.
--
-- Run this in your Supabase project's SQL editor.

BEGIN;

-- Ensure the Admin role exists (the migration already inserts roles but this is safe)
INSERT INTO roles (name)
SELECT 'Admin'
ON CONFLICT (name) DO NOTHING;

-- Upsert the admin profile and assign the Admin role
INSERT INTO public.users (role_id, email, password_hash, first_name, last_name)
SELECT r.id, 'admin@gymflow.com', '', 'Admin', 'User'
FROM roles r
WHERE r.name = 'Admin'
ON CONFLICT (email) DO UPDATE
SET role_id = (SELECT id FROM roles WHERE name = 'Admin'),
    updated_at = now();

COMMIT;

-- Verification (optional):
-- SELECT u.id, u.email, r.name as role FROM public.users u JOIN roles r ON r.id = u.role_id WHERE u.email = 'admin@gymflow.com';
