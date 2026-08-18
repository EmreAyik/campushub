'use client';
import { useEffect, useState, use, useRef } from 'react';
import api from '@/lib/api';
import { absUrl } from '@/lib/media';
import Topbar from '@/components/shell/Topbar';
import { Panel } from '@/components/ui/Panel';
import { Stat } from '@/components/ui/Stat';
import { Wbtn } from '@/components/ui/Wbtn';
import { Search, Filter, Check, X, Users, Shield, Download, MoreHorizontal } from '@/components/shell/icons';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

type CustomRole = { id: string; name: string; color: string };
type Member = {
  id: string;
  user: { id: string; fullName: string; email: string; points?: number; profilePhoto?: string | null };
  role: 'MEMBER' | 'ADMIN' | 'OFFICER' | string;
  status: 'APPROVED' | 'PENDING' | 'REJECTED';
  joinedAt: string;
  message?: string;
  customRoleId?: string | null;
  customRole?: CustomRole | null;
};

const COLORS = ['#0B3D91', '#A78BFA', '#2DD4BF', '#FF7AB6', '#FFCB3D', '#C6F24E', '#FF5B5B', '#1E5FD6'];

export default function ClubMembersPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [tab, setTab] = useState<'active' | 'pending'>('active');
  const [active, setActive] = useState<Member[]>([]);
  const [pending, setPending] = useState<Member[]>([]);
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [showRoleFilter, setShowRoleFilter] = useState(false);
  const [sortBy, setSortBy] = useState<'name' | 'date' | 'points'>('name');
  const [showSort, setShowSort] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [toast, setToast] = useState('');
  const menuRef = useRef<HTMLDivElement>(null);
  const [roleAssignFor, setRoleAssignFor] = useState<Member | null>(null);
  const [availableRoles, setAvailableRoles] = useState<CustomRole[]>([]);

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 2500); };

  const load = async () => {
    try {
      const [{ data: m }, pendingRes] = await Promise.all([
        api.get(`/memberships/club/${id}/members`),
        api.get(`/memberships/club/${id}/pending`).catch(() => ({ data: [] })),
      ]);
      setActive(m);
      setPending(pendingRes.data);
    } catch {
      setActive([]);
      setPending([]);
    }
  };
  useEffect(() => { load(); }, [id]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const approve = async (mid: string) => {
    await api.patch(`/memberships/${mid}/approve`);
    await load();
  };
  const reject = async (mid: string) => {
    await api.patch(`/memberships/${mid}/reject`);
    await load();
  };

  const openRoleAssign = async (mem: Member) => {
    try {
      const { data } = await api.get(`/clubs/${id}/roles`);
      setAvailableRoles(data);
    } catch {
      setAvailableRoles([]);
    }
    setRoleAssignFor(mem);
  };

  const assignRole = async (roleId: string | null) => {
    if (!roleAssignFor) return;
    try {
      await api.patch(`/memberships/${roleAssignFor.id}/custom-role`, { roleId });
      setRoleAssignFor(null);
      await load();
    } catch (e) {
      alert((e as { response?: { data?: { message?: string } } }).response?.data?.message || 'Rol atanamadı');
    }
  };

  const kick = async (mid: string, name: string) => {
    if (!confirm(`${name} adlı üyeyi kulüpten çıkarmak istediğine emin misin?`)) return;
    setOpenMenuId(null);
    try {
      await api.delete(`/memberships/${mid}`);
      await load();
      showToast(`${name} kulüpten çıkarıldı`);
    } catch {
      showToast('İşlem başarısız oldu');
    }
  };

  const downloadCSV = () => {
    const rows = [
      ['Ad Soyad', 'E-posta', 'Rol', 'Katılım tarihi', 'Puan'],
      ...active.map((m) => [
        m.user.fullName,
        m.user.email,
        m.role,
        m.joinedAt ? format(new Date(m.joinedAt), 'd MMM yyyy', { locale: tr }) : '',
        String(m.user.points ?? 0),
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `uyeler-${id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filtered = active
    .filter((m) => {
      const q = query.trim().toLowerCase();
      const matchQ = !q || m.user.fullName.toLowerCase().includes(q) || m.user.email.toLowerCase().includes(q);
      const matchR = roleFilter === 'ALL' || m.role === roleFilter;
      return matchQ && matchR;
    })
    .sort((a, b) => {
      if (sortBy === 'name') return a.user.fullName.localeCompare(b.user.fullName, 'tr');
      if (sortBy === 'date') return new Date(b.joinedAt).getTime() - new Date(a.joinedAt).getTime();
      if (sortBy === 'points') return (b.user.points ?? 0) - (a.user.points ?? 0);
      return 0;
    });

  const boardCount = active.filter((m) => m.role !== 'MEMBER').length;

  return (
    <>
      {toast && (
        <div style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: '#1a1a2e', color: 'white', padding: '10px 20px', borderRadius: 12, fontWeight: 700, fontSize: 13, zIndex: 9999, boxShadow: '0 4px 20px rgba(0,0,0,.25)' }}>
          {toast}
        </div>
      )}

      {roleAssignFor && (
        <div
          onClick={() => setRoleAssignFor(null)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', display: 'grid', placeItems: 'center', zIndex: 200 }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ background: 'var(--surface)', borderRadius: 20, padding: 24, width: 380, maxWidth: '92vw', boxShadow: '0 8px 40px rgba(0,0,0,.2)' }}
          >
            <h3 style={{ margin: '0 0 6px', font: '800 16px/1.2 var(--font-display)' }}>
              Rol seç
            </h3>
            <p style={{ margin: '0 0 16px', fontSize: 13, color: 'var(--text-secondary)' }}>
              {roleAssignFor.user.fullName}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <button
                type="button"
                onClick={() => assignRole(null)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '10px 12px',
                  border: '1px solid var(--border)',
                  borderRadius: 10,
                  background: !roleAssignFor.customRoleId ? 'color-mix(in oklab, var(--yeditepe-blue) 8%, transparent)' : 'transparent',
                  cursor: 'pointer',
                  fontSize: 13,
                  fontWeight: 700,
                  textAlign: 'left',
                  color: 'var(--text)',
                }}
              >
                Rolsüz
              </button>
              {availableRoles.length === 0 && (
                <div style={{ color: 'var(--text-tertiary)', fontSize: 12, padding: '10px 0', textAlign: 'center' }}>
                  Henüz rol yok. &quot;Roller&quot; sekmesinden ekleyebilirsin.
                </div>
              )}
              {availableRoles.map((r) => {
                const active = roleAssignFor.customRoleId === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => assignRole(r.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '10px 12px',
                      border: '1px solid var(--border)',
                      borderRadius: 10,
                      background: active ? 'color-mix(in oklab, var(--yeditepe-blue) 8%, transparent)' : 'transparent',
                      cursor: 'pointer',
                      fontSize: 13,
                      fontWeight: 700,
                      textAlign: 'left',
                      color: 'var(--text)',
                    }}
                  >
                    <span style={{ width: 14, height: 14, borderRadius: 4, background: r.color, flexShrink: 0 }} />
                    {r.name}
                  </button>
                );
              })}
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
              <Wbtn onClick={() => setRoleAssignFor(null)}>Kapat</Wbtn>
            </div>
          </div>
        </div>
      )}

      <Topbar
        title="Üye yönetimi"
        actions={
          <Wbtn size="sm" onClick={downloadCSV}>
            <Download /> CSV
          </Wbtn>
        }
      />
      <div className="content">
        <div
          className="grid gap-4"
          style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: 24 }}
        >
          <Stat label="Toplam üye" value={active.length} delta="Kayıtlı üyeler" />
          <Stat label="Aktif üye" value={active.filter((m) => m.status === 'APPROVED').length} delta="Onaylı" />
          <Stat
            label="Onay bekleyen"
            value={pending.length}
            delta={pending.length ? `${pending.length} yeni başvuru` : 'Yok'}
          />
          <Stat label="Yönetim kurulu" value={boardCount} delta="Aktif roller" />
        </div>

        <Panel>
          <div
            style={{
              display: 'flex',
              gap: 8,
              borderBottom: '1px solid var(--border)',
              marginBottom: 16,
            }}
          >
            <SubTab active={tab === 'active'} onClick={() => setTab('active')} icon={<Users />} label="Üyeler" count={active.length} />
            <SubTab active={tab === 'pending'} onClick={() => setTab('pending')} icon={<Shield />} label="Bekleyen" count={pending.length} />
          </div>

          {tab === 'active' ? (
            <>
              <div style={{ display: 'flex', gap: 8, marginBottom: 14, alignItems: 'center' }}>
                <div
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '8px 12px',
                    background: 'var(--bg-subtle)',
                    borderRadius: 10,
                  }}
                >
                  <span style={{ color: 'var(--text-tertiary)', display: 'flex' }}>
                    <Search />
                  </span>
                  <input
                    placeholder="İsim, e-posta veya bölüm ara..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    style={{ border: 'none', background: 'transparent', outline: 'none', width: '100%', fontSize: 13 }}
                  />
                </div>

                <div style={{ position: 'relative' }}>
                  <Wbtn size="sm" onClick={() => { setShowRoleFilter((v) => !v); setShowSort(false); }}>
                    <Filter /> {roleFilter === 'ALL' ? 'Rol' : roleFilter}
                  </Wbtn>
                  {showRoleFilter && (
                    <div style={{ position: 'absolute', right: 0, top: '110%', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 8, zIndex: 100, minWidth: 140, boxShadow: '0 4px 20px rgba(0,0,0,.12)' }}>
                      {['ALL', 'ADMIN', 'OFFICER', 'MEMBER'].map((r) => (
                        <button key={r} type="button" onClick={() => { setRoleFilter(r); setShowRoleFilter(false); }}
                          style={{ display: 'block', width: '100%', textAlign: 'left', padding: '8px 10px', borderRadius: 8, border: 'none', background: roleFilter === r ? 'color-mix(in oklab, var(--yeditepe-blue) 12%, transparent)' : 'transparent', color: roleFilter === r ? 'var(--yeditepe-blue)' : 'var(--text-secondary)', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
                          {r === 'ALL' ? 'Tümü' : r === 'ADMIN' ? 'Başkan' : r === 'OFFICER' ? 'Yönetici' : 'Üye'}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div style={{ position: 'relative' }}>
                  <Wbtn size="sm" onClick={() => { setShowSort((v) => !v); setShowRoleFilter(false); }}>
                    Sırala: {sortBy === 'name' ? 'İsim' : sortBy === 'date' ? 'Tarih' : 'Puan'}
                  </Wbtn>
                  {showSort && (
                    <div style={{ position: 'absolute', right: 0, top: '110%', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 8, zIndex: 100, minWidth: 140, boxShadow: '0 4px 20px rgba(0,0,0,.12)' }}>
                      {([['name', 'İsim (A-Z)'], ['date', 'Katılım tarihi'], ['points', 'Puan']] as const).map(([v, l]) => (
                        <button key={v} type="button" onClick={() => { setSortBy(v); setShowSort(false); }}
                          style={{ display: 'block', width: '100%', textAlign: 'left', padding: '8px 10px', borderRadius: 8, border: 'none', background: sortBy === v ? 'color-mix(in oklab, var(--yeditepe-blue) 12%, transparent)' : 'transparent', color: sortBy === v ? 'var(--yeditepe-blue)' : 'var(--text-secondary)', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
                          {l}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {filtered.length === 0 ? (
                <div style={{ color: 'var(--text-tertiary)', fontSize: 13, padding: '24px 0', textAlign: 'center' }}>
                  Üye bulunamadı.
                </div>
              ) : (
                <table className="table">
                  <thead>
                    <tr>
                      <th>Üye</th>
                      <th>Rol</th>
                      <th>Katılım</th>
                      <th>Puan</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((m, i) => (
                      <tr key={m.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <Avatar name={m.user.fullName} src={m.user.profilePhoto} color={COLORS[i % COLORS.length]} />
                            <div>
                              <div style={{ fontWeight: 700, fontSize: 13 }}>{m.user.fullName}</div>
                              <div style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 600 }}>{m.user.email}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <RoleChip role={m.role} />
                            {m.customRole && (
                              <span
                                style={{
                                  display: 'inline-flex',
                                  padding: '4px 9px',
                                  borderRadius: 999,
                                  font: '700 11px/1 var(--font-body)',
                                  background: `${m.customRole.color}22`,
                                  color: m.customRole.color,
                                }}
                              >
                                {m.customRole.name}
                              </span>
                            )}
                          </div>
                        </td>
                        <td style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>
                          {m.joinedAt ? format(new Date(m.joinedAt), 'd MMM yyyy', { locale: tr }) : '—'}
                        </td>
                        <td style={{ fontWeight: 700 }}>{(m.user.points ?? 0).toLocaleString('tr-TR')}</td>
                        <td>
                          <div ref={openMenuId === m.id ? menuRef : undefined} style={{ position: 'relative', display: 'inline-block' }}>
                            <Wbtn size="sm" style={{ padding: 6 }} onClick={() => setOpenMenuId(openMenuId === m.id ? null : m.id)}>
                              <MoreHorizontal />
                            </Wbtn>
                            {openMenuId === m.id && (
                              <div style={{ position: 'absolute', right: 0, top: '110%', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 8, zIndex: 100, minWidth: 160, boxShadow: '0 4px 20px rgba(0,0,0,.12)' }}>
                                <button
                                  type="button"
                                  onClick={() => { setOpenMenuId(null); openRoleAssign(m); }}
                                  style={{ display: 'block', width: '100%', textAlign: 'left', padding: '8px 10px', borderRadius: 8, border: 'none', background: 'transparent', color: 'var(--text)', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}
                                >
                                  Rol ata
                                </button>
                                <button type="button" onClick={() => kick(m.id, m.user.fullName)}
                                  style={{ display: 'block', width: '100%', textAlign: 'left', padding: '8px 10px', borderRadius: 8, border: 'none', background: 'transparent', color: 'var(--danger)', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
                                  Kulüpten çıkar
                                </button>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          ) : (
            <>
              <div
                style={{
                  display: 'flex',
                  gap: 10,
                  alignItems: 'center',
                  marginBottom: 16,
                  padding: '12px 14px',
                  background: 'color-mix(in oklab, var(--yeditepe-blue) 8%, transparent)',
                  borderRadius: 10,
                  fontSize: 13,
                }}
              >
                <span style={{ fontSize: 16 }}>ℹ</span>
                <div>
                  {pending.length === 0 ? (
                    <>Şu an onay bekleyen başvuru yok.</>
                  ) : (
                    <>
                      <b>{pending.length} başvuru</b> onayını bekliyor.
                    </>
                  )}
                </div>
              </div>

              {pending.length === 0 ? (
                <div style={{ color: 'var(--text-tertiary)', fontSize: 13, padding: '24px 0', textAlign: 'center' }}>
                  Hiçbir başvuru yok.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {pending.map((p, i) => (
                    <div
                      key={p.id}
                      style={{
                        padding: 16,
                        border: '1px solid var(--border)',
                        borderRadius: 14,
                        display: 'flex',
                        gap: 14,
                      }}
                    >
                      <Avatar name={p.user.fullName} src={p.user.profilePhoto} color={COLORS[(i + 3) % COLORS.length]} size={44} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 2 }}>{p.user.fullName}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-tertiary)', fontWeight: 600 }}>{p.user.email}</div>
                        {p.message && (
                          <div
                            style={{
                              marginTop: 10,
                              padding: '10px 12px',
                              background: 'var(--bg-subtle)',
                              borderRadius: 10,
                              fontSize: 13,
                              color: 'var(--text-secondary)',
                              lineHeight: 1.45,
                              borderLeft: '3px solid var(--yeditepe-blue)',
                            }}
                          >
                            &ldquo;{p.message}&rdquo;
                          </div>
                        )}
                        <div style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 600, marginTop: 8 }}>
                          Başvuru {p.joinedAt ? format(new Date(p.joinedAt), 'd MMM yyyy', { locale: tr }) : ''}
                        </div>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flexShrink: 0 }}>
                        <Wbtn variant="primary" onClick={() => approve(p.id)}>
                          <Check /> Onayla
                        </Wbtn>
                        <Wbtn onClick={() => reject(p.id)}>
                          <X /> Reddet
                        </Wbtn>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </Panel>
      </div>
    </>
  );
}

function Avatar({ name, color, size = 36, src }: { name: string; color: string; size?: number; src?: string | null }) {
  const letters = name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const url = src ? absUrl(src) : '';
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return (
      <img
        src={url}
        alt={name}
        style={{
          width: size,
          height: size,
          borderRadius: 999,
          objectFit: 'cover',
          flexShrink: 0,
        }}
      />
    );
  }
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: 999,
        background: color,
        color: 'white',
        display: 'grid',
        placeItems: 'center',
        fontWeight: 800,
        fontSize: size < 40 ? 12 : 15,
        flexShrink: 0,
      }}
    >
      {letters}
    </div>
  );
}

function RoleChip({ role }: { role: string }) {
  const map: Record<string, { label: string; bg: string; color: string }> = {
    ADMIN: { label: 'Başkan', bg: 'color-mix(in oklab, var(--yeditepe-blue) 12%, transparent)', color: 'var(--yeditepe-blue)' },
    OFFICER: { label: 'Yönetici', bg: 'color-mix(in oklab, var(--accent-lavender) 18%, transparent)', color: '#6d46d1' },
    MEMBER: { label: 'Üye', bg: 'var(--bg-muted)', color: 'var(--text-secondary)' },
  };
  const r = map[role] ?? { label: role, bg: 'var(--bg-muted)', color: 'var(--text-secondary)' };
  return (
    <span
      style={{
        display: 'inline-flex',
        padding: '4px 9px',
        borderRadius: 999,
        font: '700 11px/1 var(--font-body)',
        background: r.bg,
        color: r.color,
      }}
    >
      {r.label}
    </span>
  );
}

function SubTab({
  active,
  onClick,
  icon,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  count: number;
}) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: '12px 16px',
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        border: 'none',
        background: 'none',
        color: active ? 'var(--yeditepe-blue)' : 'var(--text-secondary)',
        fontWeight: 700,
        fontSize: 13,
        cursor: 'pointer',
        borderBottom: active ? '2px solid var(--yeditepe-blue)' : '2px solid transparent',
        marginBottom: -1,
      }}
    >
      {icon} {label}
      <span
        style={{
          background: active ? 'var(--yeditepe-blue)' : 'var(--bg-muted)',
          color: active ? 'white' : 'var(--text-tertiary)',
          padding: '2px 6px',
          borderRadius: 999,
          fontSize: 10,
        }}
      >
        {count}
      </span>
    </button>
  );
}
