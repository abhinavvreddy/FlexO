"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';

export default function RegisterPage() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Sign up with Supabase Auth
      const { data, error } = await supabase.auth.signUp({ email, password });

      if (error) {
        throw error;
      }

      // If Supabase returned a user id, try to create profile row
      const userId = data?.user?.id;

      if (userId) {
        // Fetch Member role id
        const { data: roleData } = await supabase.from('roles').select('id').eq('name', 'Member').maybeSingle();
        const roleId = (roleData as any)?.id || null;

        // If session exists (email confirmation might be required), insert profile row
        if (data.session) {
          const { error: insertError } = await supabase.from('users').insert({
            id: userId,
            role_id: roleId,
            email,
            password_hash: '',
            first_name: firstName,
            last_name: lastName,
            phone: null,
          });

          if (insertError) {
            console.error('Error inserting profile:', insertError);
            // non-fatal: continue but warn the user
            toast({ title: 'Warning', description: 'Account created but profile could not be saved automatically.', variant: 'default' });
            // Continue; user can complete profile later
          } else {
            // If profile inserted successfully, create a members row for Member users
            try {
              const { error: memberError } = await supabase.from('members').insert({
                user_id: userId,
                emergency_contact_name: null,
                emergency_contact_phone: null,
                status: 'Active',
              });
              if (memberError) {
                console.warn('Could not create members row automatically:', memberError);
              }
            } catch (err) {
              console.warn('Members insertion error:', err);
            }
          }

          toast({ title: 'Registered', description: 'Account created — you are signed in now.' });
          router.push('/dashboard');
          return;
        }

        // If session is null, Supabase likely requires email confirmation
        toast({ title: 'Check your inbox', description: 'A confirmation email was sent. Confirm to complete registration.' });
        router.push('/login');
        return;
      }

      toast({ title: 'Error', description: 'Unable to create account', variant: 'destructive' });
    } catch (err: any) {
      console.error(err);
      toast({ title: 'Error', description: err.message || 'Registration failed', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-950 via-black to-black p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1 flex flex-col items-center">
          <CardTitle className="text-2xl">Create account</CardTitle>
          <CardDescription>Register a new account to manage your gym profile</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-2">
                <Label htmlFor="firstName">First name</Label>
                <Input id="firstName" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last name</Label>
                <Input id="lastName" value={lastName} onChange={(e) => setLastName(e.target.value)} required />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>

            <Button type="submit" className="w-full bg-red-600 hover:bg-red-700" disabled={loading}>
              {loading ? 'Creating account...' : 'Create account'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
