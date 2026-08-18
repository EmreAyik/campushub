'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { Wbtn } from '@/components/ui/Wbtn';
import { Avatar } from '@/components/ui/Avatar';
import { Sparkles, ChevronRight, Logout } from '@/components/shell/icons';

type Me = { id: string; email: string; fullName: string; points?: number; role?: string; profilePhoto?: string | null };
type Membership = {
  id: string;
  club: { id: string; name: string; logoUrl?: string | null; logoPhoto?: string | null };
  role?: string;
  status: 'PENDING' | 'ACTIVE' | 'REJECTED';
};
type UserBadge = { id: string; badge: { id: string; name: string; emoji?: string; description?: string }; earnedAt: string };

export default function StudentProfilePage() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [badges, setBadges] = useState<UserBadge[]>([]);

  useEffect(() => {
    Promise.all([
      api.get('/users/me').then((r) => r.data).catch(() => null),
      api.get('/memberships/my').then((r) => r.data).catch(() => []),
      api.get('/badges/my').then((r) => r.data).catch(() => []),
    ]).then(([p, m, b]) => {
      setMe(p);
      setMemberships((m as Membership[]).filter((x) => x.status === 'ACTIVE'));
      setBadges(b);
    });
  }, []);

  const points = me?.points ?? 0;
  const level = Math.floor(points / 500) + 1;
  const progressToNext = Math.round(((points % 500) / 500) * 100);
  const toNext = 500 - (points % 500);

  const onLogout = () => {
    logout();
    router.replace('/auth');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <Avatar
          src={me?.profilePhoto}
          name={me?.fullName ?? user?.fullName}
          size={80}
          bg="var(--yeditepe-blue)"
          color="white"
        />
        <div style={{ flex: 1, minWidth: 0 }}>
          <h1 style={{ font: '800 24px/1.1 var(--font-display)', letterSpacing: '-0.02em', margin: 0 }}>
            {me?.fullName ?? user?.fullName ?? '—'}
          </h1>
          <div style={{ color: 'var(--text-tertiary)', fontSize: 13, fontWeight: 600, marginTop: 4 }}>
            {me?.email ?? user?.email}
          </div>
        </div>
      </div>

      {/* Level card */}
      <div
        style={{
          background: 'linear-gradient(135deg, var(--yeditepe-blue), var(--yeditepe-blue-light))',
          borderRadius: 20,
          padding: 24,
          color: 'white',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <Sparkles className="w-5 h-5" />
          <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.08em' }}>LEVEL {level}</span>
        </div>
        <div style={{ font: '800 32px/1 var(--font-display)', letterSpacing: '-0.03em' }}>
          {points.toLocaleString('tr-TR')} puan
        </div>
        <div
          style={{
            marginTop: 16,
            height: 6,
            background: 'rgba(255,255,255,0.18)',
            borderRadius: 999,
            overflow: 'hidden',
          }}
        >
          <div style={{ width: `${progressToNext}%`, height: '100%', background: 'var(--accent-sunshine)' }} />
        </div>
        <div style={{ opacity: 0.85, fontSize: 12, marginTop: 6, fontWeight: 600 }}>
          {toNext} puan daha → Level {level + 1}
        </div>
      </div>

      {/* Stat tiles */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
        <StatTile value={memberships.length} label="Kulüp" />
        <StatTile value={badges.length} label="Rozet" />
        <StatTile value={points.toLocaleString('tr-TR')} label="Puan" />
      </div>

      {/* Badges */}
      <section>
        <SectionHead title="Rozetler" link={{ href: '/badges', label: 'Tümü →' }} />
        {badges.length === 0 ? (
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 14, padding: 20, color: 'var(--text-tertiary)', fontSize: 13 }}>
            Henüz rozet yok. Etkinliklere katılarak rozet kazanmaya başla.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: 10 }}>
            {badges.slice(0, 6).map((b) => (
              <div
                key={b.id}
                style={{
                  background: 'var(--bg-subtle)',
                  borderRadius: 14,
                  padding: 14,
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: 32 }}>{b.badge.emoji ?? '🏆'}</div>
                <div style={{ fontSize: 11, fontWeight: 700, marginTop: 6 }}>{b.badge.name}</div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Clubs */}
      <section>
        <SectionHead title="Kulüplerim" />
        {memberships.length === 0 ? (
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 14, padding: 20, color: 'var(--text-tertiary)', fontSize: 13 }}>
            Henüz kulübe katılmadın.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {memberships.map((m) => (
              <Link
                key={m.id}
                href={`/discover/${m.club.id}`}
                style={{
                  display: 'flex',
                  gap: 12,
                  alignItems: 'center',
                  padding: 12,
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 14,
                  textDecoration: 'none',
                  color: 'inherit',
                }}
              >
                <Avatar
                  src={m.club.logoUrl ?? m.club.logoPhoto}
                  name={m.club.name}
                  size={40}
                  shape="rounded"
                  cornerRadius={11}
                  bg="var(--yeditepe-blue)"
                  color="white"
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{m.club.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 600 }}>{m.role ?? 'Üye'}</div>
                </div>
                <ChevronRight className="w-4 h-4" style={{ color: 'var(--text-tertiary)' }} />
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Menu */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <Wbtn onClick={() => router.push('/badges')} style={{ padding: '14px 16px', justifyContent: 'flex-start', width: '100%' }}>
          <Sparkles /> <span>Rozetlerim</span>
        </Wbtn>
        <Wbtn variant="danger" onClick={onLogout} style={{ padding: '14px 16px', justifyContent: 'flex-start', width: '100%' }}>
          <Logout /> <span>Çıkış yap</span>
        </Wbtn>
      </section>
    </div>
  );
}

function SectionHead({ title, link }: { title: string; link?: { href: string; label: string } }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
      <h2 style={{ font: '800 17px/1 var(--font-display)', letterSpacing: '-0.02em', margin: 0 }}>{title}</h2>
      {link && (
        <Link href={link.href} style={{ fontSize: 12, color: 'var(--yeditepe-blue)', fontWeight: 700, textDecoration: 'none' }}>
          {link.label}
        </Link>
      )}
    </div>
  );
}

function StatTile({ value, label }: { value: string | number; label: string }) {
  return (
    <div style={{ background: 'var(--bg-subtle)', borderRadius: 14, padding: 16, textAlign: 'center' }}>
      <div style={{ font: '800 22px/1 var(--font-display)', letterSpacing: '-0.02em' }}>{value}</div>
      <div style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 600, marginTop: 3 }}>{label}</div>
    </div>
  );
}
