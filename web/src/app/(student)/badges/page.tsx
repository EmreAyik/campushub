'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';

type Badge = { id: string; name: string; description?: string; emoji?: string; iconUrl?: string; requiredEventCount?: number; requiredPoints?: number };
type UserBadge = { id: string; badge: Badge; earnedAt: string };

export default function StudentBadgesPage() {
  const [all, setAll] = useState<Badge[]>([]);
  const [mine, setMine] = useState<UserBadge[]>([]);

  useEffect(() => {
    Promise.all([
      api.get('/badges').then((r) => r.data).catch(() => []),
      api.get('/badges/my').then((r) => r.data).catch(() => []),
    ]).then(([a, m]) => {
      setAll(a);
      setMine(m);
    });
  }, []);

  const earnedIds = new Set(mine.map((m) => m.badge.id));
  const locked = all.filter((b) => !earnedIds.has(b.id));
  const pct = all.length ? Math.round((mine.length / all.length) * 100) : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <h1 style={{ font: '800 30px/1.1 var(--font-display)', letterSpacing: '-0.03em', margin: 0 }}>Rozetler</h1>

      {/* Progress hero */}
      <div
        style={{
          background: 'linear-gradient(135deg, var(--yeditepe-blue), var(--yeditepe-blue-light))',
          borderRadius: 24,
          padding: 32,
          color: 'white',
          textAlign: 'center',
        }}
      >
        <div style={{ fontSize: 60, marginBottom: 8 }}>🏆</div>
        <div style={{ font: '800 44px/1 var(--font-display)', letterSpacing: '-0.04em' }}>%{pct}</div>
        <div style={{ opacity: 0.88, fontSize: 14, marginTop: 6 }}>
          {mine.length} / {all.length} rozet kazanıldı
        </div>
        <div style={{ marginTop: 20, height: 8, background: 'rgba(255,255,255,0.18)', borderRadius: 999, overflow: 'hidden', maxWidth: 400, margin: '20px auto 0' }}>
          <div style={{ width: `${pct}%`, height: '100%', background: 'var(--accent-sunshine)' }} />
        </div>
      </div>

      {mine.length > 0 && (
        <section>
          <h2 style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-tertiary)', letterSpacing: '0.08em', textTransform: 'uppercase', margin: '0 0 12px' }}>
            Kazanılan rozetler
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 12 }}>
            {mine.map((m) => (
              <div
                key={m.id}
                style={{
                  background: 'var(--surface)',
                  border: '1px solid var(--success)',
                  borderRadius: 16,
                  padding: 18,
                  textAlign: 'center',
                  position: 'relative',
                }}
              >
                <div style={{ fontSize: 44 }}>{m.badge.emoji ?? '🏆'}</div>
                <div style={{ fontSize: 13, fontWeight: 700, marginTop: 8 }}>{m.badge.name}</div>
                {m.badge.description && (
                  <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginTop: 4 }}>{m.badge.description}</div>
                )}
                <div
                  style={{
                    position: 'absolute',
                    top: -8,
                    right: -8,
                    width: 24,
                    height: 24,
                    borderRadius: 999,
                    background: 'var(--success)',
                    color: 'white',
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: 12,
                    fontWeight: 800,
                  }}
                >
                  ✓
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {locked.length > 0 && (
        <section>
          <h2 style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-tertiary)', letterSpacing: '0.08em', textTransform: 'uppercase', margin: '0 0 12px' }}>
            Kilitli
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 12 }}>
            {locked.map((b) => (
              <div
                key={b.id}
                style={{
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 16,
                  padding: 18,
                  textAlign: 'center',
                  opacity: 0.55,
                }}
              >
                <div style={{ fontSize: 44 }}>{b.emoji ?? '🔒'}</div>
                <div style={{ fontSize: 13, fontWeight: 700, marginTop: 8 }}>{b.name}</div>
                {b.description && (
                  <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginTop: 4 }}>{b.description}</div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {all.length === 0 && (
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
          Henüz rozet tanımı yok.
        </div>
      )}
    </div>
  );
}
