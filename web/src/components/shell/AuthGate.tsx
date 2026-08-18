'use client';
import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';

const STUDENT_ROUTES = ['/feed', '/discover', '/events', '/profile', '/ai', '/badges', '/inbox'];

function isStudentRoute(pathname: string | null) {
  if (!pathname) return false;
  return STUDENT_ROUTES.some((r) => pathname === r || pathname.startsWith(`${r}/`));
}

export default function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, club, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace('/auth');
      return;
    }

    const isAdminPath = pathname?.startsWith('/admin');
    const isClubAdminPath = pathname?.startsWith('/clubs/') && !isStudentRoute(pathname);
    const isStudentPath = isStudentRoute(pathname);

    if (user.role === 'STUDENT') {
      if (user.onboardingCompleted === false) {
        router.replace('/onboarding-guide');
        return;
      }
      if (!isStudentPath) {
        router.replace('/feed');
        return;
      }
    }
    if (user.role === 'SUPER_ADMIN' && !isAdminPath && !isClubAdminPath) {
      router.replace('/admin');
      return;
    }
    if (user.role === 'CLUB_ADMIN' && !isClubAdminPath) {
      if (club) router.replace(`/clubs/${club.id}/overview`);
      else router.replace('/auth');
      return;
    }
  }, [user, club, isLoading, pathname, router]);

  if (isLoading || !user) {
    return (
      <div style={{ display: 'grid', placeItems: 'center', minHeight: '100vh', color: 'var(--text-tertiary)' }}>
        Yükleniyor…
      </div>
    );
  }

  return <>{children}</>;
}
