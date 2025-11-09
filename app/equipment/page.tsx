'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { MainNav } from '@/components/nav';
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
import { Dumbbell, AlertTriangle } from 'lucide-react';

type Equipment = {
  id: string;
  name: string;
  purchaseDate: string | null;
  condition: string;
  nextMaintenanceDate: string | null;
  maintenanceCount: number;
};

export default function EquipmentPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    } else if (user && (user.role === 'Admin' || user.role === 'Trainer')) {
      fetchEquipment();
    } else if (user && user.role === 'Member') {
      router.push('/dashboard');
    }
  }, [user, authLoading, router]);

  async function fetchEquipment() {
    try {
      const { data: equipmentData, error } = await supabase
        .from('equipment')
        .select('*')
        .order('name', { ascending: true });

      if (error) throw error;

      const equipmentIds = equipmentData?.map((e) => e.id) || [];
      const { data: maintenanceData } = await supabase
        .from('maintenance_logs')
        .select('equipment_id')
        .in('equipment_id', equipmentIds);

      const maintenanceCountMap = new Map<string, number>();
      maintenanceData?.forEach((log) => {
        maintenanceCountMap.set(
          log.equipment_id,
          (maintenanceCountMap.get(log.equipment_id) || 0) + 1
        );
      });

      const formattedEquipment = equipmentData?.map((e) => ({
        id: e.id,
        name: e.name,
        purchaseDate: e.purchase_date,
        condition: e.condition,
        nextMaintenanceDate: e.next_maintenance_date,
        maintenanceCount: maintenanceCountMap.get(e.id) || 0,
      })) || [];

      setEquipment(formattedEquipment);
    } catch (error) {
      console.error('Error fetching equipment:', error);
    } finally {
      setLoading(false);
    }
  }

  const needsMaintenance = equipment.filter((e) => {
    if (!e.nextMaintenanceDate) return false;
    const maintenanceDate = new Date(e.nextMaintenanceDate);
    const today = new Date();
    const daysUntil = Math.ceil(
      (maintenanceDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
    );
    return daysUntil <= 7;
  });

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
        <h1 className="text-3xl font-bold mb-8">Equipment Management</h1>

        {needsMaintenance.length > 0 && (
          <Card className="mb-6 border-orange-600">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-orange-600">
                <AlertTriangle className="h-5 w-5" />
                Maintenance Required
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm mb-4">
                {needsMaintenance.length} equipment{' '}
                {needsMaintenance.length === 1 ? 'item needs' : 'items need'} maintenance
                within the next 7 days:
              </p>
              <ul className="space-y-2">
                {needsMaintenance.map((item) => (
                  <li key={item.id} className="text-sm">
                    <span className="font-medium">{item.name}</span> - Due{' '}
                    {new Date(item.nextMaintenanceDate!).toLocaleDateString()}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>{equipment.length} Equipment Items</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Equipment</TableHead>
                    <TableHead>Purchase Date</TableHead>
                    <TableHead>Condition</TableHead>
                    <TableHead>Next Maintenance</TableHead>
                    <TableHead>Maintenance History</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {equipment.map((item) => {
                    const maintenanceDate = item.nextMaintenanceDate
                      ? new Date(item.nextMaintenanceDate)
                      : null;
                    const today = new Date();
                    const isOverdue =
                      maintenanceDate && maintenanceDate < today;
                    const isDueSoon =
                      maintenanceDate &&
                      !isOverdue &&
                      Math.ceil(
                        (maintenanceDate.getTime() - today.getTime()) /
                          (1000 * 60 * 60 * 24)
                      ) <= 7;

                    return (
                      <TableRow key={item.id}>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2">
                            <Dumbbell className="h-4 w-4 text-muted-foreground" />
                            {item.name}
                          </div>
                        </TableCell>
                        <TableCell>
                          {item.purchaseDate
                            ? new Date(item.purchaseDate).toLocaleDateString()
                            : 'N/A'}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={
                              item.condition === 'Excellent'
                                ? 'border-green-600 text-green-600'
                                : item.condition === 'Good'
                                ? 'border-blue-600 text-blue-600'
                                : item.condition === 'Fair'
                                ? 'border-orange-600 text-orange-600'
                                : 'border-red-600 text-red-600'
                            }
                          >
                            {item.condition}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {maintenanceDate ? (
                            <div>
                              <div>{maintenanceDate.toLocaleDateString()}</div>
                              {isOverdue && (
                                <Badge variant="destructive" className="mt-1">
                                  Overdue
                                </Badge>
                              )}
                              {isDueSoon && !isOverdue && (
                                <Badge className="mt-1 bg-orange-600">
                                  Due Soon
                                </Badge>
                              )}
                            </div>
                          ) : (
                            'Not scheduled'
                          )}
                        </TableCell>
                        <TableCell>
                          {item.maintenanceCount}{' '}
                          {item.maintenanceCount === 1 ? 'time' : 'times'}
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