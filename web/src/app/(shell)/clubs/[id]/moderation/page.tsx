'use client';
import { useEffect, useState, use } from 'react';
import api from '@/lib/api';
import Topbar from '@/components/shell/Topbar';
import { Panel, PanelHeader } from '@/components/ui/Panel';
import { Stat } from '@/components/ui/Stat';
import { Wbtn } from '@/components/ui/Wbtn';
import { Tag } from '@/components/ui/Tag';
import { Shield, EyeOff, Trash } from '@/components/shell/icons';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

type LogRow = {
  id: string;
  clubId: string;
  adminId: string;
  admin?: { fullName: string };
  targetType: 'ANNOUNCEMENT' | 'COMMENT' | 'CLUB_MESSAGE';
  targetId: string;
  action: 'HIDE' | 'DELETE';
  timestamp: string;
  reason?: string;
};

type TargetType = 'ANNOUNCEMENT' | 'COMMENT' | 'CLUB_MESSAGE';

const TARGET_LABELS: Record<TargetType, string> = {
  ANNOUNCEMENT: 'Duyuru',
  COMMENT: 'Yorum',
  CLUB_MESSAGE: 'Mesaj',
};

export default function ClubModerationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [targetType, setTargetType] = useState<TargetType>('ANNOUNCEMENT');
  const [targetId, setTargetId] = useState('');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 2500); };

  const loadLogs = async () => {
    try {
      const { data } = await api.get(`/moderation/logs/${id}`);
      setLogs(data);
    } catch {
      setLogs([]);
    }
  };

  useEffect(() => {
    loadLogs().finally(() => setLoading(false));
  }, [id]);

  const act = async (action: 'hide' | 'delete') => {
    const tid = targetId.trim();
    if (!tid) {
      showToast('Hedef ID gerekli');
      return;
    }
    if (action === 'delete' && !confirm('İçerik kalıcı olarak silinecek. Devam edilsin mi?')) return;
    setBusy(true);
    try {
      await api.post(`/moderation/${action}`, { clubId: id, targetType, targetId: tid });
      setTargetId('');
      showToast(action === 'hide' ? 'İçerik gizlendi' : 'İçerik silindi');
      await loadLogs();
    } catch (e) {
      showToast((e as { response?: { data?: { message?: string } } }).response?.data?.message || 'İşlem başarısız');
    } finally {
      setBusy(false);
    }
  };

  const hideCount = logs.filter((l) => l.action === 'HIDE').length;
  const delCount = logs.filter((l) => l.action === 'DELETE').length;

  return (
    <>
      {toast && (
        <div style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: '#1a1a2e', color: 'white', padding: '10px 20px', borderRadius: 12, fontWeight: 700, fontSize: 13, zIndex: 9999, boxShadow: '0 4px 20px rgba(0,0,0,.25)' }}>
          {toast}
        </div>
      )}

      <Topbar title="Moderasyon" />
      <div className="content">
        <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: 24 }}>
          <Stat primary label="Toplam aksiyon" value={logs.length} delta="Tüm zamanlar" />
          <Stat label="Gizlenen içerik" value={hideCount} delta="Yeniden gösterilebilir" />
          <Stat label="Silinen içerik" value={delCount} delta="Kalıcı" />
          <Stat label="Aktif moderatör" value={new Set(logs.map((l) => l.adminId)).size} delta="Ekip" />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
          <Panel>
            <PanelHeader title="Raporlanan içerik" subtitle="Kullanıcı şikayetleri" />
            <div style={{ color: 'var(--text-tertiary)', fontSize: 13, padding: '12px 0' }}>
              Raporlama sistemi henüz aktif değil. (Backend eksik — yakında)
            </div>
          </Panel>

          <Panel>
            <PanelHeader title="Manuel aksiyon" subtitle="Hedef ID ile içerik gizle veya sil" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div>
                <label style={{ font: '700 11px/1 var(--font-body)', letterSpacing: '0.06em', color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                  HEDEF TÜRÜ
                </label>
                <div style={{ display: 'flex', gap: 8 }}>
                  {(['ANNOUNCEMENT', 'COMMENT', 'CLUB_MESSAGE'] as TargetType[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTargetType(t)}
                      style={{
                        flex: 1,
                        padding: '8px 12px',
                        borderRadius: 8,
                        border: '1px solid var(--border)',
                        background: targetType === t ? 'color-mix(in oklab, var(--yeditepe-blue) 12%, transparent)' : 'transparent',
                        color: targetType === t ? 'var(--yeditepe-blue)' : 'var(--text-secondary)',
                        fontWeight: 700,
                        fontSize: 13,
                        cursor: 'pointer',
                      }}
                    >
                      {TARGET_LABELS[t]}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label style={{ font: '700 11px/1 var(--font-body)', letterSpacing: '0.06em', color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                  HEDEF ID
                </label>
                <input
                  className="input"
                  placeholder="UUID girin"
                  value={targetId}
                  onChange={(e) => setTargetId(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                <Wbtn onClick={() => act('hide')} disabled={busy || !targetId.trim()}>
                  <EyeOff /> Gizle
                </Wbtn>
                <Wbtn variant="danger" onClick={() => act('delete')} disabled={busy || !targetId.trim()}>
                  <Trash /> Sil
                </Wbtn>
              </div>
            </div>
          </Panel>
        </div>

        <Panel>
          <PanelHeader title="Moderasyon kayıtları" actions={<Wbtn size="sm">Dışa aktar</Wbtn>} />
          {loading ? (
            <div style={{ color: 'var(--text-tertiary)', fontSize: 13, padding: '16px 0' }}>Yükleniyor…</div>
          ) : logs.length === 0 ? (
            <div style={{ color: 'var(--text-tertiary)', fontSize: 13, padding: '16px 0' }}>
              Henüz moderasyon kaydı yok.
            </div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Aksiyon</th>
                  <th>Hedef</th>
                  <th>Admin</th>
                  <th>Zaman</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l.id}>
                    <td>
                      {l.action === 'HIDE' ? (
                        <Tag kind="warn">
                          <EyeOff /> Gizlendi
                        </Tag>
                      ) : (
                        <Tag kind="danger">
                          <Trash /> Silindi
                        </Tag>
                      )}
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>
                        {TARGET_LABELS[l.targetType] ?? l.targetType}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 600 }}>
                        #{l.targetId.slice(0, 8)}
                      </div>
                    </td>
                    <td style={{ fontWeight: 700, fontSize: 13 }}>
                      {l.admin?.fullName ?? '—'}
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>
                      {format(new Date(l.timestamp), "d MMM yyyy · HH:mm", { locale: tr })}
                    </td>
                    <td>
                      <Wbtn size="sm">
                        <Shield /> Detay
                      </Wbtn>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
      </div>
    </>
  );
}

