'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { Sparkles, Calendar, Clock, MapPin, Bell } from '@/components/shell/icons';
import { Avatar } from '@/components/ui/Avatar';
import { absUrl } from '@/lib/media';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

type Club = { id: string; name: string; logoUrl?: string };
type Evt = { id: string; title: string; location: string; date: string; capacity: number; registrationCount?: number; club?: Club };
type Ann = { id: string; title: string; body: string; category: 'URGENT' | 'EVENT' | 'GENERAL'; publishedAt: string; photoUrl?: string; club?: Club };
type Membership = { id: string; club: Club; status: string };

const CLUB_COLORS = ['#0B3D91', '#A78BFA', '#2DD4BF', '#FF7AB6', '#FFCB3D', '#C6F24E', '#FF5B5B', '#1E5FD6'];

export default function FeedPage() {
  const { user } = useAuth();
  const [events, setEvents] = useState<Evt[]>([]);
  const [announcements, setAnnouncements] = useState<Ann[]>([]);
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [ai, setAi] = useState<{ club: Club; score?: number }[]>([]);

  useEffect(() => {
    Promise.all([
      api.get('/events/upcoming').then((r) => r.data).catch(() => []),
      api.get('/announcements/feed').then((r) => r.data).catch(() => []),
      api.get('/memberships/my').then((r) => r.data).catch(() => []),
      api.get('/ai-recommendations').then((r) => r.data).catch(() => ({ recommendations: [] })),
    ]).then(([e, a, m, aiRes]) => {
      setEvents(e);
      setAnnouncements(a);
      setMemberships((m as Membership[]).filter((x) => x.status === 'ACTIVE'));
      setAi((aiRes.recommendations ?? aiRes ?? []).slice(0, 4));
    });
  }, []);

  const firstName = user?.fullName?.split(' ')[0] ?? 'Hoş geldin';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Greeting */}
      <div>
        <h1 style={{ font: '800 28px/1.1 var(--font-display)', letterSpacing: '-0.03em', margin: 0 }}>
          Merhaba, {firstName} 👋
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginTop: 4 }}>
          Bugün kampüste neler var?
        </p>
      </div>

      {/* AI banner */}
      <Link
        href="/ai"
        style={{
          display: 'block',
          textDecoration: 'none',
          color: 'white',
          borderRadius: 20,
          padding: 20,
          background: 'linear-gradient(135deg, #A78BFA 0%, #FF7AB6 100%)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            background: 'rgba(255,255,255,0.25)',
            display: 'grid',
            placeItems: 'center',
            marginBottom: 12,
          }}
        >
          <Sparkles />
        </div>
        <h3 style={{ font: '800 18px/1.2 var(--font-display)', margin: 0 }}>Sana özel AI önerileri</h3>
        <p style={{ fontSize: 13, opacity: 0.9, margin: '4px 0 14px' }}>
          İlgi alanlarına göre seçildi
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 8 }}>
          {(ai.length ? ai : [{ club: { id: '1', name: 'Robotik' } }, { club: { id: '2', name: 'AI' } }, { club: { id: '3', name: 'Girişim' } }]).slice(0, 3).map((r, i) => (
            <div
              key={r.club.id}
              style={{
                background: 'rgba(255,255,255,0.18)',
                backdropFilter: 'blur(8px)',
                borderRadius: 12,
                padding: '8px 10px',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <Avatar
                src={r.club.logoUrl}
                name={r.club.name}
                size={24}
                shape="rounded"
                cornerRadius={7}
                bg={CLUB_COLORS[i % CLUB_COLORS.length]}
                color="white"
              />
              <div style={{ fontSize: 12, fontWeight: 700, flex: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {r.club.name}
              </div>
            </div>
          ))}
        </div>
      </Link>

      {/* My Clubs */}
      {memberships.length > 0 && (
        <section>
          <SectionHead title="Kulüplerim" subtitle={`${memberships.length} kulüp`} />
          <div style={{ display: 'flex', gap: 14, overflowX: 'auto', paddingBottom: 8, scrollbarWidth: 'none' }}>
            {memberships.map((m, i) => (
              <Link
                key={m.id}
                href={`/discover/${m.club.id}`}
                style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, textDecoration: 'none', color: 'inherit' }}
              >
                <div
                  style={{
                    width: 62,
                    height: 62,
                    borderRadius: 999,
                    padding: 2.5,
                    background: `conic-gradient(from 180deg, var(--yeditepe-blue), var(--accent-pink), var(--accent-sunshine), var(--yeditepe-blue))`,
                  }}
                >
                  <Avatar
                    src={m.club.logoUrl}
                    name={m.club.name}
                    size={64}
                    bg={CLUB_COLORS[i % CLUB_COLORS.length]}
                    color="white"
                    style={{ width: '100%', height: '100%', boxShadow: 'inset 0 0 0 2px var(--bg)', fontSize: 22 }}
                  />
                </div>
                <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-secondary)', maxWidth: 72, textAlign: 'center', lineHeight: 1.2 }}>
                  {m.club.name}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Upcoming events */}
      <section>
        <SectionHead title="Yaklaşan etkinlikler" subtitle={`${events.length} etkinlik`} linkHref="/events" linkLabel="Tümü →" />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
          {events.length === 0 ? (
            <div
              style={{
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 16,
                padding: 20,
                color: 'var(--text-tertiary)',
                fontSize: 13,
                textAlign: 'center',
              }}
            >
              Yaklaşan etkinlik yok.
            </div>
          ) : (
            events.slice(0, 6).map((e, i) => {
              const d = new Date(e.date);
              const color = CLUB_COLORS[i % CLUB_COLORS.length];
              return (
                <Link
                  key={e.id}
                  href={`/events/${e.id}`}
                  style={{
                    borderRadius: 20,
                    overflow: 'hidden',
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    textDecoration: 'none',
                    color: 'inherit',
                    display: 'block',
                  }}
                >
                  <div style={{ height: 140, background: color, padding: 14, display: 'flex', alignItems: 'flex-end', position: 'relative' }}>
                    <div
                      style={{
                        background: 'white',
                        borderRadius: 12,
                        padding: '8px 10px',
                        textAlign: 'center',
                        minWidth: 54,
                        boxShadow: '0 8px 20px rgba(0,0,0,.15)',
                      }}
                    >
                      <div style={{ fontSize: 22, fontWeight: 800, lineHeight: 1, letterSpacing: '-0.02em' }}>{format(d, 'd')}</div>
                      <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.08em', marginTop: 2 }}>
                        {format(d, 'MMM', { locale: tr })}
                      </div>
                    </div>
                    {e.club && (
                      <div
                        style={{
                          position: 'absolute',
                          top: 14,
                          right: 14,
                          background: 'rgba(255,255,255,0.95)',
                          color: 'var(--text)',
                          padding: '5px 10px',
                          borderRadius: 999,
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      >
                        {e.club.name}
                      </div>
                    )}
                  </div>
                  <div style={{ padding: '14px 16px' }}>
                    <h4 style={{ margin: '0 0 8px', font: '700 15px/1.25 var(--font-display)' }}>{e.title}</h4>
                    <MetaRow icon={<Clock className="w-3.5 h-3.5" />}>{format(d, 'HH:mm')}</MetaRow>
                    <MetaRow icon={<MapPin className="w-3.5 h-3.5" />}>{e.location}</MetaRow>
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </section>

      {/* Announcements */}
      <section>
        <SectionHead title="Duyurular" subtitle="Kulüplerinden" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {announcements.length === 0 ? (
            <div
              style={{
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 16,
                padding: 20,
                color: 'var(--text-tertiary)',
                fontSize: 13,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <Bell className="w-8 h-8" style={{ opacity: 0.4 }} />
              <div>Henüz duyuru yok. Kulüplere katılarak duyuruları takip edebilirsin.</div>
            </div>
          ) : (
            announcements.slice(0, 5).map((a) => <AnnouncementCard key={a.id} a={a} />)
          )}
        </div>
      </section>
    </div>
  );
}

function SectionHead({
  title,
  subtitle,
  linkHref,
  linkLabel,
}: {
  title: string;
  subtitle?: string;
  linkHref?: string;
  linkLabel?: string;
}) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 12 }}>
      <div>
        <h2 style={{ font: '800 18px/1 var(--font-display)', letterSpacing: '-0.02em', margin: 0 }}>{title}</h2>
        {subtitle && <div style={{ fontSize: 12, color: 'var(--text-tertiary)', fontWeight: 600, marginTop: 3 }}>{subtitle}</div>}
      </div>
      {linkHref && (
        <Link href={linkHref} style={{ fontSize: 13, color: 'var(--yeditepe-blue)', fontWeight: 700, textDecoration: 'none' }}>
          {linkLabel}
        </Link>
      )}
    </div>
  );
}

function MetaRow({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-tertiary)', fontSize: 12, fontWeight: 600, marginTop: 4 }}>
      {icon} <span>{children}</span>
    </div>
  );
}

function AnnouncementCard({ a }: { a: Ann }) {
  const catColor = a.category === 'URGENT' ? 'var(--accent-coral)' : a.category === 'EVENT' ? 'var(--accent-teal)' : 'var(--text-secondary)';
  const catLabel = a.category === 'URGENT' ? 'ACİL' : a.category === 'EVENT' ? 'ETKİNLİK' : 'GENEL';
  return (
    <Link
      href={`/announcements/${a.id}`}
      style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 20, padding: 16, textDecoration: 'none', color: 'inherit', display: 'block' }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            background: 'var(--yeditepe-blue)',
            color: 'white',
            display: 'grid',
            placeItems: 'center',
            fontWeight: 800,
          }}
        >
          {a.club?.name?.[0] ?? 'C'}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 14, fontWeight: 700 }}>{a.club?.name ?? 'Kulüp'}</div>
          <div style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 600, marginTop: 1 }}>
            {format(new Date(a.publishedAt), 'd MMM · HH:mm', { locale: tr })}
          </div>
        </div>
        <div
          style={{
            padding: '4px 8px',
            borderRadius: 6,
            background: `color-mix(in oklab, ${catColor} 14%, transparent)`,
            color: catColor,
            fontSize: 10,
            fontWeight: 800,
            letterSpacing: '0.05em',
          }}
        >
          {catLabel}
        </div>
      </div>
      <h3 style={{ font: '700 16px/1.3 var(--font-display)', margin: '0 0 6px', letterSpacing: '-0.01em' }}>{a.title}</h3>
      <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>{a.body}</p>
      {a.photoUrl && (
        <img
          src={absUrl(a.photoUrl)}
          alt=""
          style={{ width: '100%', borderRadius: 12, marginTop: 12, objectFit: 'cover', maxHeight: 320, display: 'block' }}
        />
      )}
    </Link>
  );
}
