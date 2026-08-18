'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { Avatar } from '@/components/ui/Avatar';
import {
  HomeIcon, Megaphone, Calendar, Users, Image, Shield, Settings, Layers, Chart, Logout, MessageCircle, TagIcon,
} from './icons';

type NavItem = {
  id: string;
  label: string;
  href: string;
  icon: React.ReactNode;
  badge?: string | number;
};
type NavSection = { section: string; items: NavItem[] };

export default function Sidebar({ clubId }: { clubId?: string }) {
  const { user, club, logout } = useAuth();
  const pathname = usePathname();
  const isAdmin = user?.role === 'SUPER_ADMIN';
  const isClub = user?.role === 'CLUB_ADMIN';

  const sections: NavSection[] = isAdmin && clubId
    ? [
        {
          section: 'Kulüp yönetimi',
          items: [
            { id: 'overview', label: 'Genel bakış', href: `/clubs/${clubId}/overview`, icon: <HomeIcon className="ic" /> },
            { id: 'announce', label: 'Duyurular', href: `/clubs/${clubId}/announcements`, icon: <Megaphone className="ic" /> },
            { id: 'events', label: 'Etkinlikler', href: `/clubs/${clubId}/events`, icon: <Calendar className="ic" /> },
            { id: 'members', label: 'Üyeler', href: `/clubs/${clubId}/members`, icon: <Users className="ic" /> },
            { id: 'roles', label: 'Roller', href: `/clubs/${clubId}/roles`, icon: <TagIcon className="ic" /> },
            { id: 'messages', label: 'Mesajlar', href: `/clubs/${clubId}/messages`, icon: <MessageCircle className="ic" /> },
            { id: 'gallery', label: 'Galeri', href: `/clubs/${clubId}/gallery`, icon: <Image className="ic" /> },
            { id: 'moderation', label: 'Moderasyon', href: `/clubs/${clubId}/moderation`, icon: <Shield className="ic" /> },
            { id: 'settings', label: 'Kulüp ayarları', href: `/clubs/${clubId}/settings`, icon: <Settings className="ic" /> },
          ],
        },
        {
          section: 'Süper admin',
          items: [
            { id: 'back', label: '← Tüm kulüpler', href: '/admin/clubs', icon: <Layers className="ic" /> },
          ],
        },
      ]
    : isAdmin
    ? [
        {
          section: 'Platform',
          items: [
            { id: 'dashboard', label: 'Dashboard', href: '/admin', icon: <HomeIcon className="ic" /> },
            { id: 'clubs', label: 'Kulüpler', href: '/admin/clubs', icon: <Layers className="ic" /> },
            { id: 'users', label: 'Öğrenciler', href: '/admin/users', icon: <Users className="ic" /> },
          ],
        },
        {
          section: 'Analitik',
          items: [
            { id: 'analytics', label: 'Üniversite Raporu', href: '/admin/analytics', icon: <Chart className="ic" /> },
          ],
        },
      ]
    : clubId
    ? [
        {
          section: 'Kulüp yönetimi',
          items: [
            { id: 'overview', label: 'Genel bakış', href: `/clubs/${clubId}/overview`, icon: <HomeIcon className="ic" /> },
            { id: 'announce', label: 'Duyurular', href: `/clubs/${clubId}/announcements`, icon: <Megaphone className="ic" /> },
            { id: 'events', label: 'Etkinlikler', href: `/clubs/${clubId}/events`, icon: <Calendar className="ic" /> },
            { id: 'members', label: 'Üyeler', href: `/clubs/${clubId}/members`, icon: <Users className="ic" /> },
            { id: 'roles', label: 'Roller', href: `/clubs/${clubId}/roles`, icon: <TagIcon className="ic" /> },
            { id: 'messages', label: 'Mesajlar', href: `/clubs/${clubId}/messages`, icon: <MessageCircle className="ic" /> },
            { id: 'gallery', label: 'Galeri', href: `/clubs/${clubId}/gallery`, icon: <Image className="ic" /> },
            { id: 'moderation', label: 'Moderasyon', href: `/clubs/${clubId}/moderation`, icon: <Shield className="ic" /> },
          ],
        },
        {
          section: 'Ayarlar',
          items: [
            { id: 'settings', label: 'Kulüp ayarları', href: `/clubs/${clubId}/settings`, icon: <Settings className="ic" /> },
          ],
        },
      ]
    : [];

  const brand = isAdmin ? 'CampusHub' : club?.name ?? 'CampusHub';
  const sub = isAdmin ? 'Süper admin · Yeditepe' : 'Kulüp yöneticisi';
  const logoLetter = isAdmin ? 'Y' : (club?.name?.[0] ?? 'C').toUpperCase();
  const avatarBg = isAdmin ? '#A78BFA' : '#0B3D91';
  const avatarLetters = (isAdmin
    ? (user?.fullName ?? 'SA')
    : (user?.fullName ?? club?.name ?? 'CA')
  )
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  // Club admin'in kendi seçtiği logo (varsa) sidebar brand'inde de gözüksün.
  const brandLogoUrl = !isAdmin ? club?.logoUrl ?? null : null;

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        {brandLogoUrl ? (
          <Avatar
            src={brandLogoUrl}
            name={brand}
            size={34}
            shape="rounded"
            cornerRadius={10}
            bg="var(--yeditepe-blue)"
            color="white"
          />
        ) : (
          <div className="sidebar-brand-logo">{logoLetter}</div>
        )}
        <div>
          <div>{brand}</div>
          <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-tertiary)', marginTop: 2 }}>{sub}</div>
        </div>
      </div>

      {sections.map((g) => (
        <div key={g.section}>
          <div className="side-section">{g.section}</div>
          {g.items.map((it) => {
            const active = pathname === it.href || (it.href !== '/admin' && pathname?.startsWith(it.href));
            return (
              <Link key={it.id} href={it.href} className={`nav-item ${active ? 'active' : ''}`}>
                {it.icon}
                <span>{it.label}</span>
                {it.badge && <span className="badge">{it.badge}</span>}
              </Link>
            );
          })}
        </div>
      ))}

      <div className="sidebar-user">
        <Avatar
          src={isAdmin ? user?.profilePhoto : club?.logoUrl ?? user?.profilePhoto}
          name={user?.fullName ?? club?.name ?? avatarLetters}
          size={36}
          bg={avatarBg}
          color="white"
        />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {user?.fullName ?? club?.name ?? '—'}
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 600 }}>
            {isAdmin ? 'Dekanlık' : isClub ? 'Başkan' : ''}
          </div>
        </div>
        <button
          onClick={logout}
          className="wbtn wbtn-sm"
          style={{ padding: 6, border: 'none', background: 'transparent', color: 'var(--text-tertiary)' }}
          title="Çıkış"
        >
          <Logout />
        </button>
      </div>
    </aside>
  );
}
