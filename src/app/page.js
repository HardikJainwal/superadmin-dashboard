'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AuthManager } from '@/lib/auth-manager';
import { SectionManager } from '@/lib/section-manager';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    if (!AuthManager.isAuthenticated()) {
      router.push('/login');
    } else if (!SectionManager.hasSection()) {
      router.push('/dashboard/select');
    } else {
      router.push('/dashboard');
    }
  }, [router]);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8f9ff' }}>
      <div style={{
        width: 44, height: 44,
        border: '4px solid rgba(99,102,241,0.15)',
        borderTopColor: '#6366f1',
        borderRadius: '50%',
        animation: 'spin 0.8s linear infinite',
      }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}