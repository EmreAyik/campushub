'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import Topbar from '@/components/shell/Topbar';
import { Panel, PanelHeader } from '@/components/ui/Panel';
import { Stat } from '@/components/ui/Stat';
import { Wbtn } from '@/components/ui/Wbtn';
import { Tag } from '@/components/ui/Tag';
import { Avatar } from '@/components/ui/Avatar';
import { Calendar, Plus } from '@/components/shell/icons';

const SEMESTERS = ['Bahar 2026', 'Güz 2025', 'Bahar 2025', 'Tüm dönemler'];

type Overview = { totalClubs: number; totalStudents: number; totalEvents: number; totalMemberships: number };
type ClubRow = { id: string; name: string; category: string; memberCount: number; eventCount: number; logoUrl?: string | null; logoPhoto?: string | null };
type AdminStats = { totalUsers: number; totalClubs: number; totalEvents: number; totalMemberships: number; usersByRole: { role: string; count: string }[] };
type User = { id: string; fullName: string; email: string; points: number; role: string; profilePhoto?: string | null };

export default function AdminDashboardPage() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [clubs, setClubs] = useState<ClubRow[]>([]);
  const [topUsers, setTopUsers] = useState<User[]>([]);
  const [semester, setSemester] = useState(SEMESTERS[0]);
  const [semOpen, setSemOpen] = useState(false);
  const semRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (semRef.current && !semRef.current.contains(e.target as Node)) setSemOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  useEffect(() => {
    Promise.all([
      api.get('/dashboard/overview').then((r) => r.data),
      api.get('/dashboard/clubs').then((r) => r.data),
      api.get('/admin/stats').then((r) => r.data),
      api.get('/admin/users').then((r) => r.data),
    ]).then(([o, c, s, u]) => {
      setOverview(o);
      setClubs(c);
      setStats(s);
      setTopUsers(
        [...u]
          .sort((a: User, b: User) => (b.points ?? 0) - (a.points ?? 0))
          .slice(0, 6)
      );
    });
  }, []);

  const activeClubs = clubs.slice(0, 4);

  return (
    <>
      <Topbar
        title="Dashboard"
        actions={
          <>
            <div ref={semRef} style={{ position: 'relative' }}>
              <Wbtn size="sm" onClick={() => setSemOpen((v) => !v)}>
                <Calendar /> {semester}
              </Wbtn>
              {semOpen && (
                <div
                  style={{
                    position: 'absolute',
                    right: 0,
                    top: '110%',
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                    padding: 6,
                    zIndex: 100,
                    minWidth: 180,
                    boxShadow: '0 6px 24px rgba(0,0,0,.12)',
                  }}
                >
                  {SEMESTERS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => { setSemester(s); setSemOpen(false); }}
                      style={{
                        display: 'block',
                        width: '100%',
                        textAlign: 'left',
                        padding: '8px 10px',
                        borderRadius: 8,
                        border: 'none',
                        background: semester === s ? 'color-mix(in oklab, var(--yeditepe-blue) 12%, transparent)' : 'transparent',
                        color: semester === s ? 'var(--yeditepe-blue)' : 'var(--text-secondary)',
                        fontWeight: 700,
                        fontSize: 13,
                        cursor: 'pointer',
                      }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <Wbtn size="sm" variant="primary" onClick={() => router.push('/admin/clubs')}>
              <Plus /> Yeni kulüp
            </Wbtn>
          </>
        }
      />
      <div className="content">
        {/* Hero banner */}
        <div
          style={{
            background: 'linear-gradient(135deg, #0B3D91 0%, #1E5FD6 45%, #A78BFA 100%)',
            borderRadius: 20,
            padding: 28,
            color: 'white',
            marginBottom: 24,
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <div style={{ position: 'relative', zIndex: 2 }}>
            <div
              style={{
                background: 'rgba(255,255,255,0.18)',
                padding: '4px 12px',
                borderRadius: 999,
                fontSize: 11,
                fontWeight: 700,
                display: 'inline-block',
                marginBottom: 12,
              }}
            >
              ✨ {semester}
            </div>
            <h2 style={{ font: '800 30px/1.1 var(--font-display)', letterSpacing: '-0.02em', margin: '0 0 8px' }}>
              Yeditepe kampüsünde {overview?.totalStudents ?? '—'} öğrenci aktif
            </h2>
            <p style={{ opacity: 0.85, fontSize: 14, maxWidth: 680, margin: 0 }}>
              {overview?.totalClubs ?? '—'} kulüp, {overview?.totalEvents ?? '—'} etkinlik ve {overview?.totalMemberships ?? '—'} üyelik yönetiliyor.
            </p>
          </div>
          <div
            style={{
              position: 'absolute',
              right: -30,
              top: -30,
              width: 200,
              height: 200,
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(255,203,61,0.4), transparent 60%)',
            }}
          />
        </div>

        <div
          className="grid gap-4"
          style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: 24 }}
        >
          <Stat primary label="Toplam öğrenci" value={overview?.totalStudents ?? 0} delta="Aktif kullanıcılar" />
          <Stat label="Aktif kulüp" value={overview?.totalClubs ?? 0} delta="Onaylı" />
          <Stat label="Toplam etkinlik" value={overview?.totalEvents ?? 0} delta="Bu dönem" />
          <Stat label="Üyelik" value={overview?.totalMemberships ?? 0} delta="Onaylı kayıtlar" />
        </div>

        <div className="grid gap-4" style={{ gridTemplateColumns: '1.6fr 1fr', marginBottom: 16 }}>
          <Panel>
            <PanelHeader
              title="Aktivite trendi"
              subtitle="Son 30 gün · Günlük aktif kullanıcı (örnek)"
              actions={
                <>
                  <Wbtn size="sm" variant="primary">Gün</Wbtn>
                  <Wbtn size="sm">Hafta</Wbtn>
                </>
              }
            />
            <DauChart base={overview?.totalStudents ?? 200} />
          </Panel>

          <Panel>
            <PanelHeader
              title="Öne çıkan kulüpler"
              actions={
                <Link href="/admin/clubs" style={{ fontSize: 12, color: 'var(--yeditepe-blue)', fontWeight: 700, textDecoration: 'none' }}>
                  Tümü →
                </Link>
              }
            />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {activeClubs.map((c) => (
                <div
                  key={c.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: 10,
                    border: '1px solid var(--border)',
                    borderRadius: 10,
                  }}
                >
                  <Avatar
                    src={c.logoUrl ?? c.logoPhoto}
                    name={c.name}
                    size={34}
                    shape="rounded"
                    cornerRadius={9}
                    bg="var(--yeditepe-blue)"
                    color="white"
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {c.name}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 600 }}>
                      {c.memberCount} üye · {c.eventCount} etkinlik
                    </div>
                  </div>
                </div>
              ))}
              {activeClubs.length === 0 && (
                <div style={{ color: 'var(--text-tertiary)', fontSize: 13 }}>Kulüp yok.</div>
              )}
            </div>
          </Panel>
        </div>

        <Panel>
          <PanelHeader
            title="Leaderboard · En yüksek puanlı öğrenciler"
            subtitle="CampusHub puanları · tüm dönem"
            actions={<Wbtn size="sm">Tümü →</Wbtn>}
          />
          {topUsers.length === 0 ? (
            <div style={{ color: 'var(--text-tertiary)', fontSize: 13, padding: '12px 0' }}>
              Henüz puan kaydı yok.
            </div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th style={{ width: 56 }}>#</th>
                  <th>Öğrenci</th>
                  <th>Rol</th>
                  <th style={{ textAlign: 'right' }}>Puan</th>
                </tr>
              </thead>
              <tbody>
                {topUsers.map((u, i) => (
                  <tr key={u.id}>
                    <td>
                      <RankBadge rank={i + 1} />
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <Avatar src={u.profilePhoto} name={u.fullName} size={32} />
                        <div>
                          <div style={{ fontWeight: 700 }}>{u.fullName}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 600 }}>{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <Tag kind={u.role === 'SUPER_ADMIN' ? 'brand' : u.role === 'CLUB_ADMIN' ? 'success' : 'default'}>
                        {u.role.replace('_', ' ')}
                      </Tag>
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 800, fontSize: 15 }}>
                      {u.points?.toLocaleString('tr-TR') ?? 0}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
      </div>
    </>
  );
}

function DauChart({ base }: { base: number }) {
  const days = Array.from({ length: 30 }, (_, i) => i + 1);
  const values = days.map((d) => {
    const mid = base * (0.6 + 0.4 * (0.5 + 0.5 * Math.sin((d / 30) * Math.PI * 1.4)));
    return Math.round(mid + Math.sin(d * 2.1) * base * 0.05);
  });
  const max = Math.max(...values) * 1.1;
  const w = 100;
  const h = 220;
  const step = w / (days.length - 1);
  const points = values
    .map((v, i) => `${i * step},${h - (v / max) * (h - 30)}`)
    .join(' ');
  return (
    <div style={{ position: 'relative', height: 220, marginTop: 12 }}>
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" style={{ width: '100%', height: '100%' }}>
        <defs>
          <linearGradient id="dauFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0B3D91" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#0B3D91" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polyline
          points={`0,${h} ${points} ${w},${h}`}
          fill="url(#dauFill)"
          stroke="none"
        />
        <polyline points={points} stroke="#0B3D91" strokeWidth="1.5" fill="none" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  );
}

function RankBadge({ rank }: { rank: number }) {
  const colors = ['#FFCB3D', '#C0C7D6', '#D4A574'];
  const c = colors[rank - 1];
  return (
    <div
      style={{
        width: 32,
        height: 32,
        borderRadius: 8,
        background: c ? `color-mix(in oklab, ${c} 30%, transparent)` : 'var(--bg-muted)',
        color: c ?? 'var(--text-secondary)',
        display: 'grid',
        placeItems: 'center',
        fontWeight: 800,
      }}
    >
      {rank}
    </div>
  );
}
