'use client';
import { useEffect, useState, use, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { absUrl } from '@/lib/media';
import { useAuth } from '@/lib/auth-context';
import { Wbtn } from '@/components/ui/Wbtn';
import { Avatar } from '@/components/ui/Avatar';
import { ChevronRight, Trash } from '@/components/shell/icons';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

type Msg = {
  id: string;
  body: string;
  createdAt: string;
  isHidden: boolean;
  isPinned: boolean;
  isAdminMessage?: boolean;
  user?: { id: string; fullName: string; profilePhoto?: string | null };
  role?: { name: string; color: string } | null;
};
type ListResponse = { pinned: Msg | null; messages: Msg[]; isBanned: boolean; isAdmin: boolean };
type Club = { id: string; name: string; logoUrl?: string | null; coverImageUrl?: string | null };

export default function ClubChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { user } = useAuth();

  const [club, setClub] = useState<Club | null>(null);
  const [pinned, setPinned] = useState<Msg | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [isBanned, setIsBanned] = useState(false);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [accessError, setAccessError] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const load = async () => {
    try {
      const { data } = await api.get<ListResponse>(`/clubs/${id}/messages?limit=50`);
      setPinned(data.pinned);
      setMessages(data.messages);
      setIsBanned(data.isBanned);
      setAccessError(null);
    } catch (e) {
      const err = e as { response?: { data?: { message?: string }; status?: number } };
      const status = err.response?.status;
      if (status === 401 || status === 403) {
        setAccessError(err.response?.data?.message || 'Bu sohbete erişebilmek için kulübe katılmalısın.');
      }
    }
  };

  useEffect(() => {
    api.get(`/clubs/${id}`).then((r) => setClub(r.data)).catch(() => {});
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages.length]);

  const send = async () => {
    const body = text.trim();
    if (!body) return;
    setSending(true);
    try {
      await api.post(`/clubs/${id}/messages`, { body });
      setText('');
      await load();
    } catch (e) {
      const err = e as { response?: { data?: { message?: string } } };
      alert(err.response?.data?.message || 'Mesaj gönderilemedi');
    } finally {
      setSending(false);
    }
  };

  const removeOwn = async (mid: string) => {
    if (!confirm('Mesaj silinsin mi?')) return;
    try {
      await api.delete(`/club-messages/${mid}`);
      await load();
    } catch (e) {
      const err = e as { response?: { data?: { message?: string } } };
      alert(err.response?.data?.message || 'Silinemedi');
    }
  };

  if (accessError) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'flex-start' }}>
        <Link
          href={`/discover/${id}`}
          style={{ fontSize: 13, color: 'var(--yeditepe-blue)', fontWeight: 700, textDecoration: 'none' }}
        >
          ← Kulüp sayfasına dön
        </Link>
        <div
          style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 16,
            padding: 24,
            color: 'var(--text-secondary)',
            fontSize: 14,
            lineHeight: 1.55,
          }}
        >
          {accessError}
        </div>
        <Wbtn variant="primary" onClick={() => router.push(`/discover/${id}`)}>
          Kulübe katıl
        </Wbtn>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <Link
          href={`/discover/${id}`}
          style={{ fontSize: 13, color: 'var(--text-tertiary)', fontWeight: 700, textDecoration: 'none' }}
        >
          ← Kulüp
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
          <Avatar
            src={club?.logoUrl}
            name={club?.name ?? 'Kulüp'}
            size={40}
            shape="rounded"
            cornerRadius={10}
            bg="var(--yeditepe-blue)"
            color="white"
          />
          <div style={{ flex: 1, minWidth: 0 }}>
            <h1 style={{ font: '700 18px/1.1 var(--font-display)', letterSpacing: '-0.02em', margin: 0 }}>
              {club?.name ?? 'Sohbet'}
            </h1>
            <div style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.6, marginTop: 2 }}>
              Kulüp sohbeti
            </div>
          </div>
        </div>
      </div>

      {/* Pinned */}
      {pinned && (
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 10,
            padding: 12,
            background: 'color-mix(in oklab, var(--accent-sunshine) 18%, transparent)',
            border: '1px solid color-mix(in oklab, var(--accent-sunshine) 40%, transparent)',
            borderRadius: 12,
          }}
        >
          <span style={{ fontSize: 16 }}>📌</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                fontSize: 10,
                fontWeight: 800,
                letterSpacing: 0.6,
                color: 'var(--warning)',
                textTransform: 'uppercase',
                marginBottom: 2,
              }}
            >
              Sabitlenmiş — {pinned.user?.fullName ?? 'Admin'}
            </div>
            <div style={{ fontSize: 13, color: 'var(--text)', lineHeight: 1.4, wordBreak: 'break-word' }}>
              {pinned.isHidden ? '[silindi]' : pinned.body}
            </div>
          </div>
        </div>
      )}

      {/* Messages */}
      <div
        ref={listRef}
        style={{
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 16,
          padding: 14,
          minHeight: 360,
          maxHeight: 'calc(100vh - 320px)',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        {messages.length === 0 ? (
          <div style={{ color: 'var(--text-tertiary)', fontSize: 13, textAlign: 'center', padding: 40 }}>
            Henüz mesaj yok. Sohbete ilk sen başla!
          </div>
        ) : (
          messages.map((m) => {
            const isOwn = !!user && m.user?.id === user.id;
            return (
              <div
                key={m.id}
                style={{
                  display: 'flex',
                  alignItems: 'flex-end',
                  gap: 8,
                  flexDirection: isOwn ? 'row-reverse' : 'row',
                }}
              >
                {!isOwn && (
                  <Avatar src={m.user?.profilePhoto} name={m.user?.fullName} size={32} />
                )}
                <div style={{ maxWidth: '70%', minWidth: 0 }}>
                  {!isOwn && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4, flexWrap: 'wrap' }}>
                      {m.role ? (
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: 999,
                            fontSize: 10,
                            fontWeight: 700,
                            background: `color-mix(in oklab, ${m.role.color} 16%, transparent)`,
                            color: m.role.color,
                          }}
                        >
                          {m.role.name}
                        </span>
                      ) : m.isAdminMessage ? (
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: 999,
                            fontSize: 10,
                            fontWeight: 700,
                            background: 'var(--yeditepe-blue-50)',
                            color: 'var(--yeditepe-blue)',
                          }}
                        >
                          Admin
                        </span>
                      ) : null}
                      <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text)' }}>
                        {m.user?.fullName ?? 'Kullanıcı'}
                      </span>
                    </div>
                  )}
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '9px 12px',
                      borderRadius: 14,
                      background: isOwn
                        ? 'var(--yeditepe-blue)'
                        : m.isPinned
                          ? 'color-mix(in oklab, var(--accent-sunshine) 18%, transparent)'
                          : 'var(--bg-subtle)',
                      border: isOwn
                        ? 'none'
                        : `1px solid ${m.isPinned ? 'color-mix(in oklab, var(--accent-sunshine) 40%, transparent)' : 'var(--border)'}`,
                      color: isOwn ? 'white' : 'var(--text)',
                      fontSize: 13,
                      lineHeight: 1.45,
                      wordBreak: 'break-word',
                      whiteSpace: 'pre-wrap',
                      opacity: m.isHidden ? 0.6 : 1,
                      fontStyle: m.isHidden ? 'italic' : 'normal',
                    }}
                  >
                    {m.isPinned && !isOwn && <span style={{ color: 'var(--warning)', fontSize: 11 }}>📌</span>}
                    {m.body}
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      marginTop: 4,
                      justifyContent: isOwn ? 'flex-end' : 'flex-start',
                    }}
                  >
                    <span style={{ fontSize: 10, color: 'var(--text-tertiary)', fontWeight: 600 }}>
                      {format(new Date(m.createdAt), 'd MMM · HH:mm', { locale: tr })}
                    </span>
                    {isOwn && !m.isHidden && (
                      <button
                        onClick={() => removeOwn(m.id)}
                        title="Mesajı sil"
                        style={{
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          cursor: 'pointer',
                          color: 'var(--text-tertiary)',
                          display: 'inline-flex',
                          alignItems: 'center',
                        }}
                      >
                        <Trash className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Input */}
      {isBanned ? (
        <div
          style={{
            background: 'color-mix(in oklab, var(--danger) 10%, transparent)',
            border: '1px solid color-mix(in oklab, var(--danger) 28%, transparent)',
            borderRadius: 12,
            padding: 12,
            fontSize: 13,
            fontWeight: 600,
            color: 'var(--danger)',
          }}
        >
          Sohbete yazma yetkin susturulmuş. Kulüp yöneticisiyle iletişime geç.
        </div>
      ) : (
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            placeholder="Mesaj yaz…"
            disabled={sending}
            style={{
              flex: 1,
              padding: '10px 12px',
              borderRadius: 10,
              border: '1px solid var(--border)',
              background: 'var(--surface)',
              color: 'var(--text)',
              fontSize: 14,
              fontFamily: 'var(--font-body)',
              outline: 'none',
            }}
            onFocus={(e) => (e.currentTarget.style.outline = '2px solid var(--yeditepe-blue-200)')}
            onBlur={(e) => (e.currentTarget.style.outline = 'none')}
          />
          <Wbtn variant="primary" onClick={send} disabled={sending || !text.trim()}>
            <span>Gönder</span>
            <ChevronRight className="w-4 h-4" />
          </Wbtn>
        </div>
      )}
    </div>
  );
}
