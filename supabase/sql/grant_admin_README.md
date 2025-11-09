What this does

- Upserts a profile row in `public.users` with email `admin@gymflow.com` and assigns it the `Admin` role.
- Safe to run multiple times.

Important notes

- This only touches the `public.users` profile table. It does NOT create a Supabase Auth user in `auth.users`.
- To sign in using email/password as admin@gymflow.com you must also create the corresponding auth user in Supabase (Auth → Users in the dashboard) and ensure the `auth.users.id` matches the `public.users.id` if you want client sign-in to map to the profile row automatically.

How to run

1. Open your Supabase project → SQL editor.
2. Paste the contents of `grant_admin_to_admin_gymflow.sql` (or upload the file) and run it.
3. Optionally run the verification query at the bottom of the script to confirm the role assignment.

Undo

- To revoke admin role run:
  ```sql
  UPDATE public.users SET role_id = (SELECT id FROM roles WHERE name = 'Member') WHERE email = 'admin@gymflow.com';
  ```

If you want me to also create a matching Supabase Auth user (so the account can actually sign in), I can provide instructions or a small script — you'll need to run that from the Supabase dashboard or via the Supabase Admin API (service role key required).