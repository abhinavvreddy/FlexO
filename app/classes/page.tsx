'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { MainNav } from '@/components/nav';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/lib/supabase';
import { Calendar, Clock, Users, User as UserIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

type Class = {
  id: string;
  title: string;
  description: string | null;
  capacity: number;
  start_time: string;
  end_time: string;
  trainer_name: string | null;
  booked_count: number;
  user_booked: boolean;
};

export default function ClassesPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [classes, setClasses] = useState<Class[]>([]);
  const [loading, setLoading] = useState(true);
  const [memberId, setMemberId] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    } else if (user) {
      fetchClasses();
      if (user.role === 'Member') {
        fetchMemberId();
      }
    }
  }, [user, authLoading, router]);

  async function fetchMemberId() {
    if (!user) return;
    const { data } = await supabase
      .from('members')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (data) {
      setMemberId(data.id);
    }
  }

  async function fetchClasses() {
    try {
      const { data: classesData, error } = await supabase
        .from('classes')
        .select(`
          id,
          title,
          description,
          capacity,
          start_time,
          end_time,
          trainers:trainer_id (
            users:user_id (
              first_name,
              last_name
            )
          )
        `)
        .gte('start_time', new Date().toISOString())
        .order('start_time', { ascending: true });

      if (error) throw error;

      const classIds = classesData?.map((c) => c.id) || [];
      const { data: bookingsData } = await supabase
        .from('class_bookings')
        .select('class_id, member_id, status')
        .in('class_id', classIds);

      let userBookings: string[] = [];
      if (user?.role === 'Member' && memberId) {
        const { data: myBookings } = await supabase
          .from('class_bookings')
          .select('class_id')
          .eq('member_id', memberId)
          .eq('status', 'booked');

        userBookings = myBookings?.map((b) => b.class_id) || [];
      }

      const formattedClasses = classesData?.map((c: any) => {
        const bookings = bookingsData?.filter(
          (b) => b.class_id === c.id && b.status === 'booked'
        ) || [];

        return {
          id: c.id,
          title: c.title,
          description: c.description,
          capacity: c.capacity,
          start_time: c.start_time,
          end_time: c.end_time,
          trainer_name: c.trainers?.users
            ? `${c.trainers.users.first_name} ${c.trainers.users.last_name}`
            : 'TBA',
          booked_count: bookings.length,
          user_booked: userBookings.includes(c.id),
        };
      }) || [];

      setClasses(formattedClasses);
    } catch (error) {
      console.error('Error fetching classes:', error);
      toast({
        title: 'Error',
        description: 'Failed to load classes',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }

  async function handleBooking(classId: string) {
    if (!memberId) {
      toast({
        title: 'Error',
        description: 'Member ID not found',
        variant: 'destructive',
      });
      return;
    }

    try {
      const { error } = await supabase
        .from('class_bookings')
        .insert({
          class_id: classId,
          member_id: memberId,
          status: 'booked',
        });

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Class booked successfully',
      });
      fetchClasses();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to book class',
        variant: 'destructive',
      });
    }
  }

  async function handleCancelBooking(classId: string) {
    if (!memberId) return;

    try {
      const { error } = await supabase
        .from('class_bookings')
        .update({ status: 'cancelled' })
        .eq('class_id', classId)
        .eq('member_id', memberId);

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Booking cancelled successfully',
      });
      fetchClasses();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to cancel booking',
        variant: 'destructive',
      });
    }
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
          <div>
            <h1 className="text-3xl font-bold">Fitness Classes</h1>
            <p className="text-muted-foreground mt-1">
              Browse and book upcoming fitness classes
            </p>
          </div>
          {user.role === 'Admin' && (
            <Button className="bg-red-600 hover:bg-red-700">
              Create Class
            </Button>
          )}
        </div>

        {classes.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-center py-12">
              <Calendar className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No upcoming classes scheduled</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {classes.map((classItem) => {
              const startTime = new Date(classItem.start_time);
              const endTime = new Date(classItem.end_time);
              const isFull = classItem.booked_count >= classItem.capacity;

              return (
                <Card key={classItem.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <CardTitle className="text-xl">{classItem.title}</CardTitle>
                      {classItem.user_booked && (
                        <Badge className="bg-green-600">Booked</Badge>
                      )}
                      {isFull && !classItem.user_booked && (
                        <Badge variant="secondary">Full</Badge>
                      )}
                    </div>
                    <CardDescription className="line-clamp-2">
                      {classItem.description || 'Join us for this exciting class!'}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Calendar className="h-4 w-4" />
                        <span>{startTime.toLocaleDateString('en-US', {
                          weekday: 'long',
                          month: 'short',
                          day: 'numeric',
                        })}</span>
                      </div>
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Clock className="h-4 w-4" />
                        <span>
                          {startTime.toLocaleTimeString('en-US', {
                            hour: 'numeric',
                            minute: '2-digit',
                          })}
                          {' - '}
                          {endTime.toLocaleTimeString('en-US', {
                            hour: 'numeric',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <UserIcon className="h-4 w-4" />
                        <span>{classItem.trainer_name}</span>
                      </div>
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Users className="h-4 w-4" />
                        <span>
                          {classItem.booked_count} / {classItem.capacity} spots filled
                        </span>
                      </div>
                    </div>

                    {user.role === 'Member' && (
                      <div className="pt-2">
                        {classItem.user_booked ? (
                          <Button
                            variant="outline"
                            className="w-full"
                            onClick={() => handleCancelBooking(classItem.id)}
                          >
                            Cancel Booking
                          </Button>
                        ) : (
                          <Button
                            className="w-full bg-red-600 hover:bg-red-700"
                            disabled={isFull}
                            onClick={() => handleBooking(classItem.id)}
                          >
                            {isFull ? 'Class Full' : 'Book Now'}
                          </Button>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}