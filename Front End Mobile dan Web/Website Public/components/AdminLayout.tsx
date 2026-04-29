'use client';

import { ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  LayoutDashboard,
  Users,
  FileText,
  History,
  LogOut,
  Shield
} from 'lucide-react';

interface AdminLayoutProps {
  children: ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const router = useRouter();

  const handleLogout = () => {
    localStorage.removeItem('token');
    router.push('/login');
  };

  const menuItems = [
    { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { href: '/patients', icon: Users, label: 'Patients' },
    { href: '/letters', icon: FileText, label: 'Letters' },
    { href: '/history', icon: History, label: 'History' },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="flex">
        {/* Sidebar */}
        <div className="w-64 bg-white shadow-lg">
          <div className="p-6">
            <div className="flex items-center space-x-2">
              <Shield className="h-8 w-8 text-primary" />
              <span className="text-xl font-bold text-primary">RekamMedis</span>
            </div>
          </div>

          <nav className="px-4 space-y-2">
            {menuItems.map((item) => (
              <Link key={item.href} href={item.href}>
                <Card className="cursor-pointer hover:bg-gray-50 transition-colors">
                  <CardContent className="p-3">
                    <div className="flex items-center space-x-3">
                      <item.icon className="h-5 w-5 text-gray-600" />
                      <span className="text-sm font-medium">{item.label}</span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </nav>

          <div className="absolute bottom-4 left-4 right-4">
            <Button
              onClick={handleLogout}
              variant="outline"
              className="w-full"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1">
          <main>{children}</main>
        </div>
      </div>
    </div>
  );
}