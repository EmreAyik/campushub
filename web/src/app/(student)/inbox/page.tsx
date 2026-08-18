'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import { Bell, Calendar, Heart } from '@/components/shell/icons';
import { absUrl } from '@/lib/media';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

/**
 * Notifications endpoint'i henüz backend'de yok (BACKEND_GAPS #1).
 * Geçici: Duyuru feed'ini bildirim gibi listele.
 */

type Ann = {
  id: string;
  title: string;
  body: string;
  category: 'URGENT' | 'EVENT' | 'GENERAL';
  publishedAt: string;
  photoUrl?: string;
  club?: { id: string; name: string };
};

export default function InboxPage() {
  const [items, setItems] = useState<Ann[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/announcements/feed')
      .then((r) => setItems(r.data))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <h1 style={{ font: '800 30px/1.1 var(--font-display)', letterSpacing: '-0.03em', margin: 0 }}>Bildirimler</h1>

      {loading ? (
        <div style={{ color: 'var(--text-tertiary)', padding: 40, textAlign: 'center' }}>Yükleniyor…</div>
      ) : items.length === 0 ? (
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
          <Bell className="w-10 h-10" style={{ margin: '0 auto 10px', opacity: 0.4 }} />
          <div>Henüz bildirim yok.</div>
        </div>
      ) : (
        items.map((a) => {
          const color =
            a.category === 'URGENT'
              ? 'var(--accent-coral)'
              : a.category === 'EVENT'
              ? 'var(--accent-teal)'
              : 'var(--yeditepe-blue)';
          const Icon = a.category === 'EVENT' ? Calendar : a.category === 'URGENT' ? Heart : Bell;
          return (
            <div
              key={a.id}
              style={{
                display: 'flex',
                gap: 12,
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 14,
                padding: 14,
              }}
            >
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  background: `color-mix(in oklab, ${color} 14%, transparent)`,
                  color,
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                <Icon className="w-5 h-5" />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color, letterSpacing: '0.04em' }}>
                  {a.club?.name ?? 'Kulüp'} · {format(new Date(a.publishedAt), 'd MMM · HH:mm', { locale: tr })}
                </div>
                <div style={{ fontSize: 14, fontWeight: 700, marginTop: 4 }}>{a.title}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4, lineHeight: 1.5 }}>
                  {a.body.length > 160 ? `${a.body.slice(0, 160)}…` : a.body}
                </div>
                {a.photoUrl && (
                  <img
                    src={absUrl(a.photoUrl)}
                    alt=""
                    style={{ width: '100%', borderRadius: 10, marginTop: 10, objectFit: 'cover', maxHeight: 260, display: 'block' }}
                  />
                )}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
