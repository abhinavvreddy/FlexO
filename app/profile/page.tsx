'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { MainNav } from '@/components/nav';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/lib/supabase';
import { User, Mail, Phone, Calendar, CreditCard, Activity } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

type Profile = {
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  role: string;
  memberData?: {
    status: string;
    joinDate: string;
    emergencyContactName: string | null;
    emergencyContactPhone: string | null;
    membership: {
      planName: string;
      startDate: string;
      endDate: string;
    } | null;
  };
  trainerData?: {
    bio: string | null;
    certifications: string | null;
  };
  recentAttendance?: Array<{
    date: string;
    time: string;
  }>;
  invoices?: Array<{
    id: string;
    amount: number;
    dueDate: string;
    status: string;
  }>;
};

export default function ProfilePage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    } else if (user) {
      fetchProfile();
    }
  }, [user, authLoading, router]);

  async function fetchProfile() {
    if (!user) return;

    try {
      const profileData: Profile = {
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: null,
        role: user.role,
      };

      const { data: userData } = await supabase
        .from('users')
        .select('phone')
        .eq('id', user.id)
        .maybeSingle();

      if (userData) {
        profileData.phone = userData.phone;
      }

      if (user.role === 'Member') {
        const { data: memberData } = await supabase
          .from('members')
          .select(`
            status,
            join_date,
            emergency_contact_name,
            emergency_contact_phone,
            id
          `)
          .eq('user_id', user.id)
          .maybeSingle();

        if (memberData) {
          const { data: membershipData } = await supabase
            .from('member_memberships')
            .select(`
              start_date,
              end_date,
              membership_plans (name)
            `)
            .eq('member_id', memberData.id)
            .eq('is_active', true)
            .maybeSingle();

          profileData.memberData = {
            status: memberData.status,
            joinDate: memberData.join_date,
            emergencyContactName: memberData.emergency_contact_name,
            emergencyContactPhone: memberData.emergency_contact_phone,
            membership: membershipData
              ? {
                  planName: (membershipData as any).membership_plans.name,
                  startDate: membershipData.start_date,
                  endDate: membershipData.end_date,
                }
              : null,
          };

          const { data: attendanceData } = await supabase
            .from('attendance')
            .select('checkin_time')
            .eq('member_id', memberData.id)
            .order('checkin_time', { ascending: false })
            .limit(10);

          profileData.recentAttendance = attendanceData?.map((a) => ({
            date: new Date(a.checkin_time).toLocaleDateString(),
            time: new Date(a.checkin_time).toLocaleTimeString('en-US', {
              hour: 'numeric',
              minute: '2-digit',
            }),
          })) || [];

          const { data: invoicesData } = await supabase
            .from('invoices')
            .select('id, amount, due_date, status')
            .eq('member_id', memberData.id)
            .order('due_date', { ascending: false })
            .limit(5);

          profileData.invoices = invoicesData?.map((inv) => ({
            id: inv.id,
            amount: Number(inv.amount),
            dueDate: inv.due_date,
            status: inv.status,
          })) || [];
        }
      } else if (user.role === 'Trainer') {
        const { data: trainerData } = await supabase
          .from('trainers')
          .select('bio, certifications')
          .eq('user_id', user.id)
          .maybeSingle();

        if (trainerData) {
          profileData.trainerData = {
            bio: trainerData.bio,
            certifications: trainerData.certifications,
          };
        }
      }

      setProfile(profileData);
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setLoading(false);
    }
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
      </div>
    );
  }

  if (!user || !profile) return null;

  return (
    <div className="min-h-screen bg-background">
      <MainNav />
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-8">My Profile</h1>

        <div className="grid gap-6 md:grid-cols-2 mb-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Personal Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">Name</p>
                <p className="font-medium">
                  {profile.firstName} {profile.lastName}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Email</p>
                <p className="font-medium flex items-center gap-2">
                  <Mail className="h-4 w-4" />
                  {profile.email}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Phone</p>
                <p className="font-medium flex items-center gap-2">
                  <Phone className="h-4 w-4" />
                  {profile.phone || 'Not provided'}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Role</p>
                <Badge className="bg-red-600">{profile.role}</Badge>
              </div>
            </CardContent>
          </Card>

          {profile.memberData && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5" />
                  Membership Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-muted-foreground">Status</p>
                  <Badge
                    className={
                      profile.memberData.status === 'Active'
                        ? 'bg-green-600'
                        : ''
                    }
                  >
                    {profile.memberData.status}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Join Date</p>
                  <p className="font-medium flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    {new Date(profile.memberData.joinDate).toLocaleDateString()}
                  </p>
                </div>
                {profile.memberData.membership && (
                  <>
                    <div>
                      <p className="text-sm text-muted-foreground">Current Plan</p>
                      <p className="font-medium">{profile.memberData.membership.planName}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Valid Until</p>
                      <p className="font-medium">
                        {new Date(profile.memberData.membership.endDate).toLocaleDateString()}
                      </p>
                    </div>
                  </>
                )}
                {profile.memberData.emergencyContactName && (
                  <div>
                    <p className="text-sm text-muted-foreground">Emergency Contact</p>
                    <p className="font-medium">
                      {profile.memberData.emergencyContactName}
                      {profile.memberData.emergencyContactPhone &&
                        ` (${profile.memberData.emergencyContactPhone})`}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {profile.trainerData && (
            <Card>
              <CardHeader>
                <CardTitle>Trainer Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-muted-foreground">Bio</p>
                  <p className="font-medium">
                    {profile.trainerData.bio || 'No bio provided'}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Certifications</p>
                  <p className="font-medium">
                    {profile.trainerData.certifications || 'No certifications listed'}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {profile.recentAttendance && profile.recentAttendance.length > 0 && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                Recent Attendance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Time</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {profile.recentAttendance.map((att, idx) => (
                    <TableRow key={idx}>
                      <TableCell>{att.date}</TableCell>
                      <TableCell>{att.time}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        {profile.invoices && profile.invoices.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                Recent Invoices
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Amount</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {profile.invoices.map((inv) => (
                    <TableRow key={inv.id}>
                      <TableCell className="font-medium">${inv.amount.toFixed(2)}</TableCell>
                      <TableCell>{new Date(inv.dueDate).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <Badge
                          variant={inv.status === 'paid' ? 'default' : 'secondary'}
                          className={
                            inv.status === 'paid'
                              ? 'bg-green-600'
                              : inv.status === 'overdue'
                              ? 'bg-red-600'
                              : ''
                          }
                        >
                          {inv.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}