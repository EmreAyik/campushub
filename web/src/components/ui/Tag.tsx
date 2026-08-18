import type { ReactNode } from 'react';

type Kind = 'default' | 'success' | 'warn' | 'danger' | 'brand';

export function Tag({ kind = 'default', children }: { kind?: Kind; children: ReactNode }) {
  const cls = ['tag', kind !== 'default' ? kind : ''].filter(Boolean).join(' ');
  return <span className={cls}>{children}</span>;
}
