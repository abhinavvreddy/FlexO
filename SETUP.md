# GymFlow Setup Guide

This guide will walk you through setting up the GymFlow Gym Management System from scratch.

## Prerequisites

- Node.js 18 or higher
- A Supabase account (free tier works)
- Git (optional)

## Step 1: Supabase Setup

### 1.1 Create a Supabase Project

1. Go to [https://app.supabase.com](https://app.supabase.com)
2. Click "New Project"
3. Fill in:
   - Project name: `gymflow` (or any name you prefer)
   - Database password: Choose a strong password
   - Region: Select the closest region to your users
4. Click "Create new project"
5. Wait for the project to be provisioned (2-3 minutes)

### 1.2 Get Your Project Credentials

1. In your Supabase project dashboard, click on the "Settings" icon (gear) in the left sidebar
2. Click on "API" under Project Settings
3. Copy these two values:
   - **Project URL** (looks like `https://xxxxxxxxxxxxx.supabase.co`)
   - **anon public** key (under "Project API keys")

### 1.3 Apply Database Migration

1. In your Supabase project, click on the "SQL Editor" icon in the left sidebar
2. Click "New query"
3. Open the file `scripts/create_gym_management_schema.sql` from this project
4. Copy the entire contents and paste it into the SQL Editor
5. Click "Run" or press Cmd/Ctrl + Enter
6. You should see "Success. No rows returned" - this means all tables were created

### 1.4 Seed the Database (Optional but Recommended)

1. Still in the SQL Editor, click "New query"
2. Open the file `scripts/seed.sql` from this project
3. Copy the entire contents and paste it into the SQL Editor
4. Click "Run"
5. This will create:
   - 2 Admin users
   - 5 Trainers
   - 50 Members
   - 3 Membership plans
   - Sample attendance records
   - Sample invoices and payments
   - 15 Equipment items
   - Upcoming fitness classes

## Step 2: Local Project Setup

### 2.1 Install Dependencies

```bash
npm install
```

### 2.2 Configure Environment Variables

1. Open the `.env.local` file in the project root
2. Replace the placeholder values with your Supabase credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

### 2.3 Start Development Server

```bash
npm run dev
```

The application will be available at [http://localhost:3000](http://localhost:3000)

## Step 3: First Login

If you ran the seed script, you can log in with these demo accounts:

### Admin Account
- Email: `admin@gymflow.com`
- Password: `password123`

### Trainer Account
- Email: `trainer1@gymflow.com`
- Password: `password123`

### Member Account
- Email: `member1@example.com`
- Password: `password123`

**Note**: In the seed script, passwords are stored as placeholder hashes. In a production environment, you would implement proper password hashing with bcrypt.

## Step 4: Verify Setup

After logging in as an admin, verify that:

1. **Dashboard** shows KPIs and charts with data
2. **Members** page displays the seeded members
3. **Trainers** page shows trainer profiles
4. **Classes** page lists upcoming classes
5. **Equipment** page shows gym equipment
6. **Payments** page displays invoices and payment records

## Troubleshooting

### "Invalid Supabase URL" Error

- Verify that you've correctly copied the Supabase URL into `.env.local`
- Make sure the URL starts with `https://`
- Restart the development server after changing environment variables

### Database Connection Issues

- Check that your database migration ran successfully
- Verify that all tables were created in Supabase (SQL Editor > Tables)
- Make sure Row Level Security (RLS) is enabled on all tables

### Login Not Working

- Verify that the seed script ran successfully
- Check the `users` table in Supabase to confirm users exist
- In production, implement proper password hashing

### No Data Showing

- Run the seed script if you haven't already
- Check browser console for API errors
- Verify that Supabase API keys are correct

## Production Deployment

### Environment Variables

Set these environment variables in your hosting platform:

```
NEXT_PUBLIC_SUPABASE_URL=your_production_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_production_anon_key
```

### Build for Production

```bash
npm run build
```

This creates an optimized static export in the `out` directory.

### Deploy Options

The built application can be deployed to:
- Vercel (recommended for Next.js)
- Netlify
- AWS S3 + CloudFront
- Any static hosting service

## Security Considerations

### Before Going to Production

1. **Implement Password Hashing**
   - The current implementation uses placeholder password hashing
   - Integrate bcrypt or similar for real password hashing
   - Hash passwords on signup/login

2. **Update RLS Policies**
   - Review and test all Row Level Security policies
   - Ensure users can only access their own data
   - Test with different user roles

3. **Add Rate Limiting**
   - Implement rate limiting on API endpoints
   - Protect against brute force attacks

4. **Enable Email Verification**
   - Configure Supabase Auth for email verification
   - Set up email templates in Supabase

5. **Set Up Proper Logging**
   - Implement error logging and monitoring
   - Set up alerts for critical issues

6. **Backup Strategy**
   - Enable Supabase automatic backups
   - Test restore procedures

## Additional Features to Consider

- Email notifications for invoices and class bookings
- Payment gateway integration (Stripe)
- Mobile app using React Native
- Member check-in kiosk mode
- Trainer scheduling calendar
- Automated membership renewals
- SMS notifications
- QR code member cards
- Nutrition tracking
- Workout plan builder

## Support

For issues or questions:
- Check the main README.md for API documentation
- Review Supabase documentation at [https://supabase.com/docs](https://supabase.com/docs)
- Check Next.js documentation at [https://nextjs.org/docs](https://nextjs.org/docs)

## Next Steps

1. Customize the branding (logo, colors, name)
2. Add your gym's specific membership plans
3. Configure trainer profiles
4. Set up your equipment inventory
5. Create a class schedule
6. Import existing member data (if applicable)
7. Test all user flows
8. Deploy to production

Congratulations! Your GymFlow system is ready to use.
