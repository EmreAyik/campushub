'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import { Clock, MapPin, Users, Calendar } from '@/components/shell/icons';
import { Avatar } from '@/components/ui/Avatar';
import { format, isSameDay } from 'date-fns';
import { tr } from 'date-fns/locale';

type Evt = {
  id: string;
  title: string;
  location: string;
  date: string;
  capacity: number;
  registrationCount?: number;
  club?: { id: string; name: string; logoUrl?: string | null; logoPhoto?: string | null };
};

const CATS = ['Tümü', 'Bugün', 'Bu hafta'];
const CARD_COLORS = ['#0B3D91', '#A78BFA', '#2DD4BF', '#FF7AB6', '#FFCB3D', '#FF5B5B'];

export default function StudentEventsPage() {
  const [events, setEvents] = useState<Evt[]>([]);
  const [cat, setCat] = useState('Tümü');

  useEffect(() => {
    api.get('/events/upcoming').then((r) => setEvents(r.data)).catch(() => setEvents([]));
  }, []);

  const filtered = events.filter((e) => {
    const d = new Date(e.date);
    if (cat === 'Bugün') return isSameDay(d, new Date());
    if (cat === 'Bu hafta') {
      const diff = (d.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
      return diff >= 0 && diff <= 7;
    }
    return true;
  });

  const grouped: Record<string, Evt[]> = {};
  filtered.forEach((e) => {
    const key = format(new Date(e.date), 'd MMMM yyyy · EEEE', { locale: tr });
    (grouped[key] ||= []).push(e);
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <h1 style={{ font: '800 30px/1.1 var(--font-display)', letterSpacing: '-0.03em', margin: 0 }}>Etkinlikler</h1>
        <div style={{ fontSize: 13, color: 'var(--text-tertiary)', fontWeight: 600 }}>{filtered.length} etkinlik</div>
      </div>

      <div style={{ display: 'flex', gap: 8 }}>
        {CATS.map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            style={{
              padding: '8px 14px',
              borderRadius: 999,
              border: 'none',
              background: cat === c ? 'var(--yeditepe-blue)' : 'var(--bg-muted)',
              color: cat === c ? 'white' : 'var(--text-secondary)',
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {c}
          </button>
        ))}
      </div>

      {Object.keys(grouped).length === 0 ? (
        <div
          style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 16,
            padding: 40,
            textAlign: 'center',
            color: 'var(--text-tertiary)',
          }}
        >
          <Calendar className="w-8 h-8" style={{ margin: '0 auto 8px', opacity: 0.4 }} />
          Etkinlik bulunamadı.
        </div>
      ) : (
        Object.entries(grouped).map(([date, list]) => (
          <section key={date}>
            <div
              style={{
                fontSize: 12,
                fontWeight: 800,
                color: 'var(--text-tertiary)',
                letterSpacing: '0.07em',
                textTransform: 'uppercase',
                marginBottom: 10,
              }}
            >
              {date}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {list.map((e, i) => {
                const d = new Date(e.date);
                const color = CARD_COLORS[i % CARD_COLORS.length];
                const reg = e.registrationCount ?? 0;
                const pct = e.capacity ? Math.min(100, Math.round((reg / e.capacity) * 100)) : 0;
                return (
                  <Link
                    key={e.id}
                    href={`/events/${e.id}`}
                    style={{
                      display: 'flex',
                      gap: 14,
                      background: 'var(--surface)',
                      border: '1px solid var(--border)',
                      borderRadius: 16,
                      padding: 14,
                      textDecoration: 'none',
                      color: 'inherit',
                    }}
                  >
                    <div
                      style={{
                        width: 60,
                        borderRadius: 12,
                        padding: 10,
                        textAlign: 'center',
                        background: `color-mix(in oklab, ${color} 12%, transparent)`,
                        border: `1px solid color-mix(in oklab, ${color} 22%, transparent)`,
                        flexShrink: 0,
                      }}
                    >
                      <div style={{ font: '800 22px/1 var(--font-display)', color, letterSpacing: '-0.02em' }}>{format(d, 'd')}</div>
                      <div style={{ fontSize: 10, fontWeight: 800, color, letterSpacing: '0.08em', marginTop: 3, textTransform: 'uppercase' }}>
                        {format(d, 'MMM', { locale: tr })}
                      </div>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <h3 style={{ font: '700 15px/1.3 var(--font-display)', margin: '0 0 6px' }}>{e.title}</h3>
                      {e.club && (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '3px 8px 3px 4px',
                            borderRadius: 999,
                            fontSize: 10,
                            fontWeight: 700,
                            background: `color-mix(in oklab, ${color} 14%, transparent)`,
                            color,
                            marginBottom: 6,
                          }}
                        >
                          <Avatar
                            src={e.club.logoUrl ?? e.club.logoPhoto}
                            name={e.club.name}
                            size={18}
                            bg={color}
                            color="white"
                          />
                          {e.club.name}
                        </span>
                      )}
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: 12, color: 'var(--text-tertiary)', fontWeight: 600, marginTop: 4 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Clock className="w-3.5 h-3.5" /> {format(d, 'HH:mm')}
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <MapPin className="w-3.5 h-3.5" /> {e.location}
                        </span>
                      </div>
                      <div style={{ marginTop: 8, height: 6, background: 'var(--bg-muted)', borderRadius: 999, overflow: 'hidden' }}>
                        <div style={{ width: `${pct}%`, height: '100%', background: color }} />
                      </div>
                      <div style={{ display: 'flex', gap: 4, alignItems: 'center', marginTop: 4, fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 600 }}>
                        <Users className="w-3 h-3" />
                        <span>{reg}/{e.capacity} · %{pct}</span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
