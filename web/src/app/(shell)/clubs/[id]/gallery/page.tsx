'use client';
import { useEffect, useRef, useState, use } from 'react';
import api from '@/lib/api';
import { absUrl } from '@/lib/media';
import Topbar from '@/components/shell/Topbar';
import { Panel, PanelHeader } from '@/components/ui/Panel';
import { Wbtn } from '@/components/ui/Wbtn';
import { Upload, Trash } from '@/components/shell/icons';

type Photo = { id: string; url: string; uploadedBy?: string; createdAt?: string; context?: string };

export default function GalleryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = () =>
    api
      .get(`/photos/club/${id}?context=GALLERY`)
      .then((r) => setPhotos(r.data))
      .catch(() => setPhotos([]));

  useEffect(() => {
    load();
  }, [id]);

  const pick = () => fileRef.current?.click();

  const upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setUploading(true);
    try {
      for (const f of files) {
        const fd = new FormData();
        fd.append('file', f);
        await api.post(`/photos/upload?clubId=${id}&context=GALLERY`, fd);
      }
      await load();
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const del = async (pid: string) => {
    if (!confirm('Silmek istediğine emin misin?')) return;
    await api.delete(`/photos/${pid}`);
    await load();
  };

  return (
    <>
      <Topbar
        title="Galeri"
        actions={
          <>
            <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={upload} />
            <Wbtn size="sm" variant="primary" onClick={pick} disabled={uploading}>
              <Upload /> {uploading ? 'Yükleniyor…' : 'Fotoğraf yükle'}
            </Wbtn>
          </>
        }
      />
      <div className="content">
        <Panel>
          <PanelHeader title={`${photos.length} fotoğraf`} subtitle="Kulüp galerisi · anı akışı" />
          {photos.length === 0 ? (
            <div style={{ color: 'var(--text-tertiary)', fontSize: 13, padding: '24px 0', textAlign: 'center' }}>
              Henüz fotoğraf yok. Yukarıdan yükleyebilirsin.
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 10 }}>
              {photos.map((p) => (
                <div
                  key={p.id}
                  style={{
                    position: 'relative',
                    aspectRatio: '1',
                    borderRadius: 12,
                    overflow: 'hidden',
                    background: 'var(--bg-muted)',
                  }}
                >
                  <img
                    src={absUrl(p.url)}
                    alt=""
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                  <button
                    onClick={() => del(p.id)}
                    title="Sil"
                    style={{
                      position: 'absolute',
                      top: 8,
                      right: 8,
                      width: 32,
                      height: 32,
                      borderRadius: 999,
                      border: 'none',
                      background: 'rgba(0,0,0,0.55)',
                      color: 'white',
                      cursor: 'pointer',
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    <Trash />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
