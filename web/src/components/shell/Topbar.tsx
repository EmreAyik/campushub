'use client';
import { useEffect, useRef, useState } from 'react';
import { Search, Bell } from './icons';

type Props = {
  title: string;
  actions?: React.ReactNode;
};

export default function Topbar({ title, actions }: Props) {
  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) setBellOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  return (
    <header className="topbar">
      <h1>{title}</h1>
      <div className="topbar-right">
        <div
          style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '8px 12px',
            background: 'var(--bg-subtle)',
            borderRadius: 10,
            width: 280,
          }}
        >
          <span style={{ color: 'var(--text-tertiary)', display: 'flex' }}>
            <Search />
          </span>
          <input
            placeholder="Ara..."
            style={{
              border: 'none',
              background: 'transparent',
              outline: 'none',
              fontSize: 13,
              width: '100%',
              fontFamily: 'inherit',
              color: 'var(--text)',
            }}
          />
          <kbd
            style={{
              fontSize: 10,
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              padding: '2px 5px',
              borderRadius: 4,
              color: 'var(--text-tertiary)',
              fontWeight: 600,
            }}
          >
            ⌘K
          </kbd>
        </div>
        <div ref={bellRef} style={{ position: 'relative' }}>
          <button
            className="wbtn wbtn-sm"
            style={{ padding: 8, position: 'relative' }}
            onClick={() => setBellOpen((v) => !v)}
            aria-label="Bildirimler"
          >
            <Bell />
          </button>
          {bellOpen && (
            <div
              style={{
                position: 'absolute',
                right: 0,
                top: '110%',
                width: 320,
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 14,
                padding: 16,
                zIndex: 100,
                boxShadow: '0 8px 32px rgba(0,0,0,.14)',
              }}
            >
              <div style={{ font: '800 14px/1 var(--font-display)', marginBottom: 6 }}>Bildirimler</div>
              <div style={{ fontSize: 12, color: 'var(--text-tertiary)', fontWeight: 600, marginBottom: 12 }}>
                Yeni bildirim yok
              </div>
              <div style={{ color: 'var(--text-secondary)', fontSize: 13, padding: '16px 0', textAlign: 'center' }}>
                Tüm bildirimler okundu ✓
              </div>
            </div>
          )}
        </div>
        {actions}
      </div>
    </header>
  );
}
