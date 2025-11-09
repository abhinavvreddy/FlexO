'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { MainNav } from '@/components/nav';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { supabase } from '@/lib/supabase';
import { UserCheck, Award, Users } from 'lucide-react';

type Trainer = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  bio: string | null;
  certifications: string | null;
  assignedMembers: number;
};

export default function TrainersPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    } else if (user && user.role === 'Admin') {
      fetchTrainers();
    } else if (user && user.role !== 'Admin') {
      router.push('/dashboard');
    }
  }, [user, authLoading, router]);

  async function fetchTrainers() {
    try {
      const { data: trainersData, error } = await supabase
        .from('trainers')
        .select(`
          id,
          bio,
          certifications,
          users:user_id (
            email,
            first_name,
            last_name,
            phone
          )
        `);

      if (error) throw error;

      const trainerIds = trainersData?.map((t) => t.id) || [];
      const { data: memberCounts } = await supabase
        .from('trainer_members')
        .select('trainer_id');

      const countMap = new Map<string, number>();
      memberCounts?.forEach((tm) => {
        countMap.set(tm.trainer_id, (countMap.get(tm.trainer_id) || 0) + 1);
      });

      const formattedTrainers = trainersData?.map((t: any) => ({
        id: t.id,
        firstName: t.users.first_name,
        lastName: t.users.last_name,
        email: t.users.email,
        phone: t.users.phone,
        bio: t.bio,
        certifications: t.certifications,
        assignedMembers: countMap.get(t.id) || 0,
      })) || [];

      setTrainers(formattedTrainers);
    } catch (error) {
      console.error('Error fetching trainers:', error);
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

  if (!user) return null;

  return (
    <div className="min-h-screen bg-background">
      <MainNav />
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold">Trainers</h1>
            <p className="text-muted-foreground mt-1">
              Our certified fitness professionals
            </p>
          </div>
        </div>

        {trainers.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-center py-12">
              <UserCheck className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No trainers found</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {trainers.map((trainer) => (
              <Card key={trainer.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-start gap-4">
                    <Avatar className="h-16 w-16">
                      <AvatarFallback className="bg-red-600 text-white text-xl">
                        {trainer.firstName[0]}{trainer.lastName[0]}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <CardTitle className="text-xl">
                        {trainer.firstName} {trainer.lastName}
                      </CardTitle>
                      <CardDescription>{trainer.email}</CardDescription>
                      {trainer.phone && (
                        <p className="text-sm text-muted-foreground mt-1">
                          {trainer.phone}
                        </p>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {trainer.bio && (
                    <div>
                      <p className="text-sm text-muted-foreground line-clamp-3">
                        {trainer.bio}
                      </p>
                    </div>
                  )}

                  {trainer.certifications && (
                    <div className="flex items-start gap-2">
                      <Award className="h-4 w-4 text-red-600 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-sm font-medium">Certifications</p>
                        <p className="text-xs text-muted-foreground">
                          {trainer.certifications}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-2 pt-2 border-t">
                    <Users className="h-4 w-4 text-red-600" />
                    <span className="text-sm font-medium">
                      {trainer.assignedMembers} assigned{' '}
                      {trainer.assignedMembers === 1 ? 'member' : 'members'}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}