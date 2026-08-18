'use client';
import { useEffect, useState, use } from 'react';
import api from '@/lib/api';
import Topbar from '@/components/shell/Topbar';
import { Panel } from '@/components/ui/Panel';
import { Wbtn } from '@/components/ui/Wbtn';
import { Plus, Edit, Trash, X } from '@/components/shell/icons';

type Role = { id: string; name: string; color: string; permissions: string[] };

const PERMISSIONS: { key: string; label: string }[] = [
  { key: 'POST', label: 'Sohbete yazabilir' },
  { key: 'MODERATE', label: 'Mesaj silebilir' },
  { key: 'CREATE_ANNOUNCEMENT', label: 'Duyuru oluşturabilir' },
  { key: 'CREATE_EVENT', label: 'Etkinlik oluşturabilir' },
  { key: 'MANAGE_MEMBERS', label: 'Üye onaylayabilir' },
];
const COLOR_PRESETS = ['#4F46E5', '#10B981', '#F59E0B', '#EF4444', '#EC4899', '#8B5CF6', '#06B6D4', '#0B3D91'];

export default function ClubRolesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [roles, setRoles] = useState<Role[]>([]);
  const [editing, setEditing] = useState<Role | null>(null);
  const [creating, setCreating] = useState(false);

  const load = async () => {
    try {
      const { data } = await api.get(`/clubs/${id}/roles`);
      setRoles(data);
    } catch {
      setRoles([]);
    }
  };
  useEffect(() => { load(); }, [id]);

  const remove = async (rid: string, name: string) => {
    if (!confirm(`"${name}" rolünü silmek istediğine emin misin?`)) return;
    try {
      await api.delete(`/club-roles/${rid}`);
      await load();
    } catch (e) {
      alert((e as { response?: { data?: { message?: string } } }).response?.data?.message || 'Silinemedi');
    }
  };

  return (
    <>
      <Topbar
        title="Roller"
        actions={
          <Wbtn size="sm" variant="primary" onClick={() => setCreating(true)}>
            <Plus /> Yeni rol
          </Wbtn>
        }
      />
      <div className="content">
        <Panel>
          {roles.length === 0 ? (
            <div style={{ color: 'var(--text-tertiary)', fontSize: 13, padding: '40px 0', textAlign: 'center' }}>
              Henüz rol yok. Üyelere özel etiket vermek için yeni rol oluştur.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {roles.map((r) => (
                <div
                  key={r.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 14,
                    padding: 14,
                    border: '1px solid var(--border)',
                    borderRadius: 14,
                  }}
                >
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 10,
                      background: r.color,
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>{r.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-tertiary)', fontWeight: 600, marginTop: 3 }}>
                      {r.permissions?.length
                        ? r.permissions.map((p) => PERMISSIONS.find((P) => P.key === p)?.label ?? p).join(' · ')
                        : 'İzin yok'}
                    </div>
                  </div>
                  <Wbtn size="sm" onClick={() => setEditing(r)}>
                    <Edit /> Düzenle
                  </Wbtn>
                  <Wbtn size="sm" variant="danger" onClick={() => remove(r.id, r.name)}>
                    <Trash />
                  </Wbtn>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>

      {(creating || editing) && (
        <RoleFormModal
          clubId={id}
          initial={editing}
          onClose={() => {
            setCreating(false);
            setEditing(null);
          }}
          onSaved={() => {
            setCreating(false);
            setEditing(null);
            load();
          }}
        />
      )}
    </>
  );
}

function RoleFormModal({
  clubId,
  initial,
  onClose,
  onSaved,
}: {
  clubId: string;
  initial: Role | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [color, setColor] = useState(initial?.color ?? COLOR_PRESETS[0]);
  const [perms, setPerms] = useState<string[]>(initial?.permissions ?? []);
  const [saving, setSaving] = useState(false);

  const togglePerm = (key: string) =>
    setPerms((p) => (p.includes(key) ? p.filter((x) => x !== key) : [...p, key]));

  const save = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      if (initial) {
        await api.patch(`/club-roles/${initial.id}`, { name: name.trim(), color, permissions: perms });
      } else {
        await api.post(`/clubs/${clubId}/roles`, { name: name.trim(), color, permissions: perms });
      }
      onSaved();
    } catch (e) {
      alert((e as { response?: { data?: { message?: string } } }).response?.data?.message || 'Kayıt başarısız');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,.45)',
        display: 'grid',
        placeItems: 'center',
        zIndex: 200,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: 'var(--surface)',
          borderRadius: 20,
          padding: 28,
          width: 480,
          maxWidth: '92vw',
          boxShadow: '0 8px 40px rgba(0,0,0,.2)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
          <h3 style={{ margin: 0, font: '800 18px/1.2 var(--font-display)' }}>
            {initial ? 'Rolü düzenle' : 'Yeni rol'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            style={{ border: 'none', background: 'transparent', color: 'var(--text-tertiary)', cursor: 'pointer' }}
          >
            <X />
          </button>
        </div>

        <label style={{ font: '700 12px/1 var(--font-body)', letterSpacing: '0.06em', color: 'var(--text-secondary)', display: 'block', marginBottom: 8 }}>
          ROL ADI
        </label>
        <input
          className="input"
          placeholder="Örn: Etkinlik Sorumlusu"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
        />

        <label style={{ font: '700 12px/1 var(--font-body)', letterSpacing: '0.06em', color: 'var(--text-secondary)', display: 'block', margin: '16px 0 8px' }}>
          RENK
        </label>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {COLOR_PRESETS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              aria-label={`Renk ${c}`}
              style={{
                width: 34,
                height: 34,
                borderRadius: 8,
                background: c,
                border: color === c ? '3px solid var(--text)' : '3px solid transparent',
                cursor: 'pointer',
              }}
            />
          ))}
        </div>

        <label style={{ font: '700 12px/1 var(--font-body)', letterSpacing: '0.06em', color: 'var(--text-secondary)', display: 'block', margin: '16px 0 8px' }}>
          İZİNLER
        </label>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {PERMISSIONS.map((p) => {
            const on = perms.includes(p.key);
            return (
              <label
                key={p.key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '8px 10px',
                  borderRadius: 8,
                  cursor: 'pointer',
                  background: on ? 'color-mix(in oklab, var(--yeditepe-blue) 8%, transparent)' : 'transparent',
                }}
              >
                <input type="checkbox" checked={on} onChange={() => togglePerm(p.key)} />
                <span style={{ fontSize: 13, fontWeight: 600 }}>{p.label}</span>
              </label>
            );
          })}
        </div>

        <div style={{ display: 'flex', gap: 8, marginTop: 22 }}>
          <Wbtn variant="primary" onClick={save} disabled={saving || !name.trim()}>
            {saving ? 'Kaydediliyor…' : initial ? 'Güncelle' : 'Oluştur'}
          </Wbtn>
          <Wbtn onClick={onClose}>İptal</Wbtn>
        </div>
      </div>
    </div>
  );
}
