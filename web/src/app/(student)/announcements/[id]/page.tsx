'use client';
import { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { absUrl } from '@/lib/media';
import { Wbtn } from '@/components/ui/Wbtn';
import { Tag } from '@/components/ui/Tag';
import { Avatar } from '@/components/ui/Avatar';
import { EyeOff, Trash } from '@/components/shell/icons';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

type Club = { id: string; name: string; logoUrl?: string | null; logoPhoto?: string | null };
type Ann = {
  id: string;
  title: string;
  body: string;
  category: 'URGENT' | 'EVENT' | 'GENERAL' | string;
  publishedAt: string;
  photoUrl?: string;
  club?: Club;
};
type Comment = {
  id: string;
  body: string;
  createdAt: string;
  user?: { id: string; fullName: string; profilePhoto?: string };
};

export default function AnnouncementDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { user, token } = useAuth();
  const [ann, setAnn] = useState<Ann | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const isAdmin = user?.role === 'CLUB_ADMIN' || user?.role === 'SUPER_ADMIN';

  const load = async () => {
    try {
      const [a, c] = await Promise.all([
        api.get(`/announcements/${id}`).then((r) => r.data),
        api.get(`/comments/announcement/${id}`).then((r) => r.data).catch(() => []),
      ]);
      setAnn(a);
      setComments(c);
    } catch {
      setAnn(null);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const submit = async () => {
    const text = body.trim();
    if (!text || !token) return;
    setSending(true);
    try {
      await api.post(`/comments/announcement/${id}`, { body: text });
      setBody('');
      await load();
    } catch (e) {
      alert((e as { response?: { data?: { message?: string } } }).response?.data?.message || 'Yorum gönderilemedi');
    } finally {
      setSending(false);
    }
  };

  const remove = async (cid: string) => {
    if (!confirm('Yorum silinsin mi?')) return;
    try {
      await api.delete(`/comments/${cid}`);
      await load();
    } catch {
      alert('Yorum silinemedi');
    }
  };

  const moderateAnn = async (action: 'hide' | 'delete') => {
    if (!ann?.club?.id) return;
    if (action === 'delete' && !confirm('Duyuru kalıcı olarak silinsin mi?')) return;
    if (action === 'hide' && !confirm('Duyuru gizlensin mi?')) return;
    try {
      await api.post(`/moderation/${action}`, {
        clubId: ann.club.id,
        targetType: 'ANNOUNCEMENT',
        targetId: ann.id,
      });
      router.push(`/discover/${ann.club.id}`);
    } catch (e) {
      alert((e as { response?: { data?: { message?: string } } }).response?.data?.message || 'İşlem başarısız');
    }
  };

  const moderateComment = async (cid: string, action: 'hide' | 'delete') => {
    if (!ann?.club?.id) return;
    if (action === 'delete' && !confirm('Yorum kalıcı olarak silinsin mi?')) return;
    if (action === 'hide' && !confirm('Yorum gizlensin mi?')) return;
    try {
      await api.post(`/moderation/${action}`, {
        clubId: ann.club.id,
        targetType: 'COMMENT',
        targetId: cid,
      });
      await load();
    } catch (e) {
      alert((e as { response?: { data?: { message?: string } } }).response?.data?.message || 'İşlem başarısız');
    }
  };

  if (!ann) return <div style={{ padding: 40, color: 'var(--text-tertiary)' }}>Yükleniyor…</div>;

  const catLabel = ann.category === 'URGENT' ? 'Acil' : ann.category === 'EVENT' ? 'Etkinlik' : 'Genel';
  const catKind: 'danger' | 'success' | 'default' =
    ann.category === 'URGENT' ? 'danger' : ann.category === 'EVENT' ? 'success' : 'default';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 20, padding: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          {ann.club && (
            <Link
              href={`/discover/${ann.club.id}`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                textDecoration: 'none',
                color: 'inherit',
              }}
            >
              <Avatar
                src={ann.club.logoUrl ?? ann.club.logoPhoto}
                name={ann.club.name}
                size={36}
                shape="rounded"
                cornerRadius={10}
                bg="var(--yeditepe-blue)"
                color="white"
              />
              <div style={{ fontSize: 14, fontWeight: 700 }}>{ann.club.name}</div>
            </Link>
          )}
          <Tag kind={catKind}>{catLabel}</Tag>
          <span style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 600, marginLeft: 'auto' }}>
            {format(new Date(ann.publishedAt), 'd MMM yyyy · HH:mm', { locale: tr })}
          </span>
          {isAdmin && (
            <div style={{ display: 'flex', gap: 6 }}>
              <Wbtn size="sm" onClick={() => moderateAnn('hide')} title="Gizle">
                <EyeOff />
              </Wbtn>
              <Wbtn size="sm" variant="danger" onClick={() => moderateAnn('delete')} title="Sil">
                <Trash />
              </Wbtn>
            </div>
          )}
        </div>
        <h1 style={{ font: '800 26px/1.2 var(--font-display)', letterSpacing: '-0.02em', margin: '0 0 10px' }}>
          {ann.title}
        </h1>
        <p style={{ color: 'var(--text)', fontSize: 15, lineHeight: 1.6, margin: 0, whiteSpace: 'pre-wrap' }}>
          {ann.body}
        </p>
        {ann.photoUrl && (
          <img
            src={absUrl(ann.photoUrl)}
            alt=""
            style={{ width: '100%', borderRadius: 14, marginTop: 16, objectFit: 'cover', maxHeight: 420, display: 'block' }}
          />
        )}
      </div>

      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 20, padding: 20 }}>
        <h2 style={{ font: '800 16px/1 var(--font-display)', margin: '0 0 14px' }}>
          Yorumlar ({comments.length})
        </h2>

        {token ? (
          <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            <textarea
              className="input"
              placeholder="Yorum yaz…"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={2}
              style={{ flex: 1, resize: 'vertical', minHeight: 44 }}
            />
            <Wbtn variant="primary" onClick={submit} disabled={sending || !body.trim()}>
              {sending ? '…' : 'Gönder'}
            </Wbtn>
          </div>
        ) : (
          <div
            style={{
              padding: 12,
              background: 'var(--bg-subtle)',
              borderRadius: 10,
              fontSize: 13,
              color: 'var(--text-tertiary)',
              marginBottom: 16,
              textAlign: 'center',
            }}
          >
            Yorum yapabilmek için giriş yap.
          </div>
        )}

        {comments.length === 0 ? (
          <div style={{ color: 'var(--text-tertiary)', fontSize: 13, padding: '12px 0', textAlign: 'center' }}>
            Henüz yorum yok. İlk yorumu sen yap!
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {comments.map((c) => {
              const isOwn = !!user && c.user?.id === user.id;
              return (
                <div
                  key={c.id}
                  style={{
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                    padding: 12,
                    display: 'flex',
                    gap: 10,
                  }}
                >
                  <Avatar src={c.user?.profilePhoto} name={c.user?.fullName} size={36} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 13, fontWeight: 700 }}>{c.user?.fullName ?? 'Kullanıcı'}</span>
                      <span style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 600 }}>
                        {format(new Date(c.createdAt), 'd MMM · HH:mm', { locale: tr })}
                      </span>
                      <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
                        {isAdmin && (
                          <>
                            <button
                              type="button"
                              onClick={() => moderateComment(c.id, 'hide')}
                              style={{ border: 'none', background: 'none', color: 'var(--text-tertiary)', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}
                            >
                              Gizle
                            </button>
                            <button
                              type="button"
                              onClick={() => moderateComment(c.id, 'delete')}
                              style={{ border: 'none', background: 'none', color: 'var(--danger)', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}
                            >
                              Mod sil
                            </button>
                          </>
                        )}
                        {isOwn && !isAdmin && (
                          <button
                            type="button"
                            onClick={() => remove(c.id)}
                            style={{
                              border: 'none',
                              background: 'none',
                              color: 'var(--danger)',
                              fontSize: 11,
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            Sil
                          </button>
                        )}
                        {isOwn && isAdmin && (
                          <button
                            type="button"
                            onClick={() => remove(c.id)}
                            style={{
                              border: 'none',
                              background: 'none',
                              color: 'var(--danger)',
                              fontSize: 11,
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            Sil (Sahip)
                          </button>
                        )}
                      </div>
                    </div>
                    <p style={{ fontSize: 13, color: 'var(--text)', lineHeight: 1.5, margin: '4px 0 0', whiteSpace: 'pre-wrap' }}>
                      {c.body}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
