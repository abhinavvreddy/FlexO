import { redirect } from 'next/navigation';

// This route was removed per request — redirect users to the dashboard.
export default function CompleteProfileRedirect() {
  redirect('/dashboard');
}
