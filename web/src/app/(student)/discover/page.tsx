'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import { absUrl } from '@/lib/media';
import { Search } from '@/components/shell/icons';

type Club = { id: string; name: string; description?: string; category: string; logoUrl?: string; memberCount?: number };

const DEFAULT_CATS = ['Tümü', 'Teknoloji', 'Sanat', 'Spor', 'İş Dünyası', 'Akademik'];
const CLUB_COLORS = ['#0B3D91', '#A78BFA', '#2DD4BF', '#FF7AB6', '#FFCB3D', '#C6F24E', '#FF5B5B', '#1E5FD6'];

export default function DiscoverPage() {
  const [clubs, setClubs] = useState<Club[]>([]);
  const [categories, setCategories] = useState<string[]>(DEFAULT_CATS);
  const [cat, setCat] = useState('Tümü');
  const [q, setQ] = useState('');

  const load = async () => {
    const params: Record<string, string> = {};
    if (cat !== 'Tümü') params.category = cat;
    if (q.trim()) params.search = q.trim();
    try {
      const { data } = await api.get('/clubs', { params });
      setClubs(data);
    } catch {
      setClubs([]);
    }
  };

  useEffect(() => {
    load();
  }, [cat]);

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    api.get('/clubs/categories').then((r) => {
      const list = Array.isArray(r.data) ? r.data : [];
      if (list.length) setCategories(['Tümü', ...list]);
    }).catch(() => {});
  }, []);

  const featured = clubs[0];
  const rest = clubs.slice(1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <h1 style={{ font: '800 30px/1.1 var(--font-display)', letterSpacing: '-0.03em', margin: 0 }}>Keşfet</h1>
        <div style={{ fontSize: 13, color: 'var(--text-tertiary)', fontWeight: 600 }}>{clubs.length} kulüp</div>
      </div>

      {/* Search */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '12px 14px',
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 14,
        }}
      >
        <Search className="w-5 h-5" style={{ color: 'var(--text-tertiary)' }} />
        <input
          placeholder="Kulüp ara…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          style={{ flex: 1, border: 'none', background: 'transparent', outline: 'none', fontSize: 14, color: 'var(--text)' }}
        />
      </div>

      {/* Category chips */}
      <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
        {categories.map((c) => {
          const active = cat === c;
          return (
            <button
              key={c}
              onClick={() => setCat(c)}
              style={{
                flexShrink: 0,
                padding: '8px 14px',
                borderRadius: 999,
                border: 'none',
                background: active ? 'var(--yeditepe-blue)' : 'var(--bg-muted)',
                color: active ? 'white' : 'var(--text-secondary)',
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {c}
            </button>
          );
        })}
      </div>

      {/* Featured */}
      {featured && (
        <Link
          href={`/discover/${featured.id}`}
          style={{
            display: 'block',
            textDecoration: 'none',
            color: 'white',
            background: `linear-gradient(135deg, ${CLUB_COLORS[0]}, ${CLUB_COLORS[3]})`,
            borderRadius: 20,
            padding: 24,
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              background: 'rgba(255,255,255,0.2)',
              padding: '4px 10px',
              borderRadius: 999,
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: '0.08em',
              display: 'inline-block',
              marginBottom: 12,
            }}
          >
            ÖNE ÇIKAN
          </div>
          <h2 style={{ font: '800 26px/1.1 var(--font-display)', letterSpacing: '-0.02em', margin: 0 }}>{featured.name}</h2>
          <p style={{ fontSize: 14, opacity: 0.9, margin: '8px 0 0', maxWidth: 520 }}>
            {featured.description || 'Kulüp hakkında detayları keşfet'}
          </p>
          <div style={{ display: 'flex', gap: 16, marginTop: 14, fontSize: 13, fontWeight: 700, opacity: 0.9 }}>
            <span>👥 {featured.memberCount ?? '—'} üye</span>
            <span>• {featured.category}</span>
          </div>
        </Link>
      )}

      {/* Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 14 }}>
        {rest.length === 0 && !featured && (
          <div
            style={{
              gridColumn: '1 / -1',
              padding: 40,
              textAlign: 'center',
              color: 'var(--text-tertiary)',
              fontSize: 13,
            }}
          >
            Kulüp bulunamadı.
          </div>
        )}
        {rest.map((c, i) => (
          <Link
            key={c.id}
            href={`/discover/${c.id}`}
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 20,
              padding: 16,
              textDecoration: 'none',
              color: 'inherit',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 16,
                background: CLUB_COLORS[(i + 1) % CLUB_COLORS.length],
                color: 'white',
                display: 'grid',
                placeItems: 'center',
                fontWeight: 800,
                fontSize: 22,
                overflow: 'hidden',
              }}
            >
              {c.logoUrl ? (
                <img src={absUrl(c.logoUrl)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                c.name[0]
              )}
            </div>
            <div>
              <div style={{ font: '700 15px/1.2 var(--font-display)', letterSpacing: '-0.01em' }}>{c.name}</div>
              <div style={{ fontSize: 12, color: 'var(--text-tertiary)', fontWeight: 600, marginTop: 4 }}>
                {c.memberCount ?? 0} üye
              </div>
            </div>
            <div
              style={{
                alignSelf: 'flex-start',
                background: 'var(--bg-subtle)',
                padding: '3px 8px',
                borderRadius: 999,
                fontSize: 10,
                fontWeight: 700,
                color: 'var(--text-secondary)',
              }}
            >
              {c.category?.toUpperCase() || 'KULÜP'}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
