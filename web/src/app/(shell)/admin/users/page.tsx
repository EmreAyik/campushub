'use client';
import { useEffect, useRef, useState } from 'react';
import api from '@/lib/api';
import Topbar from '@/components/shell/Topbar';
import { Panel } from '@/components/ui/Panel';
import { Stat } from '@/components/ui/Stat';
import { Wbtn } from '@/components/ui/Wbtn';
import { Tag } from '@/components/ui/Tag';
import { Avatar } from '@/components/ui/Avatar';
import { Search, Filter, Download, Trash } from '@/components/shell/icons';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

const DATE_FILTERS: { id: 'all' | '7d' | '30d' | '90d'; label: string; days?: number }[] = [
  { id: 'all', label: 'Tümü' },
  { id: '7d', label: 'Son 7 gün', days: 7 },
  { id: '30d', label: 'Son 30 gün', days: 30 },
  { id: '90d', label: 'Son 90 gün', days: 90 },
];

type User = {
  id: string;
  fullName: string;
  email: string;
  role: 'STUDENT' | 'CLUB_ADMIN' | 'SUPER_ADMIN' | string;
  points: number;
  createdAt: string;
  profilePhoto?: string | null;
};

const ROLES = ['STUDENT', 'CLUB_ADMIN', 'SUPER_ADMIN'];
const COLORS = ['#0B3D91', '#A78BFA', '#2DD4BF', '#FF7AB6', '#FFCB3D', '#C6F24E', '#FF5B5B', '#1E5FD6'];

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [q, setQ] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('');
  const [dateFilter, setDateFilter] = useState<typeof DATE_FILTERS[number]['id']>('all');
  const [dateOpen, setDateOpen] = useState(false);
  const [toast, setToast] = useState('');
  const dateRef = useRef<HTMLDivElement>(null);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 2500); };

  const load = () => api.get('/admin/users').then((r) => setUsers(r.data)).catch(() => setUsers([]));
  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (dateRef.current && !dateRef.current.contains(e.target as Node)) setDateOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const updateRole = async (id: string, role: string) => {
    await api.patch(`/admin/users/${id}/role`, { role });
    await load();
  };
  const remove = async (id: string, name: string) => {
    if (!confirm(`${name} adlı kullanıcıyı silmek istediğine emin misin?`)) return;
    try {
      await api.delete(`/admin/users/${id}`);
      showToast('Kullanıcı silindi');
      await load();
    } catch (e) {
      showToast((e as { response?: { data?: { message?: string } } }).response?.data?.message || 'Silme başarısız');
    }
  };

  const downloadCSV = () => {
    const rows = [
      ['Ad Soyad', 'E-posta', 'Rol', 'Puan', 'Kayıt tarihi'],
      ...filtered.map((u) => [
        u.fullName,
        u.email,
        u.role,
        String(u.points ?? 0),
        u.createdAt ? format(new Date(u.createdAt), 'd MMM yyyy', { locale: tr }) : '',
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ogrenciler-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`${filtered.length} kayıt indirildi`);
  };

  const filtered = users.filter((u) => {
    const s = q.trim().toLowerCase();
    const matchQ = !s || u.fullName.toLowerCase().includes(s) || u.email.toLowerCase().includes(s);
    const matchRole = !roleFilter || u.role === roleFilter;
    const df = DATE_FILTERS.find((f) => f.id === dateFilter);
    let matchDate = true;
    if (df?.days && u.createdAt) {
      const cutoff = Date.now() - df.days * 24 * 60 * 60 * 1000;
      matchDate = new Date(u.createdAt).getTime() >= cutoff;
    }
    return matchQ && matchRole && matchDate;
  });

  const byRole: Record<string, number> = {};
  users.forEach((u) => (byRole[u.role] = (byRole[u.role] ?? 0) + 1));

  return (
    <>
      {toast && (
        <div style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: '#1a1a2e', color: 'white', padding: '10px 20px', borderRadius: 12, fontWeight: 700, fontSize: 13, zIndex: 9999, boxShadow: '0 4px 20px rgba(0,0,0,.25)' }}>
          {toast}
        </div>
      )}
      <Topbar
        title="Öğrenciler"
        actions={
          <Wbtn size="sm" onClick={downloadCSV}>
            <Download /> CSV
          </Wbtn>
        }
      />
      <div className="content">
        <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: 24 }}>
          <Stat primary label="Toplam kullanıcı" value={users.length} delta="Tüm roller" />
          <Stat label="Öğrenci" value={byRole['STUDENT'] ?? 0} delta="Standart üye" />
          <Stat label="Kulüp admin" value={byRole['CLUB_ADMIN'] ?? 0} delta="Kulüp başkanları" />
          <Stat label="Süper admin" value={byRole['SUPER_ADMIN'] ?? 0} delta="Platform yöneticisi" />
        </div>

        <Panel>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 14, flexWrap: 'wrap' }}>
            <div
              style={{
                flex: '1 1 280px',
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
                placeholder="İsim veya e-posta..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
                style={{ border: 'none', background: 'transparent', outline: 'none', width: '100%', fontSize: 13 }}
              />
            </div>
            <select className="input" style={{ width: 180 }} value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
              <option value="">Tüm roller</option>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r.replace('_', ' ')}
                </option>
              ))}
            </select>
            <div ref={dateRef} style={{ position: 'relative' }}>
              <Wbtn size="sm" onClick={() => setDateOpen((v) => !v)}>
                <Filter /> {DATE_FILTERS.find((f) => f.id === dateFilter)?.label ?? 'Kayıt'}
              </Wbtn>
              {dateOpen && (
                <div
                  style={{
                    position: 'absolute',
                    right: 0,
                    top: '110%',
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                    padding: 6,
                    zIndex: 100,
                    minWidth: 160,
                    boxShadow: '0 6px 24px rgba(0,0,0,.12)',
                  }}
                >
                  {DATE_FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => { setDateFilter(f.id); setDateOpen(false); }}
                      style={{
                        display: 'block',
                        width: '100%',
                        textAlign: 'left',
                        padding: '8px 10px',
                        borderRadius: 8,
                        border: 'none',
                        background: dateFilter === f.id ? 'color-mix(in oklab, var(--yeditepe-blue) 12%, transparent)' : 'transparent',
                        color: dateFilter === f.id ? 'var(--yeditepe-blue)' : 'var(--text-secondary)',
                        fontWeight: 700,
                        fontSize: 13,
                        cursor: 'pointer',
                      }}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <table className="table">
            <thead>
              <tr>
                <th>Kullanıcı</th>
                <th>Rol</th>
                <th>Puan</th>
                <th>Kayıt</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: 32, color: 'var(--text-tertiary)' }}>
                    Sonuç bulunamadı.
                  </td>
                </tr>
              ) : (
                filtered.map((u, i) => (
                  <tr key={u.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <Avatar
                          src={u.profilePhoto}
                          name={u.fullName}
                          size={36}
                          bg={COLORS[i % COLORS.length]}
                          color="white"
                        />
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 13 }}>{u.fullName}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 600 }}>{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <select
                        className="input"
                        value={u.role}
                        onChange={(e) => updateRole(u.id, e.target.value)}
                        style={{ padding: '6px 30px 6px 10px', fontSize: 12, width: 160 }}
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r.replace('_', ' ')}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td style={{ fontWeight: 700 }}>{u.points?.toLocaleString('tr-TR') ?? 0}</td>
                    <td style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>
                      {u.createdAt ? format(new Date(u.createdAt), 'd MMM yyyy', { locale: tr }) : '—'}
                    </td>
                    <td>
                      <Wbtn size="sm" variant="danger" onClick={() => remove(u.id, u.fullName)}>
                        <Trash /> Sil
                      </Wbtn>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </Panel>
      </div>
    </>
  );
}
