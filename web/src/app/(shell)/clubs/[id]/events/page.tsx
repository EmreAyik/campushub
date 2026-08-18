'use client';
import { useEffect, useState, use } from 'react';
import api from '@/lib/api';
import Topbar from '@/components/shell/Topbar';
import { Panel, PanelHeader } from '@/components/ui/Panel';
import { Wbtn } from '@/components/ui/Wbtn';
import { Tag } from '@/components/ui/Tag';
import { Calendar, Clock, MapPin, Plus, Users, Edit } from '@/components/shell/icons';
import { toDateTimeLocal } from '@/lib/time';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

type Evt = {
  id: string;
  title: string;
  description?: string;
  location: string;
  date: string;
  maxParticipants: number;
  registrationCount?: number;
  status?: 'DRAFT' | 'OPEN' | 'CLOSED';
};

const CARD_COLORS = ['#0B3D91', '#A78BFA', '#2DD4BF', '#FF7AB6', '#FFCB3D', '#C6F24E'];

export default function ClubEventsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [events, setEvents] = useState<Evt[]>([]);
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ title: '', description: '', location: '', date: '', maxParticipants: 100 });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 2500); };

  const load = async () => {
    try {
      const { data } = await api.get(`/events/club/${id}`);
      setEvents(data);
    } catch {
      setEvents([]);
    }
  };
  useEffect(() => {
    load();
  }, [id]);

  const resetForm = () => {
    setForm({ title: '', description: '', location: '', date: '', maxParticipants: 100 });
    setEditingId(null);
    setError('');
  };

  const startEdit = (e: Evt) => {
    setEditingId(e.id);
    setForm({
      title: e.title,
      description: e.description ?? '',
      location: e.location,
      date: toDateTimeLocal(e.date),
      maxParticipants: e.maxParticipants ?? 0,
    });
    setShowForm(true);
    setError('');
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const save = async () => {
    if (!form.title || !form.date || !form.location) {
      setError('Başlık, tarih ve mekan zorunlu.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      if (editingId) {
        await api.patch(`/events/${editingId}`, form);
        showToast('Etkinlik güncellendi');
      } else {
        await api.post(`/events/club/${id}`, form);
      }
      resetForm();
      setShowForm(false);
      await load();
    } catch (err) {
      setError((err as { response?: { data?: { message?: string } } }).response?.data?.message || 'Kaydedilemedi');
    } finally {
      setSaving(false);
    }
  };

  const now = Date.now();
  const upcoming = events.filter((e) => new Date(e.date).getTime() >= now);
  const past = events.filter((e) => new Date(e.date).getTime() < now);
  const featured = upcoming[0];

  return (
    <>
      {toast && (
        <div style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: '#1a1a2e', color: 'white', padding: '10px 20px', borderRadius: 12, fontWeight: 700, fontSize: 13, zIndex: 9999, boxShadow: '0 4px 20px rgba(0,0,0,.25)' }}>
          {toast}
        </div>
      )}
      <Topbar
        title="Etkinlikler"
        actions={
          <Wbtn size="sm" variant="primary" onClick={() => { resetForm(); setShowForm((v) => !v); }}>
            <Plus /> Yeni etkinlik
          </Wbtn>
        }
      />
      <div className="content">
        {featured && (
          <div
            style={{
              background: 'linear-gradient(135deg, #0B3D91, #A78BFA)',
              borderRadius: 20,
              padding: 28,
              color: 'white',
              marginBottom: 16,
              display: 'grid',
              gridTemplateColumns: '1.4fr 1fr',
              gap: 24,
            }}
          >
            <div>
              <div
                style={{
                  background: 'rgba(255,255,255,0.15)',
                  padding: '4px 10px',
                  borderRadius: 999,
                  fontSize: 11,
                  fontWeight: 700,
                  display: 'inline-block',
                  marginBottom: 12,
                }}
              >
                🚀 Öne çıkan
              </div>
              <h3 style={{ font: '800 28px/1.1 var(--font-display)', letterSpacing: '-0.02em', margin: '0 0 14px' }}>
                {featured.title}
              </h3>
              <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', fontSize: 13, fontWeight: 600, marginBottom: 18 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Calendar /> {format(new Date(featured.date), "d MMMM yyyy · HH:mm", { locale: tr })}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <MapPin /> {featured.location}
                </span>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.2)', borderRadius: 999, height: 8, overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${percent(featured.registrationCount ?? 0, featured.maxParticipants)}%`,
                    height: '100%',
                    background: '#FFCB3D',
                    borderRadius: 999,
                  }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 13, fontWeight: 600 }}>
                <span>
                  <b style={{ color: '#FFCB3D' }}>{featured.registrationCount ?? 0}</b> / {featured.maxParticipants ?? '∞'} kayıt
                </span>
                <span>
                  {featured.maxParticipants
                    ? `${Math.max(0, featured.maxParticipants - (featured.registrationCount ?? 0))} koltuk kaldı`
                    : 'Sınırsız kapasite'}
                </span>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, alignContent: 'center' }}>
              <HeroBtn onClick={() => showToast('Analiz özelliği yakında geliyor')}>📊 Analiz</HeroBtn>
              <HeroBtn>
                <Users /> Katılımcılar
              </HeroBtn>
              <HeroBtn onClick={() => showToast('Mail özelliği yakında geliyor')}>📧 Mail</HeroBtn>
              <HeroBtn onClick={() => showToast('QR check-in özelliği yakında geliyor')}>🎫 QR checkin</HeroBtn>
            </div>
          </div>
        )}

        {showForm && (
          <Panel style={{ marginBottom: 16 }}>
            <PanelHeader title={editingId ? 'Etkinliği düzenle' : 'Yeni etkinlik'} />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <input className="input" placeholder="Başlık" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              <input className="input" placeholder="Mekan" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
              <input className="input" type="datetime-local" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
              <input className="input" type="number" placeholder="Kapasite" min={0} value={form.maxParticipants} onChange={(e) => setForm({ ...form, maxParticipants: Math.max(0, Number(e.target.value)) })} />
              <textarea className="input" placeholder="Açıklama" style={{ gridColumn: '1 / -1' }} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            {error && (
              <div style={{ color: 'var(--danger)', fontSize: 13, marginTop: 10, fontWeight: 600 }}>{error}</div>
            )}
            <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
              <Wbtn variant="primary" onClick={save} disabled={saving}>
                {saving ? 'Kaydediliyor…' : editingId ? 'Değişiklikleri kaydet' : 'Etkinliği oluştur'}
              </Wbtn>
              <Wbtn onClick={() => { resetForm(); setShowForm(false); }}>İptal</Wbtn>
            </div>
          </Panel>
        )}

        <Panel>
          <PanelHeader
            title="Yaklaşan etkinlikler"
            actions={
              <>
                <Wbtn size="sm" variant={view === 'grid' ? 'primary' : 'default'} onClick={() => setView('grid')}>Grid</Wbtn>
                <Wbtn size="sm" variant={view === 'list' ? 'primary' : 'default'} onClick={() => setView('list')}>Liste</Wbtn>
              </>
            }
          />

          {upcoming.length === 0 && (
            <div style={{ color: 'var(--text-tertiary)', fontSize: 13, padding: '12px 0' }}>
              Yaklaşan etkinlik yok.
            </div>
          )}

          {view === 'grid' && upcoming.length > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }}>
              {upcoming.map((e, i) => {
                const color = CARD_COLORS[i % CARD_COLORS.length];
                const pct = percent(e.registrationCount ?? 0, e.maxParticipants);
                return (
                  <div
                    key={e.id}
                    style={{
                      border: '1px solid var(--border)',
                      borderRadius: 14,
                      padding: 16,
                      background: 'var(--surface)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: 11,
                          background: color,
                          display: 'grid',
                          placeItems: 'center',
                          color: 'white',
                        }}
                      >
                        <Calendar />
                      </div>
                      <Tag kind={pct >= 100 ? 'danger' : pct >= 80 ? 'warn' : 'success'}>
                        {pct >= 100 ? 'Dolu' : pct >= 80 ? 'Son yerler' : 'Açık'}
                      </Tag>
                    </div>
                    <h4 style={{ margin: 0, font: '700 15px/1.3 var(--font-display)' }}>{e.title}</h4>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Clock />
                      {format(new Date(e.date), "d MMMM · HH:mm", { locale: tr })}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <MapPin /> {e.location}
                    </div>
                    <div style={{ height: 6, background: 'var(--bg-muted)', borderRadius: 999, overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: color }} />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 600, color: 'var(--text-tertiary)' }}>
                      <span>{e.registrationCount ?? 0}/{e.maxParticipants} · %{pct}</span>
                      <Wbtn size="sm" onClick={() => startEdit(e)}><Edit /></Wbtn>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {view === 'list' && upcoming.length > 0 && (
            <EventsTable list={upcoming} onEdit={startEdit} />
          )}
        </Panel>

        <Panel style={{ marginTop: 16 }}>
          <PanelHeader title={`Geçmiş etkinlikler (${past.length})`} actions={<Wbtn size="sm">Tümü →</Wbtn>} />
          <EventsTable list={past} past />
        </Panel>
      </div>
    </>
  );
}

function EventsTable({ list, past, onEdit }: { list: Evt[]; past?: boolean; onEdit?: (e: Evt) => void }) {
  if (list.length === 0) {
    return <div style={{ color: 'var(--text-tertiary)', fontSize: 13, padding: '12px 0' }}>Kayıt yok.</div>;
  }
  return (
    <table className="table">
      <thead>
        <tr>
          <th style={{ width: 48 }}></th>
          <th>Etkinlik</th>
          <th>Tarih</th>
          <th>Mekan</th>
          <th>Katılım</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        {list.map((e, i) => {
          const color = CARD_COLORS[i % CARD_COLORS.length];
          const pct = percent(e.registrationCount ?? 0, e.maxParticipants);
          return (
            <tr key={e.id}>
              <td>
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 9,
                    background: color,
                    display: 'grid',
                    placeItems: 'center',
                    color: 'white',
                    fontWeight: 800,
                    fontSize: 14,
                  }}
                >
                  {e.title[0]}
                </div>
              </td>
              <td>
                <div style={{ fontWeight: 700 }}>{e.title}</div>
              </td>
              <td style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>
                {format(new Date(e.date), 'd MMM yyyy', { locale: tr })}
              </td>
              <td style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>{e.location}</td>
              <td>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 60, height: 4, background: 'var(--bg-muted)', borderRadius: 999, overflow: 'hidden' }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: color }} />
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 700 }}>{e.registrationCount ?? 0}/{e.maxParticipants}</span>
                </div>
              </td>
              <td>
                <Wbtn size="sm" onClick={past ? undefined : () => onEdit?.(e)} disabled={past}>
                  {past ? 'Rapor' : 'Düzenle'}
                </Wbtn>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function HeroBtn({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: '10px 12px',
        background: 'rgba(255,255,255,0.18)',
        border: '1px solid rgba(255,255,255,0.25)',
        color: 'white',
        borderRadius: 10,
        fontSize: 12,
        fontWeight: 700,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        cursor: 'pointer',
      }}
    >
      {children}
    </button>
  );
}

function percent(n: number, total: number) {
  if (!total) return 0;
  return Math.min(100, Math.round((n / total) * 100));
}
