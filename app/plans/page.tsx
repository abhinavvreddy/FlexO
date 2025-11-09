'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { MainNav } from '@/components/nav';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/lib/supabase';
import { CreditCard, Check } from 'lucide-react';

type Plan = {
  id: string;
  name: string;
  durationDays: number;
  price: number;
  benefits: string | null;
  isActive: boolean;
  activeMembers: number;
};

export default function PlansPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    } else if (user && user.role === 'Admin') {
      fetchPlans();
    } else if (user && user.role !== 'Admin') {
      router.push('/dashboard');
    }
  }, [user, authLoading, router]);

  async function fetchPlans() {
    try {
      const { data: plansData, error } = await supabase
        .from('membership_plans')
        .select('*')
        .order('price', { ascending: true });

      if (error) throw error;

      const planIds = plansData?.map((p) => p.id) || [];
      const { data: membershipCounts } = await supabase
        .from('member_memberships')
        .select('plan_id')
        .eq('is_active', true)
        .in('plan_id', planIds);

      const countMap = new Map<string, number>();
      membershipCounts?.forEach((mm) => {
        countMap.set(mm.plan_id, (countMap.get(mm.plan_id) || 0) + 1);
      });

      const formattedPlans = plansData?.map((p) => ({
        id: p.id,
        name: p.name,
        durationDays: p.duration_days,
        price: Number(p.price),
        benefits: p.benefits,
        isActive: p.is_active,
        activeMembers: countMap.get(p.id) || 0,
      })) || [];

      setPlans(formattedPlans);
    } catch (error) {
      console.error('Error fetching plans:', error);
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
            <h1 className="text-3xl font-bold">Membership Plans</h1>
            <p className="text-muted-foreground mt-1">
              Manage membership plans and pricing
            </p>
          </div>
        </div>

        {plans.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-center py-12">
              <CreditCard className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No membership plans found</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {plans.map((plan) => (
              <Card
                key={plan.id}
                className={`hover:shadow-lg transition-shadow ${
                  !plan.isActive ? 'opacity-60' : ''
                }`}
              >
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-2xl">{plan.name}</CardTitle>
                    {!plan.isActive && <Badge variant="secondary">Inactive</Badge>}
                  </div>
                  <CardDescription>
                    {plan.durationDays} days
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-4xl font-bold text-red-600">
                    ${plan.price.toFixed(2)}
                  </div>

                  {plan.benefits && (
                    <div className="space-y-2">
                      {plan.benefits.split(',').map((benefit, idx) => (
                        <div key={idx} className="flex items-start gap-2">
                          <Check className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                          <span className="text-sm">{benefit.trim()}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="pt-4 border-t">
                    <p className="text-sm text-muted-foreground">
                      <span className="font-medium text-foreground">
                        {plan.activeMembers}
                      </span>{' '}
                      active {plan.activeMembers === 1 ? 'member' : 'members'}
                    </p>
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