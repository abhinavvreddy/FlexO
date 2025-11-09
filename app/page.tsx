'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { Button } from '@/components/ui/button';
import { MainNav } from '@/components/nav';
import { Dumbbell, Users, Calendar, TrendingUp, Shield } from 'lucide-react';
import Link from 'next/link';

export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  if (loading) {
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

      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-red-950/20 via-transparent to-black/20"></div>
        <div className="container mx-auto px-4 py-16 relative">
          <div className="max-w-4xl mx-auto text-center space-y-8">
            <div className="flex justify-center">
              <Dumbbell className="h-16 w-16 text-red-600" />
            </div>
            <h1 className="text-5xl font-bold tracking-tight">
              Welcome to GymFlow
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Your complete gym management solution. Manage members, track attendance,
              schedule classes, and grow your fitness business.
            </p>
            <div className="flex gap-4 justify-center pt-4">
              <Button asChild size="lg" className="bg-red-600 hover:bg-red-700">
                <Link href="/dashboard">Go to Dashboard</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/classes">View Classes</Link>
              </Button>
            </div>
          </div>

          <div className="mt-24 grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <FeatureCard
              icon={Users}
              title="Member Management"
              description="Easily manage member profiles, memberships, and track their progress"
            />
            <FeatureCard
              icon={Calendar}
              title="Class Scheduling"
              description="Schedule and manage fitness classes with trainer assignments"
            />
            <FeatureCard
              icon={TrendingUp}
              title="Analytics & Reports"
              description="Track revenue, attendance, and key performance metrics"
            />
            <FeatureCard
              icon={Shield}
              title="Secure & Reliable"
              description="Role-based access control and secure data management"
            />
          </div>

          <div className="mt-24 max-w-3xl mx-auto">
            <h2 className="text-3xl font-bold text-center mb-12">About GymFlow</h2>
            <div className="space-y-6 text-muted-foreground">
              <p>
                GymFlow is a comprehensive gym management system designed to streamline
                your fitness business operations. Whether you're a small studio or a
                large gym chain, our platform provides all the tools you need to succeed.
              </p>
              <p>
                From member onboarding and payment processing to class scheduling and
                equipment maintenance tracking, GymFlow handles it all. Our intuitive
                interface makes it easy for staff to manage daily operations while
                providing members with a seamless experience.
              </p>
              <p>
                Built with modern technology and best practices, GymFlow ensures your
                data is secure, your operations are efficient, and your members are happy.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function FeatureCard({ icon: Icon, title, description }: { icon: any; title: string; description: string }) {
  return (
    <div className="p-6 rounded-lg border bg-card hover:shadow-lg transition-shadow">
      <Icon className="h-10 w-10 text-red-600 mb-4" />
      <h3 className="text-lg font-semibold mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  );
}