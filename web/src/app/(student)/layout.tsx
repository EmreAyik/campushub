'use client';
import AuthGate from '@/components/shell/AuthGate';
import StudentShell from '@/components/shell/StudentShell';

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate>
      <StudentShell>{children}</StudentShell>
    </AuthGate>
  );
}
