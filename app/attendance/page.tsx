'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { MainNav } from '@/components/nav';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { supabase } from '@/lib/supabase';
import { ClipboardCheck, Search, Download } from 'lucide-react';

type AttendanceRecord = {
  id: string;
  memberName: string;
  trainerName: string | null;
  checkinTime: string;
  checkoutTime: string | null;
};

export default function AttendancePage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [filteredAttendance, setFilteredAttendance] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    } else if (user && (user.role === 'Admin' || user.role === 'Trainer')) {
      fetchAttendance();
    } else if (user && user.role === 'Member') {
      router.push('/profile');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    filterAttendance();
  }, [searchTerm, attendance]);

  async function fetchAttendance() {
    try {
      const { data, error } = await supabase
        .from('attendance')
        .select(`
          id,
          checkin_time,
          checkout_time,
          members:member_id (
            users:user_id (
              first_name,
              last_name
            )
          ),
          trainers:trainer_id (
            users:user_id (
              first_name,
              last_name
            )
          )
        `)
        .gte('checkin_time', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
        .order('checkin_time', { ascending: false })
        .limit(100);

      if (error) throw error;

      const formattedAttendance = data?.map((a: any) => ({
        id: a.id,
        memberName: a.members?.users
          ? `${a.members.users.first_name} ${a.members.users.last_name}`
          : 'Unknown',
        trainerName: a.trainers?.users
          ? `${a.trainers.users.first_name} ${a.trainers.users.last_name}`
          : null,
        checkinTime: a.checkin_time,
        checkoutTime: a.checkout_time,
      })) || [];

      setAttendance(formattedAttendance);
      setFilteredAttendance(formattedAttendance);
    } catch (error) {
      console.error('Error fetching attendance:', error);
    } finally {
      setLoading(false);
    }
  }

  function filterAttendance() {
    if (!searchTerm) {
      setFilteredAttendance(attendance);
      return;
    }

    const filtered = attendance.filter((a) =>
      a.memberName.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredAttendance(filtered);
  }

  function exportToCSV() {
    const headers = ['Member', 'Trainer', 'Check-in', 'Check-out', 'Duration'];
    const rows = filteredAttendance.map((a) => {
      const checkin = new Date(a.checkinTime);
      const checkout = a.checkoutTime ? new Date(a.checkoutTime) : null;
      const duration = checkout
        ? `${Math.round((checkout.getTime() - checkin.getTime()) / 60000)} min`
        : 'N/A';

      return [
        a.memberName,
        a.trainerName || 'N/A',
        checkin.toLocaleString(),
        checkout ? checkout.toLocaleString() : 'N/A',
        duration,
      ];
    });

    const csvContent = [
      headers.join(','),
      ...rows.map((row) => row.map((cell) => `"${cell}"`).join(',')),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-background">
      <MainNav />
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">Attendance</h1>
          <Button onClick={exportToCSV} variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        </div>

        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by member name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              {filteredAttendance.length} {filteredAttendance.length === 1 ? 'Record' : 'Records'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Member</TableHead>
                    <TableHead>Trainer</TableHead>
                    <TableHead>Check-in</TableHead>
                    <TableHead>Check-out</TableHead>
                    <TableHead>Duration</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAttendance.map((record) => {
                    const checkin = new Date(record.checkinTime);
                    const checkout = record.checkoutTime
                      ? new Date(record.checkoutTime)
                      : null;
                    const duration = checkout
                      ? Math.round((checkout.getTime() - checkin.getTime()) / 60000)
                      : null;

                    return (
                      <TableRow key={record.id}>
                        <TableCell className="font-medium">{record.memberName}</TableCell>
                        <TableCell>{record.trainerName || 'N/A'}</TableCell>
                        <TableCell>
                          <div>
                            <div>{checkin.toLocaleDateString()}</div>
                            <div className="text-xs text-muted-foreground">
                              {checkin.toLocaleTimeString('en-US', {
                                hour: 'numeric',
                                minute: '2-digit',
                              })}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          {checkout ? (
                            <div>
                              <div>{checkout.toLocaleDateString()}</div>
                              <div className="text-xs text-muted-foreground">
                                {checkout.toLocaleTimeString('en-US', {
                                  hour: 'numeric',
                                  minute: '2-digit',
                                })}
                              </div>
                            </div>
                          ) : (
                            'In Progress'
                          )}
                        </TableCell>
                        <TableCell>
                          {duration ? `${duration} min` : 'N/A'}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}