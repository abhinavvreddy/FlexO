'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { Button } from '@/components/ui/button';
import { useTheme } from 'next-themes';
import {
  LayoutDashboard,
  Users,
  UserCheck,
  CreditCard,
  ClipboardCheck,
  DollarSign,
  Dumbbell,
  Calendar,
  User,
  Mail,
  Moon,
  Sun,
  LogOut,
  Home,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function MainNav() {
  const pathname = usePathname();
  const { user, signOut } = useAuth();
  const { theme, setTheme } = useTheme();

  if (!user) return null;

  const isActive = (path: string) => pathname === path;

  const navItems = [
    { href: '/', label: 'Home', icon: Home, roles: ['Admin', 'Trainer', 'Member'] },
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['Admin', 'Trainer'] },
    { href: '/members', label: 'Members', icon: Users, roles: ['Admin', 'Trainer'] },
    { href: '/trainers', label: 'Trainers', icon: UserCheck, roles: ['Admin'] },
    { href: '/plans', label: 'Plans', icon: CreditCard, roles: ['Admin'] },
    { href: '/attendance', label: 'Attendance', icon: ClipboardCheck, roles: ['Admin', 'Trainer'] },
    { href: '/payments', label: 'Payments', icon: DollarSign, roles: ['Admin'] },
    { href: '/equipment', label: 'Equipment', icon: Dumbbell, roles: ['Admin', 'Trainer'] },
    { href: '/classes', label: 'Classes', icon: Calendar, roles: ['Admin', 'Trainer', 'Member'] },
    { href: '/profile', label: 'Profile', icon: User, roles: ['Admin', 'Trainer', 'Member'] },
    { href: '/contact', label: 'Contact', icon: Mail, roles: ['Admin', 'Trainer', 'Member'] },
  ];

  const filteredNavItems = navItems.filter((item) =>
    item.roles.includes(user.role)
  );

  return (
    <nav className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2 font-bold text-xl">
              <Dumbbell className="h-6 w-6 text-red-600" />
              <span>GymFlow</span>
            </Link>
            <div className="hidden md:flex gap-1">
              {filteredNavItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                      isActive(item.href)
                        ? 'bg-red-600 text-white'
                        : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden md:block text-sm">
              <span className="text-muted-foreground">Welcome, </span>
              <span className="font-medium">{user.firstName}</span>
              <span className="ml-2 text-xs bg-red-600 text-white px-2 py-1 rounded">
                {user.role}
              </span>
            </div>

            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            >
              <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
              <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
            </Button>

            <Button variant="ghost" size="icon" onClick={signOut}>
              <LogOut className="h-5 w-5" />
            </Button>
          </div>
        </div>

        <div className="md:hidden pb-4">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="w-full">
                Menu
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56">
              {filteredNavItems.map((item) => {
                const Icon = item.icon;
                return (
                  <DropdownMenuItem key={item.href} asChild>
                    <Link href={item.href} className="flex items-center gap-2">
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </Link>
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </nav>
  );
}