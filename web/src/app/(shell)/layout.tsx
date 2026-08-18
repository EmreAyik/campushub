'use client';
import { usePathname } from 'next/navigation';
import Sidebar from '@/components/shell/Sidebar';
import AuthGate from '@/components/shell/AuthGate';

export default function ShellLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const clubIdMatch = pathname?.match(/^\/clubs\/([^/]+)/);
  const clubId = clubIdMatch ? clubIdMatch[1] : undefined;

  return (
    <AuthGate>
      <div className="app">
        <Sidebar clubId={clubId} />
        <div className="main">{children}</div>
      </div>
    </AuthGate>
  );
}
