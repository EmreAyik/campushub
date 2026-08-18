'use client';
import { useEffect, useState, use, useRef } from 'react';
import api from '@/lib/api';
import { absUrl } from '@/lib/media';
import { formatRelative } from '@/lib/time';
import Topbar from '@/components/shell/Topbar';
import { Panel, PanelHeader } from '@/components/ui/Panel';
import { Tag } from '@/components/ui/Tag';
import { Wbtn } from '@/components/ui/Wbtn';
import { Bell, Plus, Trash, Edit, MoreHorizontal, Upload, X, Check } from '@/components/shell/icons';

type Ann = {
  id: string;
  title: string;
  body: string;
  category: 'URGENT' | 'EVENT' | 'GENERAL';
  publishedAt: string;
  photoUrl?: string;
};

const CATS: { id: Ann['category']; label: string; color: string; icon: string }[] = [
  { id: 'URGENT', label: 'Acil', color: '#FF5B5B', icon: '🚨' },
  { id: 'EVENT', label: 'Etkinlik', color: '#A78BFA', icon: '🎉' },
  { id: 'GENERAL', label: 'Genel', color: '#2DD4BF', icon: '📢' },
];

export default function ClubAnnouncementsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [list, setList] = useState<Ann[]>([]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<Ann['category']>('GENERAL');
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [imageUploading, setImageUploading] = useState(false);
  const imageRef = useRef<HTMLInputElement>(null);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState('');
  const [filterCat, setFilterCat] = useState<Ann['category'] | 'ALL'>('ALL');
  const [showFilter, setShowFilter] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editBody, setEditBody] = useState('');
  const [editSaving, setEditSaving] = useState(false);
  const [toast, setToast] = useState('');

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 2500); };

  const load = async () => {
    try {
      const { data } = await api.get(`/announcements/club/${id}`);
      setList(data);
    } catch {
      setList([]);
    }
  };

  useEffect(() => { load(); }, [id]);

  const pickImage = () => imageRef.current?.click();

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const { data } = await api.post(`/photos/upload?clubId=${id}&context=ANNOUNCEMENT`, fd);
      setPhotoUrl(data.url);
    } catch {
      showToast('Görsel yüklenemedi');
    } finally {
      setImageUploading(false);
      if (imageRef.current) imageRef.current.value = '';
    }
  };

  const publish = async () => {
    if (!title.trim() || !body.trim()) {
      setError('Başlık ve içerik zorunlu.');
      return;
    }
    setPosting(true);
    setError('');
    try {
      await api.post(`/announcements/club/${id}`, { title, body, category, ...(photoUrl ? { photoUrl } : {}) });
      setTitle('');
      setBody('');
      setCategory('GENERAL');
      setPhotoUrl(null);
      await load();
    } catch (err) {
      setError(
        (err as { response?: { data?: { message?: string } } }).response?.data?.message || 'Yayınlanamadı'
      );
    } finally {
      setPosting(false);
    }
  };

  const remove = async (annId: string) => {
    if (!confirm('Duyuruyu silmek istediğine emin misin?')) return;
    try {
      await api.delete(`/announcements/${annId}`);
      await load();
    } catch {
      alert('Silinemedi');
    }
  };

  const startEdit = (a: Ann) => {
    setEditId(a.id);
    setEditTitle(a.title);
    setEditBody(a.body);
  };

  const saveEdit = async () => {
    if (!editId) return;
    setEditSaving(true);
    try {
      await api.patch(`/announcements/${editId}`, { title: editTitle, body: editBody });
      setEditId(null);
      await load();
    } catch {
      showToast('Güncellenemedi');
    } finally {
      setEditSaving(false);
    }
  };

  const filtered = filterCat === 'ALL' ? list : list.filter((a) => a.category === filterCat);

  return (
    <>
      {toast && (
        <div style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: '#1a1a2e', color: 'white', padding: '10px 20px', borderRadius: 12, fontWeight: 700, fontSize: 13, zIndex: 9999, boxShadow: '0 4px 20px rgba(0,0,0,.25)' }}>
          {toast}
        </div>
      )}
      <Topbar title="Duyurular" />
      <div className="content">
        <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: 16 }}>
          <div>
            <Panel>
              <PanelHeader
                title="Yeni duyuru oluştur"
                subtitle="Üyelere anında push bildirimi gönderilir"
                actions={<Tag kind="warn">Taslak</Tag>}
              />

              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <label style={{ font: '700 12px/1 var(--font-body)', letterSpacing: '0.06em', color: 'var(--text-secondary)', display: 'block', marginBottom: 8 }}>
                    KATEGORİ
                  </label>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {CATS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setCategory(c.id)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '8px 12px',
                          borderRadius: 10,
                          border: `1.5px solid ${category === c.id ? c.color : 'var(--border)'}`,
                          background: category === c.id ? `color-mix(in oklab, ${c.color} 14%, transparent)` : 'var(--bg-subtle)',
                          color: category === c.id ? c.color : 'var(--text-secondary)',
                          cursor: 'pointer',
                          font: '700 13px/1 var(--font-body)',
                        }}
                      >
                        <span>{c.icon}</span> {c.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label style={{ font: '700 12px/1 var(--font-body)', letterSpacing: '0.06em', color: 'var(--text-secondary)', display: 'block', marginBottom: 8 }}>
                    BAŞLIK
                  </label>
                  <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Duyuru başlığı" />
                </div>

                <div>
                  <label style={{ font: '700 12px/1 var(--font-body)', letterSpacing: '0.06em', color: 'var(--text-secondary)', display: 'block', marginBottom: 8 }}>
                    İÇERİK
                  </label>
                  <textarea className="input" rows={6} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Duyurunun detaylı metni..." />
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 600 }}>
                    <span>Markdown desteklenir</span>
                    <span>{body.length} / 500 karakter</span>
                  </div>
                </div>

                <div>
                  <label style={{ font: '700 12px/1 var(--font-body)', letterSpacing: '0.06em', color: 'var(--text-secondary)', display: 'block', marginBottom: 8 }}>
                    GÖRSEL (OPSİYONEL)
                  </label>
                  <input ref={imageRef} type="file" accept="image/*" hidden onChange={handleImageChange} />
                  {photoUrl ? (
                    <div style={{ position: 'relative', borderRadius: 12, overflow: 'hidden', aspectRatio: '16/9' }}>
                      <img src={absUrl(photoUrl)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                      <button
                        type="button"
                        onClick={() => setPhotoUrl(null)}
                        style={{ position: 'absolute', top: 8, right: 8, width: 32, height: 32, borderRadius: 999, border: 'none', background: 'rgba(0,0,0,.55)', color: 'white', cursor: 'pointer', display: 'grid', placeItems: 'center' }}
                      >
                        <X />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={pickImage}
                      disabled={imageUploading}
                      style={{
                        width: '100%',
                        border: '1.5px dashed var(--border)',
                        borderRadius: 12,
                        padding: '24px 20px',
                        textAlign: 'center',
                        color: 'var(--text-tertiary)',
                        background: 'var(--bg-subtle)',
                        cursor: 'pointer',
                      }}
                    >
                      <Upload />
                      <div style={{ fontSize: 13, fontWeight: 700, margin: '8px 0 4px', color: 'var(--text-secondary)' }}>
                        {imageUploading ? 'Yükleniyor…' : 'Tıkla veya görsel sürükle'}
                      </div>
                      <div style={{ fontSize: 11, fontWeight: 600 }}>PNG, JPG · max 5MB · 16:9 önerilir</div>
                    </button>
                  )}
                </div>

                {error && (
                  <div
                    style={{
                      background: 'color-mix(in oklab, var(--danger) 10%, transparent)',
                      color: 'var(--danger)',
                      padding: '10px 12px',
                      borderRadius: 10,
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                  >
                    {error}
                  </div>
                )}

                <div style={{ display: 'flex', gap: 10 }}>
                  <Wbtn variant="primary" onClick={publish} disabled={posting}>
                    <Bell /> {posting ? 'Gönderiliyor…' : 'Yayınla + Bildirim'}
                  </Wbtn>
                </div>
              </div>
            </Panel>

            <Panel style={{ marginTop: 16 }}>
              <PanelHeader
                title="Son yayınlananlar"
                actions={
                  <div style={{ position: 'relative' }}>
                    <Wbtn size="sm" onClick={() => setShowFilter((v) => !v)}>
                      {filterCat === 'ALL' ? 'Filtrele' : `${CATS.find((c) => c.id === filterCat)?.icon} ${CATS.find((c) => c.id === filterCat)?.label}`}
                    </Wbtn>
                    {showFilter && (
                      <div style={{ position: 'absolute', right: 0, top: '110%', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 8, zIndex: 100, minWidth: 160, boxShadow: '0 4px 20px rgba(0,0,0,.12)' }}>
                        <FilterOption active={filterCat === 'ALL'} label="Tümü" onClick={() => { setFilterCat('ALL'); setShowFilter(false); }} />
                        {CATS.map((c) => (
                          <FilterOption key={c.id} active={filterCat === c.id} label={`${c.icon} ${c.label}`} onClick={() => { setFilterCat(c.id); setShowFilter(false); }} />
                        ))}
                      </div>
                    )}
                  </div>
                }
              />
              {editId && (
                <div style={{ marginBottom: 16, padding: 14, border: '1.5px solid var(--yeditepe-blue)', borderRadius: 12, background: 'color-mix(in oklab, var(--yeditepe-blue) 5%, transparent)' }}>
                  <div style={{ font: '700 12px/1 var(--font-body)', color: 'var(--text-secondary)', marginBottom: 8, letterSpacing: '0.06em' }}>DÜZENLEME MODU</div>
                  <input className="input" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} style={{ marginBottom: 8 }} />
                  <textarea className="input" rows={4} value={editBody} onChange={(e) => setEditBody(e.target.value)} />
                  <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                    <Wbtn variant="primary" size="sm" onClick={saveEdit} disabled={editSaving}>
                      <Check /> {editSaving ? 'Kaydediliyor…' : 'Kaydet'}
                    </Wbtn>
                    <Wbtn size="sm" onClick={() => setEditId(null)}>
                      <X /> İptal
                    </Wbtn>
                  </div>
                </div>
              )}
              <PublishedList list={filtered} onDelete={remove} onEdit={startEdit} onMore={() => showToast('Paylaşma özelliği yakında geliyor')} />
            </Panel>
          </div>

          <div>
            <Panel>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h3 style={{ font: '700 13px/1 var(--font-display)', margin: 0 }}>📱 Canlı önizleme</h3>
                <span style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 600 }}>Mobile</span>
              </div>
              <LivePreview title={title} body={body} category={category} photoUrl={photoUrl} />
              <div
                style={{
                  marginTop: 16,
                  padding: 12,
                  background: 'color-mix(in oklab, var(--warning) 10%, transparent)',
                  borderRadius: 10,
                  fontSize: 11,
                  color: 'var(--text-secondary)',
                  lineHeight: 1.4,
                }}
              >
                <b style={{ color: 'var(--warning)' }}>⚠ Dikkat:</b> &quot;Acil&quot; kategorisi tüm üyelerin telefonunda kilit ekranı bildirimi tetikler. Günde max 3 acil duyuru.
              </div>
            </Panel>
          </div>
        </div>
      </div>
    </>
  );
}

function FilterOption({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: 'block',
        width: '100%',
        textAlign: 'left',
        padding: '8px 10px',
        borderRadius: 8,
        border: 'none',
        background: active ? 'color-mix(in oklab, var(--yeditepe-blue) 12%, transparent)' : 'transparent',
        color: active ? 'var(--yeditepe-blue)' : 'var(--text-secondary)',
        fontWeight: 700,
        fontSize: 13,
        cursor: 'pointer',
      }}
    >
      {label}
    </button>
  );
}

function PublishedList({
  list,
  onDelete,
  onEdit,
  onMore,
}: {
  list: Ann[];
  onDelete: (id: string) => void;
  onEdit: (a: Ann) => void;
  onMore: () => void;
}) {
  if (list.length === 0) {
    return (
      <div style={{ color: 'var(--text-tertiary)', fontSize: 13, padding: '12px 0' }}>
        Henüz yayınlanan duyuru yok.
      </div>
    );
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {list.map((a) => {
        const cat = CATS.find((c) => c.id === a.category) ?? CATS[2];
        return (
          <div
            key={a.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              padding: '14px 0',
              borderBottom: '1px solid var(--border)',
            }}
          >
            <div style={{ width: 4, alignSelf: 'stretch', borderRadius: 4, background: cat.color, flexShrink: 0 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <h4 style={{ font: '700 14px/1.25 var(--font-display)', margin: '0 0 4px' }}>{a.title}</h4>
              <div style={{ fontSize: 12, color: 'var(--text-tertiary)', fontWeight: 600 }}>
                {cat.icon} {cat.label} · {formatRelative(a.publishedAt)}
              </div>
            </div>
            {a.photoUrl && (
              <img src={absUrl(a.photoUrl)} alt="" style={{ width: 56, height: 42, objectFit: 'cover', borderRadius: 8, flexShrink: 0 }} />
            )}
            <div style={{ display: 'flex', gap: 6 }}>
              <Wbtn size="sm" title="Düzenle" onClick={() => onEdit(a)}><Edit /></Wbtn>
              <Wbtn size="sm" onClick={() => onDelete(a.id)} title="Sil"><Trash /></Wbtn>
              <Wbtn size="sm" title="Daha fazla" onClick={onMore}><MoreHorizontal /></Wbtn>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function LivePreview({ title, body, category, photoUrl }: { title: string; body: string; category: Ann['category']; photoUrl?: string | null }) {
  const cat = CATS.find((c) => c.id === category) ?? CATS[2];
  return (
    <div
      style={{
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 14,
        padding: 14,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <div
          style={{
            width: 32,
            height: 32,
            borderRadius: 8,
            background: 'var(--yeditepe-blue)',
            color: 'white',
            display: 'grid',
            placeItems: 'center',
            fontWeight: 800,
            fontSize: 14,
          }}
        >
          C
        </div>
        <div style={{ fontSize: 13, fontWeight: 700, flex: 1 }}>Kulüp</div>
        <div style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 600 }}>şimdi</div>
      </div>
      <div
        style={{
          background: `color-mix(in oklab, ${cat.color} 14%, transparent)`,
          color: cat.color,
          padding: '3px 8px',
          borderRadius: 6,
          fontSize: 10,
          fontWeight: 800,
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          display: 'inline-block',
          marginBottom: 8,
        }}
      >
        {cat.icon} {cat.label}
      </div>
      <h4 style={{ margin: '0 0 6px', font: '700 15px/1.25 var(--font-display)' }}>
        {title || 'Duyuru başlığı'}
      </h4>
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
        {body || 'Duyurunun metni burada görünecek...'}
      </p>
      {photoUrl && (
        <img src={absUrl(photoUrl)} alt="" style={{ width: '100%', borderRadius: 8, marginTop: 10, objectFit: 'cover', maxHeight: 120 }} />
      )}
    </div>
  );
}

