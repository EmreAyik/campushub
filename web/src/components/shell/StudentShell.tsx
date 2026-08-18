'use client';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import {
  HomeIcon, Users, Calendar, Bell, UserIcon, Sparkles, Logout,
} from './icons';

type Item = { id: string; label: string; href: string; icon: React.ReactNode };

const NAV: Item[] = [
  { id: 'feed', label: 'Ana sayfa', href: '/feed', icon: <HomeIcon className="w-5 h-5" /> },
  { id: 'discover', label: 'Keşfet', href: '/discover', icon: <Users className="w-5 h-5" /> },
  { id: 'events', label: 'Etkinlikler', href: '/events', icon: <Calendar className="w-5 h-5" /> },
  { id: 'ai', label: 'AI öneri', href: '/ai', icon: <Sparkles className="w-5 h-5" /> },
  { id: 'inbox', label: 'Bildirim', href: '/inbox', icon: <Bell className="w-5 h-5" /> },
  { id: 'profile', label: 'Profil', href: '/profile', icon: <UserIcon className="w-5 h-5" /> },
];

export default function StudentShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const onLogout = () => {
    logout();
    router.replace('/auth');
  };

  const initials = (user?.fullName ?? 'Ö').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-subtle)' }}>
      {/* Top navbar (desktop) / header (mobile) */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 40,
          background: 'var(--surface)',
          borderBottom: '1px solid var(--border)',
          backdropFilter: 'blur(12px)',
        }}
      >
        <div
          style={{
            maxWidth: 1080,
            margin: '0 auto',
            padding: '12px 20px',
            display: 'flex',
            alignItems: 'center',
            gap: 16,
          }}
        >
          <Link href="/feed" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: 'inherit' }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: 'var(--yeditepe-blue)',
                color: 'white',
                display: 'grid',
                placeItems: 'center',
                fontWeight: 800,
                fontSize: 16,
                letterSpacing: -1,
              }}
            >
              cH
            </div>
            <div style={{ font: '800 17px/1 var(--font-display)', letterSpacing: '-0.02em' }}>CampusHub</div>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden-mobile" style={{ display: 'flex', gap: 4, marginLeft: 20 }}>
            {NAV.slice(0, 4).map((it) => {
              const active = pathname === it.href || pathname?.startsWith(`${it.href}/`);
              return (
                <Link
                  key={it.id}
                  href={it.href}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 999,
                    fontSize: 13,
                    fontWeight: 700,
                    color: active ? 'white' : 'var(--text-secondary)',
                    background: active ? 'var(--yeditepe-blue)' : 'transparent',
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  {it.icon} {it.label}
                </Link>
              );
            })}
          </nav>

          <div style={{ flex: 1 }} />

          {/* Right */}
          <Link
            href="/inbox"
            style={{
              width: 40,
              height: 40,
              borderRadius: 10,
              background: 'var(--bg-subtle)',
              display: 'grid',
              placeItems: 'center',
              color: 'var(--text)',
              position: 'relative',
            }}
          >
            <Bell className="w-5 h-5" />
            <span
              style={{
                position: 'absolute',
                top: 8,
                right: 8,
                width: 8,
                height: 8,
                borderRadius: 999,
                background: 'var(--accent-coral)',
                border: '2px solid var(--surface)',
              }}
            />
          </Link>
          <Link href="/profile" style={{ textDecoration: 'none' }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 999,
                background: 'var(--yeditepe-blue)',
                color: 'white',
                display: 'grid',
                placeItems: 'center',
                fontWeight: 800,
                fontSize: 13,
              }}
            >
              {initials}
            </div>
          </Link>
          <button
            onClick={onLogout}
            className="hidden-mobile"
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-tertiary)',
              cursor: 'pointer',
              padding: 8,
              display: 'flex',
            }}
            title="Çıkış"
          >
            <Logout />
          </button>
        </div>
      </header>

      <main style={{ maxWidth: 1080, margin: '0 auto', padding: '20px 16px 96px' }}>{children}</main>

      {/* Mobile bottom tab bar */}
      <nav className="show-mobile" style={bottomBar}>
        {NAV.filter((n) => ['feed', 'discover', 'events', 'inbox', 'profile'].includes(n.id)).map((it) => {
          const active = pathname === it.href || pathname?.startsWith(`${it.href}/`);
          return (
            <Link
              key={it.id}
              href={it.href}
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 3,
                padding: '8px 4px',
                textDecoration: 'none',
                color: active ? 'var(--yeditepe-blue)' : 'var(--text-tertiary)',
                fontSize: 10,
                fontWeight: 700,
              }}
            >
              {it.icon}
              <span>{it.label}</span>
            </Link>
          );
        })}
      </nav>

      <style jsx global>{`
        .hidden-mobile { display: flex; }
        .show-mobile { display: none; }
        @media (max-width: 768px) {
          .hidden-mobile { display: none !important; }
          .show-mobile { display: flex !important; }
        }
      `}</style>
    </div>
  );
}

const bottomBar: React.CSSProperties = {
  position: 'fixed',
  bottom: 0,
  left: 0,
  right: 0,
  background: 'var(--surface)',
  borderTop: '1px solid var(--border)',
  zIndex: 40,
  paddingBottom: 'env(safe-area-inset-bottom, 0)',
};
