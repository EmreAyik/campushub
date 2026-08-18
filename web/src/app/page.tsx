'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';

export default function RootPage() {
  const { user, club, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace('/auth');
    } else if (user.role === 'SUPER_ADMIN') {
      router.replace('/admin');
    } else if (user.role === 'CLUB_ADMIN' && club) {
      router.replace(`/clubs/${club.id}/overview`);
    } else {
      router.replace('/feed');
    }
  }, [user, club, isLoading, router]);

  return (
    <div className="auth-bg" style={{ color: 'white' }}>
      <div style={{ textAlign: 'center' }}>
        <div
          style={{
            width: 60,
            height: 60,
            borderRadius: 18,
            background: 'rgba(255,255,255,0.15)',
            backdropFilter: 'blur(12px)',
            display: 'grid',
            placeItems: 'center',
            margin: '0 auto 20px',
            font: '800 24px/1 var(--font-display)',
            letterSpacing: '-0.04em',
            border: '1px solid rgba(255,255,255,0.2)',
          }}
        >
          CH
        </div>
        <p style={{ opacity: 0.8, fontWeight: 500 }}>Yükleniyor…</p>
      </div>
    </div>
  );
}
