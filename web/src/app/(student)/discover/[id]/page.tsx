'use client';
import { useEffect, useState, use } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { absUrl } from '@/lib/media';
import { useAuth } from '@/lib/auth-context';
import { Wbtn } from '@/components/ui/Wbtn';
import { Tag } from '@/components/ui/Tag';
import { ChevronRight, Calendar, Users, Heart, X } from '@/components/shell/icons';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

type Club = { id: string; name: string; description?: string; category?: string; logoUrl?: string; coverImageUrl?: string };
type Stats = { memberCount: number; eventCount: number; announcementCount: number };
type Ann = { id: string; title: string; body: string; category: string; publishedAt: string; photoUrl?: string };
type Evt = { id: string; title: string; date: string; location: string; capacity: number; registrationCount?: number };
type Photo = { id: string; url: string; createdAt?: string };

export default function ClubPublicPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { user } = useAuth();
  const [club, setClub] = useState<Club | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [announcements, setAnnouncements] = useState<Ann[]>([]);
  const [events, setEvents] = useState<Evt[]>([]);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [membership, setMembership] = useState<'none' | 'pending' | 'active'>('none');
  const [tab, setTab] = useState<'announcements' | 'events' | 'gallery'>('announcements');

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setLightbox(null); };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [lightbox]);

  const load = async () => {
    try {
      const [c, s, a, e, p, my] = await Promise.all([
        api.get(`/clubs/${id}`).then((r) => r.data),
        api.get(`/clubs/${id}/stats`).then((r) => r.data).catch(() => null),
        api.get(`/announcements/club/${id}`).then((r) => r.data).catch(() => []),
        api.get(`/events/club/${id}`).then((r) => r.data).catch(() => []),
        api.get(`/photos/club/${id}?context=GALLERY`).then((r) => r.data).catch(() => []),
        user ? api.get('/memberships/my').then((r) => r.data).catch(() => []) : Promise.resolve([]),
      ]);
      setClub(c);
      setStats(s);
      setAnnouncements(a);
      setEvents(e);
      setPhotos(p);
      const me = my.find((m: { club: { id: string }; status: string }) => m.club?.id === id);
      setMembership(me ? (me.status === 'ACTIVE' ? 'active' : 'pending') : 'none');
    } catch {}
  };
  useEffect(() => {
    load();
  }, [id]);

  const join = async () => {
    try {
      await api.post(`/memberships/join/${id}`);
      await load();
    } catch (err) {
      alert((err as { response?: { data?: { message?: string } } }).response?.data?.message || 'Katılamadın');
    }
  };
  const leave = async () => {
    try {
      await api.delete(`/memberships/leave/${id}`);
      await load();
    } catch {}
  };

  if (!club) return <div style={{ padding: 40, color: 'var(--text-tertiary)' }}>Yükleniyor…</div>;

  const goBack = () => {
    if (window.history.length > 1) router.back();
    else router.push('/discover');
  };

  return (
    <div>
      {/* Hero */}
      <div
        style={{
          position: 'relative',
          background: club.coverImageUrl
            ? `linear-gradient(rgba(11,61,145,0.5), rgba(11,61,145,0.85)), url(${absUrl(club.coverImageUrl)}) center/cover`
            : 'linear-gradient(135deg, var(--yeditepe-blue), var(--accent-lavender))',
          borderRadius: 24,
          padding: '32px 28px',
          color: 'white',
          marginBottom: 20,
        }}
      >
        <button
          type="button"
          onClick={goBack}
          aria-label="Geri"
          style={{
            position: 'absolute',
            top: 16,
            left: 16,
            width: 40,
            height: 40,
            borderRadius: 999,
            border: 'none',
            background: 'rgba(0,0,0,0.35)',
            color: 'white',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 2,
            backdropFilter: 'blur(6px)',
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M19 12H5" />
            <path d="m12 19-7-7 7-7" />
          </svg>
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 24 }}>
          <div
            style={{
              width: 80,
              height: 80,
              borderRadius: 20,
              background: 'rgba(255,255,255,0.2)',
              display: 'grid',
              placeItems: 'center',
              overflow: 'hidden',
              flexShrink: 0,
            }}
          >
            {club.logoUrl ? (
              <img src={absUrl(club.logoUrl)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <div style={{ color: 'white', fontWeight: 800, fontSize: 34 }}>{club.name[0]}</div>
            )}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            {club.category && (
              <div
                style={{
                  background: 'rgba(255,255,255,0.2)',
                  padding: '4px 10px',
                  borderRadius: 999,
                  fontSize: 11,
                  fontWeight: 700,
                  display: 'inline-block',
                  marginBottom: 8,
                }}
              >
                {club.category}
              </div>
            )}
            <h1 style={{ font: '800 28px/1.1 var(--font-display)', letterSpacing: '-0.03em', margin: 0 }}>{club.name}</h1>
          </div>
        </div>
        {club.description && (
          <p style={{ fontSize: 14, opacity: 0.9, margin: '14px 0 0', lineHeight: 1.5 }}>{club.description}</p>
        )}
      </div>

      {/* Stats + action */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
          gap: 10,
          marginBottom: 20,
        }}
      >
        <StatPill icon={<Users className="w-4 h-4" />} value={stats?.memberCount ?? 0} label="Üye" />
        <StatPill icon={<Calendar className="w-4 h-4" />} value={stats?.eventCount ?? events.length} label="Etkinlik" />
        <StatPill icon={<Heart className="w-4 h-4" />} value={stats?.announcementCount ?? announcements.length} label="Duyuru" />
      </div>

      <div style={{ display: 'flex', gap: 10, marginBottom: 28, flexWrap: 'wrap' }}>
        {membership === 'active' ? (
          <>
            <Wbtn variant="primary" onClick={() => router.push(`/discover/${id}/chat`)}>💬 Sohbete git</Wbtn>
            <Wbtn variant="danger" onClick={leave}>✓ Üyesin — Ayrıl</Wbtn>
          </>
        ) : membership === 'pending' ? (
          <Wbtn disabled>Onay bekliyor…</Wbtn>
        ) : (
          <Wbtn variant="primary" onClick={join}>Kulübe katıl</Wbtn>
        )}
      </div>

      {/* Tabs */}
      <div style={{ borderBottom: '1px solid var(--border)', display: 'flex', gap: 4, marginBottom: 16 }}>
        <TabBtn active={tab === 'announcements'} onClick={() => setTab('announcements')}>
          Duyurular ({announcements.length})
        </TabBtn>
        <TabBtn active={tab === 'events'} onClick={() => setTab('events')}>
          Etkinlikler ({events.length})
        </TabBtn>
        <TabBtn active={tab === 'gallery'} onClick={() => setTab('gallery')}>
          Galeri ({photos.length})
        </TabBtn>
      </div>

      {tab === 'announcements' ? (
        announcements.length === 0 ? (
          <Empty>Henüz duyuru yok.</Empty>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {announcements.map((a) => (
              <Link
                key={a.id}
                href={`/announcements/${a.id}`}
                style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: 16, textDecoration: 'none', color: 'inherit', display: 'block' }}
              >
                <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                  <Tag kind={a.category === 'URGENT' ? 'danger' : a.category === 'EVENT' ? 'success' : 'default'}>
                    {a.category === 'URGENT' ? 'Acil' : a.category === 'EVENT' ? 'Etkinlik' : 'Genel'}
                  </Tag>
                  <span style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 600 }}>
                    {format(new Date(a.publishedAt), 'd MMM · HH:mm', { locale: tr })}
                  </span>
                </div>
                <h3 style={{ font: '700 16px/1.3 var(--font-display)', margin: '0 0 6px' }}>{a.title}</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: 13, lineHeight: 1.5, margin: 0 }}>{a.body}</p>
                {a.photoUrl && (
                  <img
                    src={absUrl(a.photoUrl)}
                    alt=""
                    style={{ width: '100%', borderRadius: 10, marginTop: 10, objectFit: 'cover', maxHeight: 320, display: 'block' }}
                  />
                )}
              </Link>
            ))}
          </div>
        )
      ) : tab === 'events' ? (
        events.length === 0 ? (
          <Empty>Etkinlik yok.</Empty>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
            {events.map((e) => {
              const d = new Date(e.date);
              return (
                <Link
                  key={e.id}
                  href={`/events/${e.id}`}
                  style={{
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 16,
                    padding: 14,
                    textDecoration: 'none',
                    color: 'inherit',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div
                    style={{
                      display: 'inline-flex',
                      gap: 10,
                      alignItems: 'center',
                      padding: '6px 10px',
                      background: 'var(--bg-subtle)',
                      borderRadius: 10,
                      alignSelf: 'flex-start',
                    }}
                  >
                    <span style={{ fontWeight: 800, fontSize: 16 }}>{format(d, 'd')}</span>
                    <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-tertiary)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                      {format(d, 'MMM', { locale: tr })}
                    </span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{e.title}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-tertiary)', fontWeight: 600 }}>
                    {format(d, 'HH:mm')} · {e.location}
                  </div>
                </Link>
              );
            })}
          </div>
        )
      ) : photos.length === 0 ? (
        <Empty>Henüz fotoğraf yok.</Empty>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 10 }}>
          {photos.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setLightbox(p.url)}
              style={{
                position: 'relative',
                aspectRatio: '1',
                borderRadius: 12,
                overflow: 'hidden',
                background: 'var(--bg-muted)',
                display: 'block',
                border: 'none',
                padding: 0,
                cursor: 'zoom-in',
              }}
            >
              <img
                src={absUrl(p.url)}
                alt=""
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            </button>
          ))}
        </div>
      )}

      {lightbox && typeof document !== 'undefined' && createPortal(
        <div
          onClick={() => setLightbox(null)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            background: 'rgba(0, 0, 0, 0.9)',
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'zoom-out',
          }}
        >
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setLightbox(null); }}
            aria-label="Kapat"
            style={{
              position: 'absolute',
              top: 20,
              right: 20,
              width: 44,
              height: 44,
              borderRadius: 999,
              border: 'none',
              background: 'rgba(255, 255, 255, 0.2)',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              zIndex: 1,
            }}
          >
            <X />
          </button>
          <img
            src={absUrl(lightbox)}
            alt=""
            style={{
              maxWidth: '92vw',
              maxHeight: '92vh',
              objectFit: 'contain',
              borderRadius: 12,
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.5)',
              display: 'block',
            }}
          />
        </div>,
        document.body,
      )}
    </div>
  );
}

function StatPill({ icon, value, label }: { icon: React.ReactNode; value: string | number; label: string }) {
  return (
    <div
      style={{
        background: 'var(--bg-subtle)',
        borderRadius: 14,
        padding: 14,
        textAlign: 'center',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 6 }}>{icon}</div>
      <div style={{ font: '800 20px/1 var(--font-display)', letterSpacing: '-0.02em' }}>{value}</div>
      <div style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 600, marginTop: 3 }}>{label}</div>
    </div>
  );
}

function TabBtn({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: '10px 16px',
        border: 'none',
        background: 'none',
        color: active ? 'var(--yeditepe-blue)' : 'var(--text-secondary)',
        fontWeight: 700,
        fontSize: 14,
        cursor: 'pointer',
        borderBottom: active ? '2px solid var(--yeditepe-blue)' : '2px solid transparent',
        marginBottom: -1,
      }}
    >
      {children}
    </button>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 16,
        padding: 24,
        textAlign: 'center',
        color: 'var(--text-tertiary)',
        fontSize: 13,
      }}
    >
      {children}
    </div>
  );
}
