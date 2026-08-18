'use client';
import { useEffect, useState, use, useRef } from 'react';
import api from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import Topbar from '@/components/shell/Topbar';
import { Panel } from '@/components/ui/Panel';
import { Wbtn } from '@/components/ui/Wbtn';
import { Avatar } from '@/components/ui/Avatar';
import { MoreHorizontal, X } from '@/components/shell/icons';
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
type Ban = { membershipId: string; userId: string; fullName: string; chatBannedAt: string };

export default function ClubMessagesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user } = useAuth();
  const [pinned, setPinned] = useState<Msg | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [isBanned, setIsBanned] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [bans, setBans] = useState<Ban[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [menuFlip, setMenuFlip] = useState<'up' | 'down'>('up');
  const [showBans, setShowBans] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const toggleMenu = (mid: string, e: React.MouseEvent<HTMLButtonElement>) => {
    if (openMenu === mid) {
      setOpenMenu(null);
      return;
    }
    const btn = e.currentTarget;
    const btnRect = btn.getBoundingClientRect();
    const listRect = listRef.current?.getBoundingClientRect();
    const MENU_HEIGHT = 220;
    if (listRect && btnRect.top - listRect.top < MENU_HEIGHT) {
      setMenuFlip('down');
    } else {
      setMenuFlip('up');
    }
    setOpenMenu(mid);
  };

  const load = async () => {
    try {
      const { data } = await api.get<ListResponse>(`/clubs/${id}/messages?limit=50`);
      setPinned(data.pinned);
      setMessages(data.messages);
      setIsBanned(data.isBanned);
      setIsAdmin(data.isAdmin);
      if (data.isAdmin) {
        const bansRes = await api.get<Ban[]>(`/clubs/${id}/chat-bans`).catch(() => ({ data: [] }));
        setBans(bansRes.data);
      }
    } catch {
      setMessages([]);
    }
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [id]);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages.length]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const send = async () => {
    const body = text.trim();
    if (!body) return;
    setSending(true);
    try {
      await api.post(`/clubs/${id}/messages`, { body });
      setText('');
      await load();
    } catch (e) {
      alert((e as { response?: { data?: { message?: string } } }).response?.data?.message || 'Mesaj gönderilemedi');
    } finally {
      setSending(false);
    }
  };

  const action = async (mid: string, fn: () => Promise<unknown>) => {
    setOpenMenu(null);
    try {
      await fn();
      await load();
    } catch (e) {
      alert((e as { response?: { data?: { message?: string } } }).response?.data?.message || 'İşlem başarısız');
    }
  };

  const hide = (mid: string) => action(mid, () => api.patch(`/club-messages/${mid}/hide`));
  const unhide = (mid: string) => action(mid, () => api.patch(`/club-messages/${mid}/unhide`));
  const pin = (mid: string) => action(mid, () => api.patch(`/club-messages/${mid}/pin`));
  const unpin = (mid: string) => action(mid, () => api.patch(`/club-messages/${mid}/unpin`));
  const remove = (mid: string) => {
    if (!confirm('Mesajı kalıcı olarak sil?')) return;
    return action(mid, () => api.delete(`/club-messages/${mid}`));
  };
  const ban = (m: Msg) => {
    if (!m.user?.id) return;
    if (!confirm(`${m.user.fullName} susturulsun mu?`)) return;
    action(m.id, () => api.post(`/clubs/${id}/chat-bans/${m.user!.id}`));
  };
  const unban = async (uid: string) => {
    try {
      await api.delete(`/clubs/${id}/chat-bans/${uid}`);
      await load();
    } catch {
      alert('Susturma kaldırılamadı');
    }
  };

  return (
    <>
      <Topbar
        title="Kulüp sohbeti"
        actions={
          isAdmin ? (
            <Wbtn size="sm" onClick={() => setShowBans((v) => !v)}>
              Susturulanlar ({bans.length})
            </Wbtn>
          ) : null
        }
      />
      <div className="content">
        {showBans && isAdmin && (
          <Panel style={{ marginBottom: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <div style={{ font: '700 13px/1 var(--font-display)' }}>Susturulan üyeler</div>
              <button
                type="button"
                onClick={() => setShowBans(false)}
                style={{ border: 'none', background: 'transparent', color: 'var(--text-tertiary)', cursor: 'pointer' }}
              >
                <X />
              </button>
            </div>
            {bans.length === 0 ? (
              <div style={{ color: 'var(--text-tertiary)', fontSize: 13 }}>Susturulan üye yok.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {bans.map((b) => (
                  <div
                    key={b.userId}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 12px',
                      border: '1px solid var(--border)',
                      borderRadius: 10,
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700 }}>{b.fullName}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 600 }}>
                        {format(new Date(b.chatBannedAt), 'd MMM · HH:mm', { locale: tr })}
                      </div>
                    </div>
                    <Wbtn size="sm" onClick={() => unban(b.userId)}>
                      Susturmayı kaldır
                    </Wbtn>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        )}

        <Panel>
          {pinned && (
            <div
              style={{
                marginBottom: 14,
                padding: 12,
                borderRadius: 12,
                background: 'color-mix(in oklab, var(--accent-sunshine, #FFCB3D) 18%, transparent)',
                border: '1px solid color-mix(in oklab, var(--accent-sunshine, #FFCB3D) 35%, transparent)',
                display: 'flex',
                gap: 10,
                alignItems: 'flex-start',
              }}
            >
              <span style={{ fontSize: 18 }}>📌</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.06em', color: 'var(--text-secondary)', marginBottom: 4 }}>
                  SABİTLENMİŞ MESAJ — {pinned.user?.fullName}
                </div>
                <div style={{ fontSize: 13, lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
                  {pinned.isHidden ? '[silindi]' : pinned.body}
                </div>
              </div>
              {isAdmin && (
                <Wbtn size="sm" onClick={() => unpin(pinned.id)}>
                  Sabiti kaldır
                </Wbtn>
              )}
            </div>
          )}

          <div
            ref={listRef}
            style={{
              maxHeight: 540,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              padding: '4px 4px 14px',
            }}
          >
            {messages.length === 0 ? (
              <div style={{ color: 'var(--text-tertiary)', fontSize: 13, padding: '40px 0', textAlign: 'center' }}>
                Henüz mesaj yok. Sohbete ilk sen başla!
              </div>
            ) : (
              messages.map((m) => {
                const isOwn = !!user && m.user?.id === user.id;
                const canModerate = isAdmin && !isOwn;
                const canRemoveOwn = isOwn;
                const showMenu = canModerate || canRemoveOwn;
                return (
                  <div
                    key={m.id}
                    style={{
                      display: 'flex',
                      flexDirection: isOwn ? 'row-reverse' : 'row',
                      gap: 8,
                      alignItems: 'flex-end',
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
                                fontWeight: 800,
                                background: `${m.role.color}22`,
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
                                fontWeight: 800,
                                background: 'color-mix(in oklab, var(--yeditepe-blue) 14%, transparent)',
                                color: 'var(--yeditepe-blue)',
                              }}
                            >
                              Admin
                            </span>
                          ) : null}
                          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>
                            {m.user?.fullName ?? 'Kullanıcı'}
                          </span>
                        </div>
                      )}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'flex-end',
                          gap: 4,
                          flexDirection: isOwn ? 'row-reverse' : 'row',
                        }}
                      >
                        <div
                          style={{
                            padding: '8px 12px',
                            borderRadius: 14,
                            background: isOwn
                              ? 'var(--yeditepe-blue)'
                              : m.isPinned
                                ? 'color-mix(in oklab, var(--accent-sunshine, #FFCB3D) 22%, var(--bg-subtle))'
                                : 'var(--bg-subtle)',
                            color: isOwn ? 'white' : 'var(--text)',
                            fontSize: 13,
                            lineHeight: 1.45,
                            whiteSpace: 'pre-wrap',
                            wordBreak: 'break-word',
                            fontStyle: m.isHidden ? 'italic' : 'normal',
                            opacity: m.isHidden ? 0.6 : 1,
                          }}
                        >
                          {m.isPinned && <span style={{ fontSize: 11, marginRight: 4 }}>📌</span>}
                          {m.body}
                        </div>
                        {showMenu && (
                          <div ref={openMenu === m.id ? menuRef : undefined} style={{ position: 'relative' }}>
                            <button
                              type="button"
                              onClick={(e) => toggleMenu(m.id, e)}
                              aria-label="İşlemler"
                              style={{
                                border: 'none',
                                background: 'transparent',
                                color: 'var(--text-tertiary)',
                                padding: 4,
                                cursor: 'pointer',
                                borderRadius: 6,
                              }}
                            >
                              <MoreHorizontal />
                            </button>
                            {openMenu === m.id && (
                              <div
                                style={{
                                  position: 'absolute',
                                  [menuFlip === 'up' ? 'bottom' : 'top']: '110%',
                                  [isOwn ? 'right' : 'left']: 0,
                                  background: 'var(--surface)',
                                  border: '1px solid var(--border)',
                                  borderRadius: 12,
                                  padding: 6,
                                  zIndex: 100,
                                  minWidth: 180,
                                  boxShadow: '0 4px 20px rgba(0,0,0,.12)',
                                }}
                              >
                                {canModerate && (
                                  <>
                                    {m.isHidden ? (
                                      <MenuItem onClick={() => unhide(m.id)}>Göster</MenuItem>
                                    ) : (
                                      <MenuItem onClick={() => hide(m.id)}>Gizle</MenuItem>
                                    )}
                                    {m.isPinned ? (
                                      <MenuItem onClick={() => unpin(m.id)}>Sabiti kaldır</MenuItem>
                                    ) : (
                                      <MenuItem onClick={() => pin(m.id)}>Sabitle</MenuItem>
                                    )}
                                    <MenuItem onClick={() => remove(m.id)} danger>
                                      Kalıcı sil
                                    </MenuItem>
                                    {!m.isAdminMessage && m.user?.id && (
                                      <MenuItem onClick={() => ban(m)} danger>
                                        Üyeyi sustur
                                      </MenuItem>
                                    )}
                                  </>
                                )}
                                {canRemoveOwn && !canModerate && (
                                  <MenuItem onClick={() => remove(m.id)} danger>
                                    Sil
                                  </MenuItem>
                                )}
                                {canRemoveOwn && canModerate && (
                                  <MenuItem onClick={() => remove(m.id)} danger>
                                    Mesajını sil
                                  </MenuItem>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                      <div
                        style={{
                          fontSize: 10,
                          color: 'var(--text-tertiary)',
                          marginTop: 3,
                          textAlign: isOwn ? 'right' : 'left',
                        }}
                      >
                        {format(new Date(m.createdAt), 'd MMM · HH:mm', { locale: tr })}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {isBanned ? (
            <div
              style={{
                borderTop: '1px solid var(--border)',
                paddingTop: 14,
                color: 'var(--danger)',
                fontSize: 13,
                fontWeight: 600,
                textAlign: 'center',
              }}
            >
              Sohbete yazma yetkin susturulmuş. Yöneticiyle iletişime geç.
            </div>
          ) : (
            <div
              style={{
                borderTop: '1px solid var(--border)',
                paddingTop: 14,
                display: 'flex',
                gap: 8,
                alignItems: 'flex-end',
              }}
            >
              <textarea
                className="input"
                placeholder="Mesaj yaz…"
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                rows={1}
                style={{ flex: 1, resize: 'vertical', minHeight: 42, maxHeight: 160 }}
              />
              <Wbtn variant="primary" onClick={send} disabled={sending || !text.trim()}>
                {sending ? '…' : 'Gönder'}
              </Wbtn>
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}

function MenuItem({ onClick, danger, children }: { onClick: () => void; danger?: boolean; children: React.ReactNode }) {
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
        background: 'transparent',
        color: danger ? 'var(--danger)' : 'var(--text)',
        fontWeight: 700,
        fontSize: 13,
        cursor: 'pointer',
      }}
    >
      {children}
    </button>
  );
}
