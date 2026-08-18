'use client';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'default' | 'primary' | 'danger';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: 'sm' | 'md';
  children: ReactNode;
};

export function Wbtn({ variant = 'default', size = 'md', className, children, ...rest }: Props) {
  const cls = [
    'wbtn',
    variant === 'primary' ? 'primary' : '',
    variant === 'danger' ? 'danger' : '',
    size === 'sm' ? 'wbtn-sm' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <button className={cls} {...rest}>
      {children}
    </button>
  );
}
