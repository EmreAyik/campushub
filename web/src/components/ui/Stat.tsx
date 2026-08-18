import type { ReactNode } from 'react';

export function Stat({
  label,
  value,
  delta,
  deltaDown,
  primary,
  children,
}: {
  label: ReactNode;
  value: ReactNode;
  delta?: ReactNode;
  deltaDown?: boolean;
  primary?: boolean;
  children?: ReactNode;
}) {
  return (
    <div
      className={`stat${primary ? ' stat-primary' : ''}`}
      style={
        primary
          ? {
              background: 'linear-gradient(135deg, #0B3D91, #1E5FD6)',
              color: 'white',
              borderColor: 'transparent',
              position: 'relative',
              overflow: 'hidden',
            }
          : undefined
      }
    >
      <div className="stat-label" style={primary ? { color: 'rgba(255,255,255,.75)' } : undefined}>
        {label}
      </div>
      <div className="stat-value">{value}</div>
      {delta && (
        <div className={`stat-delta ${deltaDown ? 'down' : ''}`} style={primary ? { color: '#FFCB3D' } : undefined}>
          {delta}
        </div>
      )}
      {children}
    </div>
  );
}
