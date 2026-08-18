'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import { Sparkles } from '@/components/shell/icons';
import { Avatar } from '@/components/ui/Avatar';

type Rec = {
  club: { id: string; name: string; category?: string; description?: string; logoUrl?: string | null; logoPhoto?: string | null };
  score?: number;
  reason?: string;
};

const CLUB_COLORS = ['#A78BFA', '#FF7AB6', '#2DD4BF', '#FFCB3D', '#FF5B5B', '#0B3D91', '#1E5FD6'];

export default function AIRecommendationsPage() {
  const [recs, setRecs] = useState<Rec[]>([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/ai-recommendations')
      .then((r) => {
        setRecs(r.data.recommendations ?? r.data ?? []);
        setMessage(r.data.message ?? '');
      })
      .catch(() => setRecs([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Hero */}
      <div
        style={{
          background: 'linear-gradient(135deg, var(--accent-lavender) 0%, var(--accent-pink) 100%)',
          borderRadius: 24,
          padding: 28,
          color: 'white',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: 52,
            height: 52,
            borderRadius: 16,
            background: 'rgba(255,255,255,0.25)',
            display: 'grid',
            placeItems: 'center',
            marginBottom: 14,
          }}
        >
          <Sparkles />
        </div>
        <h1 style={{ font: '800 28px/1.1 var(--font-display)', letterSpacing: '-0.03em', margin: 0 }}>
          Sana özel öneriler
        </h1>
        <p style={{ fontSize: 14, opacity: 0.9, margin: '6px 0 0', maxWidth: 640 }}>
          {message || 'İlgi alanlarına ve katıldığın kulüplere göre hazırlandı'}
        </p>
      </div>

      {loading ? (
        <div style={{ color: 'var(--text-tertiary)', padding: 40, textAlign: 'center' }}>Yükleniyor…</div>
      ) : recs.length === 0 ? (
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
          Henüz öneri yok. Birkaç kulübe katılıp puan topladığında AI senin için öneriler hazırlayacak.
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          {recs.map((r, i) => (
            <Link
              key={r.club.id}
              href={`/discover/${r.club.id}`}
              style={{
                display: 'flex',
                gap: 14,
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 20,
                padding: 16,
                textDecoration: 'none',
                color: 'inherit',
              }}
            >
              <Avatar
                src={r.club.logoUrl ?? r.club.logoPhoto}
                name={r.club.name}
                size={56}
                shape="rounded"
                cornerRadius={16}
                bg={CLUB_COLORS[i % CLUB_COLORS.length]}
                color="white"
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ font: '800 16px/1.2 var(--font-display)', letterSpacing: '-0.01em' }}>{r.club.name}</div>
                {r.club.category && (
                  <div style={{ fontSize: 12, color: 'var(--text-tertiary)', fontWeight: 600, marginTop: 2 }}>
                    {r.club.category}
                  </div>
                )}
                {r.reason && (
                  <div
                    style={{
                      marginTop: 10,
                      padding: '10px 12px',
                      background: `color-mix(in oklab, var(--accent-lavender) 10%, transparent)`,
                      borderRadius: 10,
                      borderLeft: '3px solid var(--accent-lavender)',
                    }}
                  >
                    <div style={{ color: 'var(--accent-lavender)', fontSize: 11, fontWeight: 800, letterSpacing: '0.05em' }}>
                      ✨ NEDEN
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--text)', marginTop: 4, lineHeight: 1.5 }}>{r.reason}</div>
                  </div>
                )}
              </div>
              {r.score !== undefined && (
                <div
                  style={{
                    alignSelf: 'center',
                    padding: '10px 14px',
                    background: 'color-mix(in oklab, var(--accent-lavender) 15%, transparent)',
                    borderRadius: 12,
                    textAlign: 'center',
                    flexShrink: 0,
                  }}
                >
                  <div style={{ font: '800 18px/1 var(--font-display)', color: 'var(--accent-lavender)' }}>
                    {Math.round(r.score * 100)}%
                  </div>
                  <div style={{ fontSize: 9, fontWeight: 800, color: 'var(--accent-lavender)', letterSpacing: '0.05em', marginTop: 3 }}>
                    UYUM
                  </div>
                </div>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
