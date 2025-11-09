'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { MainNav } from '@/components/nav';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { supabase } from '@/lib/supabase';
import { DollarSign, Download } from 'lucide-react';

type Invoice = {
  id: string;
  memberName: string;
  planName: string | null;
  amount: number;
  dueDate: string;
  status: 'due' | 'paid' | 'overdue';
  paymentDate: string | null;
  paymentMethod: string | null;
};

export default function PaymentsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    } else if (user && user.role === 'Admin') {
      fetchInvoices();
    } else if (user && user.role !== 'Admin') {
      router.push('/dashboard');
    }
  }, [user, authLoading, router]);

  async function fetchInvoices() {
    try {
      const { data: invoicesData, error } = await supabase
        .from('invoices')
        .select(`
          id,
          amount,
          due_date,
          status,
          members:member_id (
            users:user_id (
              first_name,
              last_name
            )
          ),
          membership_plans:plan_id (
            name
          )
        `)
        .order('due_date', { ascending: false })
        .limit(100);

      if (error) throw error;

      const invoiceIds = invoicesData?.map((inv) => inv.id) || [];
      const { data: paymentsData } = await supabase
        .from('payments')
        .select('invoice_id, paid_at, method')
        .in('invoice_id', invoiceIds);

      const paymentMap = new Map();
      paymentsData?.forEach((payment) => {
        paymentMap.set(payment.invoice_id, {
          paidAt: payment.paid_at,
          method: payment.method,
        });
      });

      const formattedInvoices = invoicesData?.map((inv: any) => {
        const payment = paymentMap.get(inv.id);
        return {
          id: inv.id,
          memberName: inv.members?.users
            ? `${inv.members.users.first_name} ${inv.members.users.last_name}`
            : 'Unknown',
          planName: inv.membership_plans?.name || null,
          amount: Number(inv.amount),
          dueDate: inv.due_date,
          status: inv.status,
          paymentDate: payment?.paidAt || null,
          paymentMethod: payment?.method || null,
        };
      }) || [];

      setInvoices(formattedInvoices);
    } catch (error) {
      console.error('Error fetching invoices:', error);
    } finally {
      setLoading(false);
    }
  }

  function exportToCSV() {
    const headers = ['Member', 'Plan', 'Amount', 'Due Date', 'Status', 'Payment Date', 'Method'];
    const rows = invoices.map((inv) => [
      inv.memberName,
      inv.planName || 'N/A',
      inv.amount.toFixed(2),
      new Date(inv.dueDate).toLocaleDateString(),
      inv.status,
      inv.paymentDate ? new Date(inv.paymentDate).toLocaleDateString() : 'N/A',
      inv.paymentMethod || 'N/A',
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map((row) => row.map((cell) => `"${cell}"`).join(',')),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payments-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  }

  const totalRevenue = invoices
    .filter((inv) => inv.status === 'paid')
    .reduce((sum, inv) => sum + inv.amount, 0);

  const pendingRevenue = invoices
    .filter((inv) => inv.status === 'due')
    .reduce((sum, inv) => sum + inv.amount, 0);

  const overdueRevenue = invoices
    .filter((inv) => inv.status === 'overdue')
    .reduce((sum, inv) => sum + inv.amount, 0);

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
          <h1 className="text-3xl font-bold">Payments & Invoices</h1>
          <Button onClick={exportToCSV} variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        </div>

        <div className="grid gap-6 md:grid-cols-3 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total Revenue
              </CardTitle>
              <DollarSign className="h-5 w-5 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${totalRevenue.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground mt-1">From paid invoices</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Pending
              </CardTitle>
              <DollarSign className="h-5 w-5 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${pendingRevenue.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground mt-1">Awaiting payment</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Overdue
              </CardTitle>
              <DollarSign className="h-5 w-5 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${overdueRevenue.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground mt-1">Requires attention</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>{invoices.length} Invoices</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Member</TableHead>
                    <TableHead>Plan</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Payment Date</TableHead>
                    <TableHead>Method</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoices.map((invoice) => (
                    <TableRow key={invoice.id}>
                      <TableCell className="font-medium">{invoice.memberName}</TableCell>
                      <TableCell>{invoice.planName || 'N/A'}</TableCell>
                      <TableCell className="font-medium">${invoice.amount.toFixed(2)}</TableCell>
                      <TableCell>{new Date(invoice.dueDate).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <Badge
                          variant={invoice.status === 'paid' ? 'default' : 'secondary'}
                          className={
                            invoice.status === 'paid'
                              ? 'bg-green-600'
                              : invoice.status === 'overdue'
                              ? 'bg-red-600'
                              : 'bg-orange-600'
                          }
                        >
                          {invoice.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {invoice.paymentDate
                          ? new Date(invoice.paymentDate).toLocaleDateString()
                          : 'N/A'}
                      </TableCell>
                      <TableCell>{invoice.paymentMethod || 'N/A'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}