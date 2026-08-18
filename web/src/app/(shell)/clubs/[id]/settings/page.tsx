'use client';
import { useEffect, useState, use, useRef } from 'react';
import api from '@/lib/api';
import { absUrl } from '@/lib/media';
import Topbar from '@/components/shell/Topbar';
import { Panel, PanelHeader } from '@/components/ui/Panel';
import { Wbtn } from '@/components/ui/Wbtn';
import { Upload } from '@/components/shell/icons';

type Club = {
  id: string;
  name: string;
  description: string;
  category: string;
  logoPhoto?: string;
  coverPhoto?: string;
  membershipType?: string;
  foundedYear?: number;
  instagram?: string;
  linkedin?: string;
  discord?: string;
  website?: string;
};

export default function ClubSettingsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [club, setClub] = useState<Club | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const logoRef = useRef<HTMLInputElement>(null);
  const coverRef = useRef<HTMLInputElement>(null);

  const load = () => api.get(`/clubs/${id}`).then((r) => setClub(r.data));
  useEffect(() => { load(); }, [id]);

  const save = async () => {
    if (!club) return;
    setSaving(true);
    try {
      await api.patch(`/clubs/${id}`, {
        name: club.name,
        description: club.description,
        category: club.category,
        membershipType: club.membershipType,
        foundedYear: club.foundedYear ? Number(club.foundedYear) : undefined,
        instagram: club.instagram,
        linkedin: club.linkedin,
        discord: club.discord,
        website: club.website,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const upload = async (target: 'logo' | 'cover', file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('target', target);
    await api.post(`/clubs/${id}/upload`, fd);
    await load();
  };

  if (!club) return (
    <>
      <Topbar title="Kulüp ayarları" />
      <div className="content">Yükleniyor…</div>
    </>
  );

  return (
    <>
      <Topbar
        title="Kulüp ayarları"
        actions={
          <Wbtn variant="primary" onClick={save} disabled={saving}>
            {saving ? 'Kaydediliyor…' : saved ? '✓ Kaydedildi' : 'Kaydet'}
          </Wbtn>
        }
      />
      <div className="content" style={{ maxWidth: 820 }}>

        {/* Marka */}
        <Panel>
          <PanelHeader title="Marka" subtitle="Logo ve kapak görselleri" />
          <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: 16, alignItems: 'center' }}>
            <div
              style={{
                width: 120, height: 120, borderRadius: 20,
                background: club.logoPhoto ? `url(${absUrl(club.logoPhoto)}) center/cover` : 'var(--bg-muted)',
                border: '1px solid var(--border)',
              }}
            />
            <div>
              <div style={{ fontWeight: 700, marginBottom: 4 }}>Logo</div>
              <div style={{ fontSize: 12, color: 'var(--text-tertiary)', fontWeight: 600, marginBottom: 12 }}>
                PNG/JPG · en az 240×240 · max 5MB
              </div>
              <input ref={logoRef} type="file" accept="image/*" hidden
                onChange={(e) => e.target.files?.[0] && upload('logo', e.target.files[0])} />
              <Wbtn onClick={() => logoRef.current?.click()}>
                <Upload /> Logo yükle
              </Wbtn>
            </div>
          </div>

          <div style={{ marginTop: 24 }}>
            <div style={{
              height: 180, borderRadius: 16,
              background: club.coverPhoto
                ? `url(${absUrl(club.coverPhoto)}) center/cover`
                : 'linear-gradient(135deg, var(--yeditepe-blue-100), var(--bg-muted))',
              border: '1px solid var(--border)', marginBottom: 12,
            }} />
            <input ref={coverRef} type="file" accept="image/*" hidden
              onChange={(e) => e.target.files?.[0] && upload('cover', e.target.files[0])} />
            <Wbtn onClick={() => coverRef.current?.click()}>
              <Upload /> Kapak yükle
            </Wbtn>
          </div>
        </Panel>

        {/* Genel bilgiler */}
        <Panel style={{ marginTop: 16 }}>
          <PanelHeader title="Genel bilgiler" />
          <div style={{ display: 'grid', gap: 14 }}>
            <Field label="KULÜP ADI">
              <input className="input" value={club.name} onChange={(e) => setClub({ ...club, name: e.target.value })} />
            </Field>
            <Field label="KATEGORİ">
              <input className="input" value={club.category ?? ''} onChange={(e) => setClub({ ...club, category: e.target.value })} />
            </Field>
            <Field label="KURULUŞ YILI">
              <input className="input" type="number" value={club.foundedYear ?? ''} onChange={(e) => setClub({ ...club, foundedYear: Number(e.target.value) })} placeholder="2020" />
            </Field>
            <Field label="ÜYELİK TİPİ">
              <div style={{ display: 'flex', gap: 8 }}>
                {[{ v: 'OPEN', l: 'Açık — herkes katılabilir' }, { v: 'RESTRICTED', l: 'Onaylı — admin onayı gerekir' }].map((o) => (
                  <button key={o.v} type="button" onClick={() => setClub({ ...club, membershipType: o.v })}
                    style={{
                      padding: '8px 14px', borderRadius: 10, cursor: 'pointer', fontWeight: 700, fontSize: 13,
                      border: `1.5px solid ${club.membershipType === o.v ? 'var(--yeditepe-blue)' : 'var(--border)'}`,
                      background: club.membershipType === o.v ? 'color-mix(in oklab, var(--yeditepe-blue) 12%, transparent)' : 'var(--bg-subtle)',
                      color: club.membershipType === o.v ? 'var(--yeditepe-blue)' : 'var(--text-secondary)',
                    }}>
                    {o.l}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="AÇIKLAMA">
              <textarea className="input" rows={5} value={club.description ?? ''} onChange={(e) => setClub({ ...club, description: e.target.value })} />
            </Field>
          </div>
        </Panel>

        {/* Sosyal medya */}
        <Panel style={{ marginTop: 16 }}>
          <PanelHeader title="Sosyal medya & web" />
          <div style={{ display: 'grid', gap: 14 }}>
            {[
              { key: 'instagram', label: 'INSTAGRAM', placeholder: 'https://instagram.com/...' },
              { key: 'linkedin', label: 'LINKEDIN', placeholder: 'https://linkedin.com/company/...' },
              { key: 'discord', label: 'DISCORD', placeholder: 'https://discord.gg/...' },
              { key: 'website', label: 'WEB SİTESİ', placeholder: 'https://...' },
            ].map(({ key, label, placeholder }) => (
              <Field key={key} label={label}>
                <input className="input" placeholder={placeholder}
                  value={(club as unknown as Record<string, string>)[key] ?? ''}
                  onChange={(e) => setClub({ ...club, [key]: e.target.value })} />
              </Field>
            ))}
          </div>
        </Panel>

      </div>
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label style={{ font: '700 12px/1 var(--font-body)', letterSpacing: '0.06em', color: 'var(--text-secondary)', display: 'block', marginBottom: 8 }}>
        {label}
      </label>
      {children}
    </div>
  );
}
