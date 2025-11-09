'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { MainNav } from '@/components/nav';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { supabase } from '@/lib/supabase';
import { Search, Plus, Eye, Download } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

type Member = {
  id: string;
  user_id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  status: 'Active' | 'Inactive' | 'Frozen';
  join_date: string;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  membership_plan: string | null;
};

export default function MembersPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [members, setMembers] = useState<Member[]>([]);
  const [filteredMembers, setFilteredMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    } else if (user && (user.role === 'Admin' || user.role === 'Trainer')) {
      fetchMembers();
    } else if (user && user.role === 'Member') {
      router.push('/profile');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    filterMembers();
  }, [searchTerm, statusFilter, members]);

  async function fetchMembers() {
    try {
      const { data, error } = await supabase
        .from('members')
        .select(`
          id,
          user_id,
          status,
          join_date,
          emergency_contact_name,
          emergency_contact_phone,
          users:user_id (
            email,
            first_name,
            last_name,
            phone
          ),
          member_memberships!inner (
            membership_plans (
              name
            )
          )
        `)
        .order('join_date', { ascending: false });

      if (error) throw error;

      const formattedMembers = data?.map((m: any) => ({
        id: m.id,
        user_id: m.user_id,
        email: m.users.email,
        first_name: m.users.first_name,
        last_name: m.users.last_name,
        phone: m.users.phone,
        status: m.status,
        join_date: m.join_date,
        emergency_contact_name: m.emergency_contact_name,
        emergency_contact_phone: m.emergency_contact_phone,
        membership_plan: m.member_memberships[0]?.membership_plans?.name || 'None',
      })) || [];

      setMembers(formattedMembers);
      setFilteredMembers(formattedMembers);
    } catch (error) {
      console.error('Error fetching members:', error);
      toast({
        title: 'Error',
        description: 'Failed to load members',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }

  function filterMembers() {
    let filtered = members;

    if (searchTerm) {
      filtered = filtered.filter(
        (m) =>
          m.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          m.last_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          m.email.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter((m) => m.status === statusFilter);
    }

    setFilteredMembers(filtered);
  }

  function exportToCSV() {
    const headers = ['Name', 'Email', 'Phone', 'Status', 'Join Date', 'Membership Plan'];
    const rows = filteredMembers.map((m) => [
      `${m.first_name} ${m.last_name}`,
      m.email,
      m.phone || '',
      m.status,
      new Date(m.join_date).toLocaleDateString(),
      m.membership_plan || '',
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map((row) => row.map((cell) => `"${cell}"`).join(',')),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `members-${new Date().toISOString().split('T')[0]}.csv`;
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
          <h1 className="text-3xl font-bold">Members</h1>
          <div className="flex gap-2">
            <Button onClick={exportToCSV} variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
            {user.role === 'Admin' && (
              <Button className="bg-red-600 hover:bg-red-700">
                <Plus className="h-4 w-4 mr-2" />
                Add Member
              </Button>
            )}
          </div>
        </div>

        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search members by name or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Inactive">Inactive</SelectItem>
                  <SelectItem value="Frozen">Frozen</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              {filteredMembers.length} {filteredMembers.length === 1 ? 'Member' : 'Members'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Membership</TableHead>
                    <TableHead>Join Date</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredMembers.map((member) => (
                    <TableRow key={member.id}>
                      <TableCell className="font-medium">
                        {member.first_name} {member.last_name}
                      </TableCell>
                      <TableCell>{member.email}</TableCell>
                      <TableCell>{member.phone || 'N/A'}</TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            member.status === 'Active'
                              ? 'default'
                              : member.status === 'Frozen'
                              ? 'secondary'
                              : 'outline'
                          }
                          className={
                            member.status === 'Active'
                              ? 'bg-green-600'
                              : member.status === 'Frozen'
                              ? 'bg-blue-600'
                              : ''
                          }
                        >
                          {member.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{member.membership_plan}</TableCell>
                      <TableCell>{new Date(member.join_date).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setSelectedMember(member)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Member Details</DialogTitle>
                            </DialogHeader>
                            {selectedMember && (
                              <div className="space-y-4">
                                <div>
                                  <Label className="text-muted-foreground">Name</Label>
                                  <p className="font-medium">
                                    {selectedMember.first_name} {selectedMember.last_name}
                                  </p>
                                </div>
                                <div>
                                  <Label className="text-muted-foreground">Email</Label>
                                  <p className="font-medium">{selectedMember.email}</p>
                                </div>
                                <div>
                                  <Label className="text-muted-foreground">Phone</Label>
                                  <p className="font-medium">{selectedMember.phone || 'N/A'}</p>
                                </div>
                                <div>
                                  <Label className="text-muted-foreground">Status</Label>
                                  <p className="font-medium">{selectedMember.status}</p>
                                </div>
                                <div>
                                  <Label className="text-muted-foreground">Membership Plan</Label>
                                  <p className="font-medium">{selectedMember.membership_plan}</p>
                                </div>
                                <div>
                                  <Label className="text-muted-foreground">Join Date</Label>
                                  <p className="font-medium">
                                    {new Date(selectedMember.join_date).toLocaleDateString()}
                                  </p>
                                </div>
                                <div>
                                  <Label className="text-muted-foreground">Emergency Contact</Label>
                                  <p className="font-medium">
                                    {selectedMember.emergency_contact_name || 'N/A'}
                                    {selectedMember.emergency_contact_phone &&
                                      ` (${selectedMember.emergency_contact_phone})`}
                                  </p>
                                </div>
                              </div>
                            )}
                          </DialogContent>
                        </Dialog>
                      </TableCell>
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