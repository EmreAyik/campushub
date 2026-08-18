'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import Topbar from '@/components/shell/Topbar';
import { Panel, PanelHeader } from '@/components/ui/Panel';
import { Stat } from '@/components/ui/Stat';
import { Wbtn } from '@/components/ui/Wbtn';
import { Tag } from '@/components/ui/Tag';
import { Avatar } from '@/components/ui/Avatar';
import { Plus, Search, ChevronRight, Trash } from '@/components/shell/icons';

const normalize = (s: string) =>
  s
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'i')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c');

type ClubRow = {
  id: string;
  name: string;
  category: string;
  memberCount: number;
  eventCount: number;
  logoUrl?: string | null;
  logoPhoto?: string | null;
};

type StudentOption = {
  id: string;
  fullName: string;
  email: string;
  role: string;
};

export default function AdminClubsPage() {
  const router = useRouter();
  const [clubs, setClubs] = useState<ClubRow[]>([]);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [q, setQ] = useState('');
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: '', category: '', description: '', adminEmail: '', adminPassword: '', membershipType: 'OPEN', founderUserId: '' });
  const [founderQuery, setFounderQuery] = useState('');
  const [err, setErr] = useState('');
  const [toast, setToast] = useState('');
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 2500); };

  const load = () =>
    api.get('/dashboard/clubs').then((r) => setClubs(r.data)).catch(() => setClubs([]));
  useEffect(() => {
    load();
    api
      .get('/admin/users')
      .then((r) => setStudents((r.data as StudentOption[]).filter((u) => u.role === 'STUDENT')))
      .catch(() => setStudents([]));
  }, []);

  const create = async () => {
    if (!form.name || !form.category) {
      setErr('Ad ve kategori zorunlu.');
      return;
    }
    try {
      const payload: Record<string, string> = {
        name: form.name,
        category: form.category,
        description: form.description,
        adminEmail: form.adminEmail,
        adminPassword: form.adminPassword,
        membershipType: form.membershipType,
      };
      if (form.founderUserId) payload.founderUserId = form.founderUserId;
      await api.post('/clubs', payload);
      setForm({ name: '', category: '', description: '', adminEmail: '', adminPassword: '', membershipType: 'OPEN', founderUserId: '' });
      setFounderQuery('');
      setCreating(false);
      setErr('');
      await load();
    } catch (e) {
      setErr((e as { response?: { data?: { message?: string } } }).response?.data?.message || 'Oluşturulamadı');
    }
  };

  const founderMatches = founderQuery.trim()
    ? students.filter((s) => {
        const q = normalize(founderQuery.trim());
        return normalize(s.fullName).includes(q) || normalize(s.email).includes(q);
      }).slice(0, 6)
    : [];
  const selectedFounder = students.find((s) => s.id === form.founderUserId) ?? null;

  const remove = async (id: string, name: string) => {
    if (!confirm(`"${name}" kulübünü ve TÜM verilerini (üyeler, etkinlikler, duyurular, fotoğraflar) silmek istediğine emin misin? Bu işlem geri alınamaz.`)) return;
    try {
      await api.delete(`/clubs/${id}`);
      showToast(`${name} silindi`);
      await load();
    } catch (e) {
      showToast((e as { response?: { data?: { message?: string } } }).response?.data?.message || 'Silinemedi');
    }
  };

  const filtered = clubs.filter((c) => {
    const s = normalize(q.trim());
    if (!s) return true;
    return normalize(c.name).includes(s) || normalize(c.category ?? '').includes(s);
  });

  const totalMembers = clubs.reduce((n, c) => n + c.memberCount, 0);
  const totalEvents = clubs.reduce((n, c) => n + c.eventCount, 0);

  return (
    <>
      {toast && (
        <div style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: '#1a1a2e', color: 'white', padding: '10px 20px', borderRadius: 12, fontWeight: 700, fontSize: 13, zIndex: 9999, boxShadow: '0 4px 20px rgba(0,0,0,.25)' }}>
          {toast}
        </div>
      )}
      <Topbar
        title="Kulüpler"
        actions={
          <Wbtn size="sm" variant="primary" onClick={() => setCreating((v) => !v)}>
            <Plus /> Yeni kulüp
          </Wbtn>
        }
      />
      <div className="content">
        <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: 24 }}>
          <Stat primary label="Toplam kulüp" value={clubs.length} delta="Aktif" />
          <Stat label="Toplam üye" value={totalMembers.toLocaleString('tr-TR')} delta="Tüm kulüpler" />
          <Stat label="Toplam etkinlik" value={totalEvents} delta="Bu dönem" />
          <Stat label="Kategori" value={new Set(clubs.map((c) => c.category)).size} delta="Farklı alan" />
        </div>

        {creating && (
          <Panel style={{ marginBottom: 16 }}>
            <PanelHeader title="Yeni kulüp" />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <input className="input" placeholder="Kulüp adı" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <input className="input" placeholder="Kategori (Academic, Sports...)" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
              <input className="input" placeholder="Admin e-posta" value={form.adminEmail} onChange={(e) => setForm({ ...form, adminEmail: e.target.value })} />
              <input className="input" type="password" placeholder="Admin şifresi" value={form.adminPassword} onChange={(e) => setForm({ ...form, adminPassword: e.target.value })} />
              <select className="input" value={form.membershipType} onChange={(e) => setForm({ ...form, membershipType: e.target.value })} style={{ gridColumn: '1 / -1' }}>
                <option value="OPEN">Açık üyelik (OPEN) — herkes katılabilir</option>
                <option value="RESTRICTED">Onaylı üyelik (RESTRICTED) — admin onayı gerekir</option>
              </select>
              <textarea className="input" placeholder="Açıklama" style={{ gridColumn: '1 / -1' }} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />

              <div style={{ gridColumn: '1 / -1', position: 'relative' }}>
                <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                  Kurucu öğrenci (opsiyonel) — seçilirse aktif üye + ADMIN rolü ile eklenir
                </label>
                {selectedFounder ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', background: 'var(--bg-subtle)', borderRadius: 10 }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>{selectedFounder.fullName}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>{selectedFounder.email}</div>
                    </div>
                    <Wbtn size="sm" onClick={() => { setForm({ ...form, founderUserId: '' }); setFounderQuery(''); }}>
                      Kaldır
                    </Wbtn>
                  </div>
                ) : (
                  <>
                    <input
                      className="input"
                      placeholder="İsim veya e-posta ile ara..."
                      value={founderQuery}
                      onChange={(e) => setFounderQuery(e.target.value)}
                    />
                    {founderMatches.length > 0 && (
                      <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, marginTop: 4, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, boxShadow: '0 6px 24px rgba(0,0,0,0.08)', zIndex: 10, overflow: 'hidden' }}>
                        {founderMatches.map((s) => (
                          <button
                            type="button"
                            key={s.id}
                            onClick={() => { setForm({ ...form, founderUserId: s.id }); setFounderQuery(''); }}
                            style={{ display: 'block', width: '100%', textAlign: 'left', padding: '8px 12px', border: 'none', background: 'transparent', cursor: 'pointer', fontSize: 13 }}
                          >
                            <div style={{ fontWeight: 700 }}>{s.fullName}</div>
                            <div style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>{s.email}</div>
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
            {err && <div style={{ color: 'var(--danger)', fontSize: 13, marginTop: 10, fontWeight: 600 }}>{err}</div>}
            <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
              <Wbtn variant="primary" onClick={create}>Oluştur</Wbtn>
              <Wbtn onClick={() => setCreating(false)}>İptal</Wbtn>
            </div>
          </Panel>
        )}

        <Panel>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 14 }}>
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
                placeholder="Kulüp adı veya kategori ara..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
                style={{ border: 'none', background: 'transparent', outline: 'none', width: '100%', fontSize: 13 }}
              />
            </div>
          </div>

          <table className="table">
            <thead>
              <tr>
                <th></th>
                <th>Kulüp</th>
                <th>Kategori</th>
                <th>Üye</th>
                <th>Etkinlik</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 32, color: 'var(--text-tertiary)' }}>
                    Kulüp bulunamadı.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id}>
                    <td style={{ width: 52 }}>
                      <Avatar
                        src={c.logoUrl ?? c.logoPhoto}
                        name={c.name}
                        size={40}
                        shape="rounded"
                        cornerRadius={10}
                        bg="var(--yeditepe-blue)"
                        color="white"
                      />
                    </td>
                    <td style={{ fontWeight: 700 }}>{c.name}</td>
                    <td>
                      <Tag kind="brand">{c.category}</Tag>
                    </td>
                    <td style={{ fontWeight: 700 }}>{c.memberCount}</td>
                    <td style={{ fontWeight: 700 }}>{c.eventCount}</td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6, justifyContent: 'flex-end' }}>
                        <Wbtn size="sm" onClick={() => router.push(`/clubs/${c.id}/overview`)}>
                          Yönet <ChevronRight />
                        </Wbtn>
                        <Wbtn size="sm" variant="danger" onClick={() => remove(c.id, c.name)}>
                          <Trash />
                        </Wbtn>
                      </div>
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
