'use client';
import { useEffect, useState, use } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import Topbar from '@/components/shell/Topbar';
import { Panel, PanelHeader } from '@/components/ui/Panel';
import { Stat } from '@/components/ui/Stat';
import { Tag } from '@/components/ui/Tag';
import { Wbtn } from '@/components/ui/Wbtn';
import { Calendar, Plus, Megaphone, Image, Users, UserIcon } from '@/components/shell/icons';
import { absUrl } from '@/lib/media';
import { formatRelative } from '@/lib/time';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

type Stats = { memberCount: number; announcementCount: number; eventCount: number; pendingRequests: number };
type Club = { id: string; name: string; description: string; category: string; logoUrl?: string; coverImageUrl?: string };
type Ann = { id: string; title: string; body: string; category: string; publishedAt: string; photoUrl?: string };
type Evt = { id: string; title: string; location: string; date: string; maxParticipants: number; registrationCount: number; status?: string };

export default function ClubOverviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [club, setClub] = useState<Club | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [events, setEvents] = useState<Evt[]>([]);
  const [announcements, setAnnouncements] = useState<Ann[]>([]);

  useEffect(() => {
    Promise.all([
      api.get(`/clubs/${id}`).then((r) => r.data),
      api.get(`/clubs/${id}/stats`).then((r) => r.data).catch(() => null),
      api.get(`/events/club/${id}`).then((r) => r.data).catch(() => []),
      api.get(`/announcements/club/${id}`).then((r) => r.data).catch(() => []),
    ]).then(([c, s, e, a]) => {
      setClub(c);
      setStats(s);
      setEvents(e);
      setAnnouncements(a);
    });
  }, [id]);

  const totalAttendance = events.reduce((n, e) => n + (e.registrationCount ?? 0), 0);
  const upcoming = events
    .filter((e) => new Date(e.date).getTime() > Date.now())
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 2);

  return (
    <>
      <Topbar
        title="Genel bakış"
        actions={
          <>
            <Wbtn size="sm">
              <Calendar /> Bu ay
            </Wbtn>
            <Link href={`/clubs/${id}/announcements`}>
              <Wbtn size="sm" variant="primary">
                <Plus /> Yeni duyuru
              </Wbtn>
            </Link>
          </>
        }
      />
      <div className="content">
        <div style={{ marginBottom: 24, display: 'flex', alignItems: 'center', gap: 16 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 16,
              overflow: 'hidden',
              background: club?.logoUrl ? 'var(--bg-muted)' : 'var(--yeditepe-blue)',
              display: 'grid',
              placeItems: 'center',
              color: 'white',
              fontWeight: 800,
              fontSize: 28,
              flexShrink: 0,
              border: '1px solid var(--border)',
            }}
          >
            {club?.logoUrl ? (
              <img src={absUrl(club.logoUrl)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <span>{(club?.name ?? 'C')[0]}</span>
            )}
          </div>
          <div>
            <div style={{ font: '600 13px/1 var(--font-body)', color: 'var(--text-tertiary)', marginBottom: 6 }}>
              Hoş geldin 👋
            </div>
            <h2 style={{ font: '800 24px/1.2 var(--font-display)', margin: 0, letterSpacing: '-0.02em' }}>
              {club?.name ?? '—'} · Bahar 2026
            </h2>
          </div>
        </div>

        <div
          className="grid gap-4"
          style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: 24 }}
        >
          <Stat primary label="Toplam üye" value={stats?.memberCount ?? 0} delta={<>↑ son dönem</>} />
          <Stat label="Bu ay etkinlik" value={events.length} delta="↑ yaklaşan" />
          <Stat label="Toplam katılım" value={totalAttendance} delta="↑ kayıt sayısı" />
          <Stat label="Duyuru" value={stats?.announcementCount ?? announcements.length} delta="aktif" />
        </div>

        <div className="grid gap-4" style={{ gridTemplateColumns: '1.5fr 1fr', marginBottom: 24 }}>
          {/* Member growth — static bars; backend gap #2 */}
          <Panel>
            <PanelHeader
              title="Üye büyümesi"
              subtitle="Son 12 ay · Kümülatif üye sayısı (örnek)"
              actions={
                <>
                  <Wbtn size="sm" variant="primary">
                    Ay
                  </Wbtn>
                  <Wbtn size="sm">Hafta</Wbtn>
                  <Wbtn size="sm">Yıl</Wbtn>
                </>
              }
            />
            <GrowthChart base={stats?.memberCount ?? 100} />
          </Panel>

          <Panel>
            <PanelHeader title="Hızlı işlemler" />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <QuickAction href={`/clubs/${id}/announcements`} color="var(--yeditepe-blue)" title="Duyuru yayınla" desc="Anında push bildirimi" icon={<Megaphone />} />
              <QuickAction href={`/clubs/${id}/events`} color="#A78BFA" title="Etkinlik oluştur" desc="Kayıt formu + QR" icon={<Calendar />} />
              <QuickAction href={`/clubs/${id}/gallery`} color="#FF7AB6" title="Galeri yükle" desc="Toplu fotoğraf" icon={<Image />} />
              <QuickAction href={`/clubs/${id}/members`} color="#2DD4BF" title="Üyeleri yönet" desc={stats?.pendingRequests ? `${stats.pendingRequests} başvuru` : 'Roller & onay'} icon={<Users />} />
            </div>

            <div className="panel-header" style={{ marginTop: 24 }}>
              <h2>Yaklaşan etkinlikler</h2>
              <Link href={`/clubs/${id}/events`} style={{ fontSize: 12, color: 'var(--yeditepe-blue)', fontWeight: 700, textDecoration: 'none' }}>
                Tümü →
              </Link>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {upcoming.length === 0 && (
                <div style={{ color: 'var(--text-tertiary)', fontSize: 13, padding: '12px 0' }}>
                  Yaklaşan etkinlik yok.
                </div>
              )}
              {upcoming.map((e) => {
                const d = new Date(e.date);
                return (
                  <div
                    key={e.id}
                    style={{
                      display: 'flex',
                      gap: 12,
                      alignItems: 'center',
                      padding: 12,
                      borderRadius: 12,
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ width: 48, textAlign: 'center', flexShrink: 0 }}>
                      <div style={{ font: '800 20px/1 var(--font-display)', letterSpacing: '-0.02em' }}>
                        {format(d, 'd')}
                      </div>
                      <div
                        style={{
                          fontSize: 9,
                          fontWeight: 800,
                          color: 'var(--text-tertiary)',
                          textTransform: 'uppercase',
                          letterSpacing: '0.08em',
                          marginTop: 3,
                        }}
                      >
                        {format(d, 'MMM', { locale: tr })}
                      </div>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <h4 style={{ margin: '0 0 3px', font: '700 13px/1.2 var(--font-display)' }}>{e.title}</h4>
                      <div style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 600 }}>
                        {(e.registrationCount ?? 0)}/{e.maxParticipants} · {e.location}
                      </div>
                    </div>
                    <Tag kind={(e.registrationCount ?? 0) >= e.maxParticipants ? 'warn' : 'success'}>
                      {(e.registrationCount ?? 0) >= e.maxParticipants ? 'Dolu' : 'Açık'}
                    </Tag>
                  </div>
                );
              })}
            </div>
          </Panel>
        </div>

        <Panel>
          <PanelHeader title="Son aktivite" actions={<Link href={`/clubs/${id}/events`}><Wbtn size="sm">Tümü →</Wbtn></Link>} />
          <ActivityList announcements={announcements.slice(0, 4)} events={events.slice(0, 2)} />
        </Panel>
      </div>
    </>
  );
}

function GrowthChart({ base }: { base: number }) {
  const months = ['May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara', 'Oca', 'Şub', 'Mar', 'Nis'];
  const bars: number[] = [];
  const end = Math.max(base, 60);
  const start = Math.max(Math.floor(end * 0.38), 20);
  for (let i = 0; i < 12; i++) {
    const t = i / 11;
    const jitter = (Math.sin(i * 1.3) + 1) * 0.08;
    bars.push(Math.round(start + (end - start) * (t + jitter)));
  }
  const maxVal = Math.max(...bars) * 1.1;
  return (
    <div style={{ marginTop: 12 }}>
      <div style={{ display: 'flex', gap: 20, fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600, marginBottom: 8 }}>
        <span>
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: 3,
              marginRight: 6,
              display: 'inline-block',
              verticalAlign: 'middle',
              background: 'var(--yeditepe-blue)',
            }}
          />
          Üye sayısı
        </span>
      </div>
      <div style={{ height: 220, position: 'relative', marginTop: 12 }}>
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 32,
            display: 'flex',
            flexDirection: 'column-reverse',
            justifyContent: 'space-between',
            fontSize: 10,
            color: 'var(--text-tertiary)',
            fontWeight: 600,
          }}
        >
          <div>0</div>
          <div>{Math.round(maxVal / 3)}</div>
          <div>{Math.round((maxVal * 2) / 3)}</div>
          <div>{Math.round(maxVal)}</div>
        </div>
        <div
          style={{
            position: 'absolute',
            left: 28,
            right: 0,
            top: 0,
            bottom: 32,
            display: 'flex',
            flexDirection: 'column-reverse',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ borderTop: '1px dashed var(--border)' }} />
          <div style={{ borderTop: '1px dashed var(--border)' }} />
          <div style={{ borderTop: '1px dashed var(--border)' }} />
          <div style={{ borderTop: '1px dashed var(--border)' }} />
        </div>
        {bars.map((v, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              bottom: 32,
              left: 40 + i * 45,
              width: 24,
              height: (v / maxVal) * 180,
              borderRadius: '6px 6px 0 0',
              background: 'linear-gradient(180deg, var(--yeditepe-blue), var(--yeditepe-blue-light))',
            }}
          />
        ))}
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 40,
            right: 10,
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 10,
            color: 'var(--text-tertiary)',
            fontWeight: 600,
          }}
        >
          {months.map((m) => (
            <span key={m}>{m}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

function QuickAction({
  href,
  color,
  title,
  desc,
  icon,
}: {
  href: string;
  color: string;
  title: string;
  desc: string;
  icon: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      style={{
        padding: '16px 14px',
        background: 'var(--bg-subtle)',
        borderRadius: 12,
        border: '1px solid var(--border)',
        textDecoration: 'none',
        color: 'inherit',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        transition: 'border-color .12s, background .12s',
      }}
    >
      <div
        style={{
          width: 32,
          height: 32,
          borderRadius: 8,
          display: 'grid',
          placeItems: 'center',
          color: 'white',
          background: color,
        }}
      >
        {icon}
      </div>
      <div>
        <h4 style={{ margin: 0, font: '700 13px/1.2 var(--font-display)' }}>{title}</h4>
        <p style={{ margin: 0, fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 600 }}>{desc}</p>
      </div>
    </Link>
  );
}

function ActivityList({ announcements, events }: { announcements: Ann[]; events: Evt[] }) {
  const rows: { icon: React.ReactNode; bg: string; html: React.ReactNode; time: string; photoUrl?: string }[] = [];
  announcements.forEach((a) =>
    rows.push({
      icon: <Megaphone />,
      bg: 'var(--accent-coral)',
      html: (
        <>
          <b>{a.title}</b> duyurusu yayımlandı
        </>
      ),
      time: formatRelative(a.publishedAt),
      photoUrl: a.photoUrl,
    })
  );
  events.forEach((e) =>
    rows.push({
      icon: <Calendar />,
      bg: '#A78BFA',
      html: (
        <>
          <b>{e.title}</b> etkinliğinde {e.registrationCount ?? 0} kayıt
        </>
      ),
      time: formatRelative(e.date),
    })
  );
  if (rows.length === 0) {
    return (
      <div style={{ color: 'var(--text-tertiary)', fontSize: 13, padding: '12px 0' }}>
        Henüz aktivite yok.
      </div>
    );
  }
  return (
    <>
      {rows.map((r, i) => (
        <div
          key={i}
          style={{
            display: 'flex',
            gap: 12,
            padding: '14px 0',
            borderBottom: i === rows.length - 1 ? 'none' : '1px solid var(--border)',
            alignItems: 'flex-start',
          }}
        >
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              display: 'grid',
              placeItems: 'center',
              color: 'white',
              flexShrink: 0,
              background: r.bg,
            }}
          >
            {r.icon}
          </div>
          <div style={{ flex: 1, fontSize: 13, lineHeight: 1.45, minWidth: 0 }}>
            <div>{r.html}</div>
            <div style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 600, marginTop: 3 }}>
              {r.time}
            </div>
          </div>
          {r.photoUrl && (
            <img
              src={absUrl(r.photoUrl)}
              alt=""
              style={{ width: 64, height: 64, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }}
            />
          )}
        </div>
      ))}
    </>
  );
}

