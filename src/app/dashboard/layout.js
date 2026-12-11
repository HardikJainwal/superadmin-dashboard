'use client';

import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { AuthManager } from '@/lib/auth-manager';
import { SectionManager } from '@/lib/section-manager';
import Sidebar from '@/components/dashboard/sidebar';
import Header from '@/components/dashboard/header';

export default function DashboardLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // Not authenticated → go to login
    if (!AuthManager.isAuthenticated()) {
      router.push('/login');
      return;
    }

    // On the section picker page itself — no need to check section
    if (pathname === '/dashboard/select') return;

    // No section chosen → go to section picker
    if (!SectionManager.hasSection()) {
      router.push('/dashboard/select');
    }
  }, [router, pathname]);

  // The /dashboard/select page renders without sidebar/header (full-page layout)
  if (pathname === '/dashboard/select') {
    return <>{children}</>;
  }

  return (
    <div className="flex h-screen">
      <Sidebar isOpen={sidebarOpen} />

      <div className="flex flex-1 flex-col overflow-hidden">
        <Header
          sidebarOpen={sidebarOpen}
          toggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        />

        <main className="flex-1 overflow-y-auto bg-muted/40 p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}