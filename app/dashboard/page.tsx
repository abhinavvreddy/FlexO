"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';
import { MainNav } from '@/components/nav';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Users, UserCheck, DollarSign, AlertCircle, ClipboardCheck, Dumbbell, TrendingUp } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Bar,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from 'recharts';

type TrainerBreakdown = {
  trainerId: string;
  name: string;
  email: string;
  assignedCount: number;
  sessionsThisMonth: number;
};

type DashboardStats = {
  totalMembers: number;
  activeMembers: number;
  inactiveMembers: number;
  totalTrainers: number;
  monthlyRevenue: number;
  yearlyRevenue: number;
  overdueInvoices: number;
  todayCheckIns: number;
  equipmentMaintenance: number;
  attendanceData: { date: string; count: number }[];
  membershipDistribution: { name: string; value: number }[];
  revenueData: { month: string; revenue: number }[];
  trainerAssignments: number;
  trainerSessionsThisMonth: number;
  trainersBreakdown: TrainerBreakdown[];
};

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
      return;
    }

    // Allow any authenticated user (Admin / Trainer / Member) to view the dashboard.
    // Previously Members were redirected to /profile; that prevented "Go to Dashboard"
    // from showing the dashboard for Member accounts. We now fetch stats for any
    // authenticated user. If you want to limit some widgets for Members, we can
    // gate specific UI pieces instead of redirecting the entire page.
    if (user) {
      fetchDashboardStats();
    }
  }, [user, authLoading, router]);

  async function fetchDashboardStats() {
    try {
      const [
        membersData,
        trainersData,
        invoicesData,
        attendanceToday,
        equipmentData,
        attendanceWeek,
        membershipPlans,
        recentInvoices,
        trainerMembers,
        trainerSessionsMonth,
      ] = await Promise.all([
        supabase.from('members').select('status'),
        // include linked user info for trainers
        supabase.from('trainers').select('id, user_id, users:user_id (first_name, last_name, email)'),
        supabase.from('invoices').select('status, amount, due_date'),
        supabase
          .from('attendance')
          .select('id')
          .gte('checkin_time', new Date().toISOString().split('T')[0]),
        supabase
          .from('equipment')
          .select('next_maintenance_date')
          .lte('next_maintenance_date', new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]),
        supabase
          .from('attendance')
          .select('checkin_time')
          .gte('checkin_time', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()),
        supabase
          .from('member_memberships')
          .select('plan_id, membership_plans(name)')
          .eq('is_active', true),
        supabase
          .from('invoices')
          .select('amount, created_at')
          .gte('created_at', new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString()),
        // trainer member assignments
        supabase.from('trainer_members').select('trainer_id, member_id'),
        // trainer sessions this month (attendance with trainer_id)
        supabase
          .from('attendance')
          .select('id, trainer_id')
          .gte('checkin_time', new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()),
      ]);

      const activeMembers = membersData.data?.filter((m) => m.status === 'Active').length || 0;
      const inactiveMembers = membersData.data?.filter((m) => m.status !== 'Active').length || 0;
      const totalMembers = membersData.data?.length || 0;

      const overdueInvoices =
        invoicesData.data?.filter(
          (inv) =>
            inv.status === 'overdue' ||
            (inv.status === 'due' && new Date(inv.due_date) < new Date())
        ).length || 0;

      const currentMonth = new Date().getMonth();
      const currentYear = new Date().getFullYear();
      const monthlyRevenue =
        invoicesData.data
          ?.filter((inv) => {
            const invDate = new Date(inv.due_date);
            return (
              inv.status === 'paid' &&
              invDate.getMonth() === currentMonth &&
              invDate.getFullYear() === currentYear
            );
          })
          .reduce((sum, inv) => sum + Number(inv.amount), 0) || 0;

      const yearlyRevenue =
        invoicesData.data
          ?.filter((inv) => {
            const invDate = new Date(inv.due_date);
            return inv.status === 'paid' && invDate.getFullYear() === currentYear;
          })
          .reduce((sum, inv) => sum + Number(inv.amount), 0) || 0;

      const attendanceDataMap = new Map<string, number>();
      attendanceWeek.data?.forEach((att) => {
        const date = new Date(att.checkin_time).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        });
        attendanceDataMap.set(date, (attendanceDataMap.get(date) || 0) + 1);
      });

      const attendanceData = Array.from(attendanceDataMap.entries())
        .map(([date, count]) => ({ date, count }))
        .slice(-7);

      const planDistribution = new Map<string, number>();
      membershipPlans.data?.forEach((mm: any) => {
        const planName = mm.membership_plans?.name || 'Unknown';
        planDistribution.set(planName, (planDistribution.get(planName) || 0) + 1);
      });

      const membershipDistribution = Array.from(planDistribution.entries()).map(
        ([name, value]) => ({ name, value })
      );

      const revenueByMonth = new Map<string, number>();
      recentInvoices.data?.forEach((inv) => {
        const month = new Date(inv.created_at).toLocaleDateString('en-US', {
          month: 'short',
        });
        revenueByMonth.set(month, (revenueByMonth.get(month) || 0) + Number(inv.amount));
      });

      const revenueData = Array.from(revenueByMonth.entries())
        .map(([month, revenue]) => ({ month, revenue }))
        .slice(-6);

      // trainer assignment stats
      const totalAssignments = trainerMembers.data?.length || 0;
      const sessionsThisMonth = trainerSessionsMonth.data?.length || 0;

      // build per-trainer maps
      const assignmentMap = new Map<string, number>();
      (trainerMembers.data || []).forEach((tm: any) => {
        const tId = tm.trainer_id as string;
        assignmentMap.set(tId, (assignmentMap.get(tId) || 0) + 1);
      });

      const sessionMap = new Map<string, number>();
      (trainerSessionsMonth.data || []).forEach((s: any) => {
        const tId = s.trainer_id as string;
        if (tId) sessionMap.set(tId, (sessionMap.get(tId) || 0) + 1);
      });

      const trainersBreakdown = (trainersData.data || []).map((tr: any) => ({
        trainerId: tr.id,
        name: tr.users?.first_name ? `${tr.users.first_name} ${tr.users.last_name}` : tr.user_id,
        email: tr.users?.email || '',
        assignedCount: assignmentMap.get(tr.id) || 0,
        sessionsThisMonth: sessionMap.get(tr.id) || 0,
      }));

      setStats({
        totalMembers,
        activeMembers,
        inactiveMembers,
        totalTrainers: trainersData.data?.length || 0,
        monthlyRevenue,
        yearlyRevenue,
        overdueInvoices,
        todayCheckIns: attendanceToday.data?.length || 0,
        equipmentMaintenance: equipmentData.data?.length || 0,
        attendanceData,
        membershipDistribution,
        revenueData,
        trainerAssignments: totalAssignments,
        trainerSessionsThisMonth: sessionsThisMonth,
        trainersBreakdown,
      });
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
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

  if (!user || !stats) return null;

  const COLORS = ['#dc2626', '#f87171', '#fca5a5', '#fecaca'];

  return (
    <div className="min-h-screen bg-background">
      <MainNav />
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-8">Dashboard</h1>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-8">
          <StatCard
            title="Total Members"
            value={stats.totalMembers}
            subtitle={`${stats.activeMembers} active`}
            icon={Users}
            trend="+12%"
          />
          <StatCard
            title="Active Trainers"
            value={stats.totalTrainers}
            subtitle="Certified professionals"
            icon={UserCheck}
            trend="+2"
          />
          <StatCard
            title="Monthly Revenue"
            value={`$${stats.monthlyRevenue.toFixed(2)}`}
            subtitle={`YTD: $${stats.yearlyRevenue.toFixed(2)}`}
            icon={DollarSign}
            trend="+8%"
          />
          <StatCard
            title="Overdue Invoices"
            value={stats.overdueInvoices}
            subtitle="Requires attention"
            icon={AlertCircle}
            variant="danger"
          />
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mb-8">
          <StatCard
            title="Today's Check-ins"
            value={stats.todayCheckIns}
            subtitle="Members present"
            icon={ClipboardCheck}
          />
          <StatCard
            title="Equipment Maintenance"
            value={stats.equipmentMaintenance}
            subtitle="Due within 30 days"
            icon={Dumbbell}
            variant={stats.equipmentMaintenance > 0 ? 'warning' : 'default'}
          />
          <StatCard
            title="Member Retention"
            value={`${((stats.activeMembers / stats.totalMembers) * 100).toFixed(0)}%`}
            subtitle="Active vs Total"
            icon={TrendingUp}
          />
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mb-8">
          <StatCard
            title="Members Assigned"
            value={stats.trainerAssignments || 0}
            subtitle="Total trainer assignments"
            icon={Users}
          />
          <StatCard
            title="Trainer Sessions (Month)"
            value={stats.trainerSessionsThisMonth || 0}
            subtitle="Trainer-led sessions this month"
            icon={ClipboardCheck}
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-2 mb-8">
          <Card>
            <CardHeader>
              <CardTitle>Weekly Attendance</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={stats.attendanceData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#dc2626" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Membership Distribution</CardTitle>
            </CardHeader>
            <CardContent className="flex justify-center">
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={stats.membershipDistribution}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {stats.membershipDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Revenue Trend (Last 6 Months)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={stats.revenueData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="revenue" stroke="#dc2626" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  variant = 'default',
}: {
  title: string;
  value: string | number;
  subtitle: string;
  icon: any;
  trend?: string;
  variant?: 'default' | 'danger' | 'warning';
}) {
  const variantClasses = {
    default: 'text-red-600',
    danger: 'text-red-600',
    warning: 'text-orange-600',
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className={`h-5 w-5 ${variantClasses[variant]}`} />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <div className="flex items-center justify-between mt-1">
          <p className="text-xs text-muted-foreground">{subtitle}</p>
          {trend && (
            <span className="text-xs text-green-600 font-medium">{trend}</span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}