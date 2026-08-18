import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Modal,
  Pressable,
} from 'react-native';
import { ArrowLeft } from '../components/Icon';
import Avatar from '../components/Avatar';
import api from '../lib/api';
import { useAuth } from '../lib/auth-context';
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
type ListResp = { pinned: Msg | null; messages: Msg[]; isBanned: boolean; isAdmin: boolean };
type Ban = { membershipId: string; userId: string; fullName: string; chatBannedAt: string };

export default function ClubChatScreen({ route, navigation }: any) {
  const clubId: string = route?.params?.id;
  const clubName: string | undefined = route?.params?.name;
  const { user } = useAuth();

  const [pinned, setPinned] = useState<Msg | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [isBanned, setIsBanned] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [bans, setBans] = useState<Ban[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [openMenu, setOpenMenu] = useState<Msg | null>(null);
  const [showBans, setShowBans] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    if (clubName && navigation.setOptions) navigation.setOptions({ title: clubName });
  }, [clubName, navigation]);

  const load = async () => {
    try {
      const { data } = await api.get<ListResp>(`/clubs/${clubId}/messages?limit=50`);
      setPinned(data.pinned);
      setMessages(data.messages);
      setIsBanned(data.isBanned);
      setIsAdmin(data.isAdmin);
      if (data.isAdmin) {
        const r = await api.get<Ban[]>(`/clubs/${clubId}/chat-bans`).catch(() => ({ data: [] }));
        setBans(r.data);
      }
    } catch {
      setMessages([]);
    }
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [clubId]);

  useEffect(() => {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: false }), 50);
  }, [messages.length]);

  const send = async () => {
    const body = text.trim();
    if (!body) return;
    setSending(true);
    try {
      await api.post(`/clubs/${clubId}/messages`, { body });
      setText('');
      await load();
    } catch (e: any) {
      Alert.alert('Hata', e?.response?.data?.message || 'Gönderilemedi');
    } finally {
      setSending(false);
    }
  };

  const action = async (fn: () => Promise<unknown>) => {
    setOpenMenu(null);
    try {
      await fn();
      await load();
    } catch (e: any) {
      Alert.alert('Hata', e?.response?.data?.message || 'İşlem başarısız');
    }
  };

  const hide = (id: string) => action(() => api.patch(`/club-messages/${id}/hide`));
  const unhide = (id: string) => action(() => api.patch(`/club-messages/${id}/unhide`));
  const pin = (id: string) => action(() => api.patch(`/club-messages/${id}/pin`));
  const unpin = (id: string) => action(() => api.patch(`/club-messages/${id}/unpin`));
  const remove = (id: string) =>
    Alert.alert('Mesajı sil', 'Kalıcı olarak silinsin mi?', [
      { text: 'İptal', style: 'cancel', onPress: () => setOpenMenu(null) },
      { text: 'Sil', style: 'destructive', onPress: () => action(() => api.delete(`/club-messages/${id}`)) },
    ]);
  const ban = (m: Msg) => {
    if (!m.user?.id) return;
    Alert.alert('Üyeyi sustur', `${m.user.fullName} susturulsun mu?`, [
      { text: 'İptal', style: 'cancel', onPress: () => setOpenMenu(null) },
      { text: 'Sustur', style: 'destructive', onPress: () => action(() => api.post(`/clubs/${clubId}/chat-bans/${m.user!.id}`)) },
    ]);
  };
  const unban = async (uid: string) => {
    try {
      await api.delete(`/clubs/${clubId}/chat-bans/${uid}`);
      await load();
    } catch {
      Alert.alert('Hata', 'Susturma kaldırılamadı');
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: '#F9FAFB' }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 80 : 0}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack?.()} style={styles.headerBtn}>
          <ArrowLeft size={20} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{clubName ?? 'Sohbet'}</Text>
        {isAdmin ? (
          <TouchableOpacity onPress={() => setShowBans(true)} style={styles.headerRightBtn}>
            <Text style={styles.headerRightText}>Sustur ({bans.length})</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.headerBtn} />
        )}
      </View>

      {pinned && (
        <View style={styles.pinnedBar}>
          <Text style={styles.pinnedIcon}>📌</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.pinnedLabel}>Sabitlenmiş — {pinned.user?.fullName}</Text>
            <Text style={styles.pinnedBody} numberOfLines={2}>
              {pinned.isHidden ? '[silindi]' : pinned.body}
            </Text>
          </View>
          {isAdmin && (
            <TouchableOpacity onPress={() => unpin(pinned.id)}>
              <Text style={styles.pinnedAction}>Kaldır</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      <ScrollView ref={scrollRef} style={{ flex: 1 }} contentContainerStyle={{ padding: 12, paddingBottom: 16 }}>
        {messages.length === 0 ? (
          <Text style={styles.empty}>Henüz mesaj yok. Sohbete ilk sen başla!</Text>
        ) : (
          messages.map((m) => {
            const isOwn = !!user && m.user?.id === user.id;
            const showMenu = (isAdmin && !isOwn) || isOwn;
            return (
              <View
                key={m.id}
                style={[styles.row, isOwn ? styles.rowOwn : styles.rowOther]}
              >
                {!isOwn && (
                  <Avatar uri={m.user?.profilePhoto} name={m.user?.fullName} size={32} />
                )}
                <View style={{ maxWidth: '78%', flex: 0 }}>
                  {!isOwn && (
                    <View style={styles.metaRow}>
                      {m.role ? (
                        <View style={[styles.rolePill, { backgroundColor: m.role.color + '22' }]}>
                          <Text style={[styles.rolePillText, { color: m.role.color }]}>{m.role.name}</Text>
                        </View>
                      ) : m.isAdminMessage ? (
                        <View style={styles.adminPill}>
                          <Text style={styles.adminPillText}>Admin</Text>
                        </View>
                      ) : null}
                      <Text style={styles.senderName}>{m.user?.fullName ?? 'Kullanıcı'}</Text>
                    </View>
                  )}
                  <Pressable
                    onLongPress={() => showMenu && setOpenMenu(m)}
                    style={[
                      styles.bubble,
                      isOwn ? styles.bubbleOwn : styles.bubbleOther,
                      m.isPinned && !isOwn ? styles.bubblePinned : null,
                      m.isHidden ? styles.bubbleHidden : null,
                    ]}
                  >
                    {m.isPinned && (
                      <Text style={[styles.pinPrefix, { color: isOwn ? 'rgba(255,255,255,0.85)' : '#A16207' }]}>📌 </Text>
                    )}
                    <Text style={[styles.bubbleBody, isOwn && { color: 'white' }, m.isHidden && { fontStyle: 'italic', opacity: 0.7 }]}>
                      {m.body}
                    </Text>
                  </Pressable>
                  <Text style={[styles.time, isOwn && { textAlign: 'right' }]}>
                    {format(new Date(m.createdAt), 'd MMM · HH:mm', { locale: tr })}
                  </Text>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {isBanned ? (
        <View style={styles.bannedBar}>
          <Text style={styles.bannedText}>Sohbete yazma yetkin susturulmuş.</Text>
        </View>
      ) : (
        <View style={styles.inputBar}>
          <TextInput
            style={styles.input}
            placeholder="Mesaj yaz…"
            placeholderTextColor="#9CA3AF"
            value={text}
            onChangeText={setText}
            multiline
          />
          <TouchableOpacity
            onPress={send}
            disabled={sending || !text.trim()}
            style={[styles.sendBtn, (!text.trim() || sending) && { opacity: 0.4 }]}
          >
            <Text style={styles.sendText}>{sending ? '…' : 'Gönder'}</Text>
          </TouchableOpacity>
        </View>
      )}

      <Modal visible={!!openMenu} transparent animationType="fade" onRequestClose={() => setOpenMenu(null)}>
        <Pressable style={styles.modalOverlay} onPress={() => setOpenMenu(null)}>
          <View style={styles.modalSheet}>
            {openMenu && (() => {
              const m = openMenu;
              const isOwn = !!user && m.user?.id === user.id;
              const canModerate = isAdmin && !isOwn;
              return (
                <>
                  {canModerate && (
                    <>
                      {m.isHidden ? (
                        <MenuRow label="Göster" onPress={() => unhide(m.id)} />
                      ) : (
                        <MenuRow label="Gizle" onPress={() => hide(m.id)} />
                      )}
                      {m.isPinned ? (
                        <MenuRow label="Sabiti kaldır" onPress={() => unpin(m.id)} />
                      ) : (
                        <MenuRow label="Sabitle" onPress={() => pin(m.id)} />
                      )}
                      <MenuRow label="Kalıcı sil" danger onPress={() => remove(m.id)} />
                      {!m.isAdminMessage && m.user?.id && (
                        <MenuRow label="Üyeyi sustur" danger onPress={() => ban(m)} />
                      )}
                    </>
                  )}
                  {isOwn && <MenuRow label="Mesajını sil" danger onPress={() => remove(m.id)} />}
                  <MenuRow label="İptal" onPress={() => setOpenMenu(null)} />
                </>
              );
            })()}
          </View>
        </Pressable>
      </Modal>

      <Modal visible={showBans} transparent animationType="slide" onRequestClose={() => setShowBans(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setShowBans(false)}>
          <View style={styles.bansSheet}>
            <Text style={styles.sheetTitle}>Susturulan üyeler</Text>
            {bans.length === 0 ? (
              <Text style={{ color: '#9CA3AF', padding: 12 }}>Susturulan üye yok.</Text>
            ) : (
              bans.map((b) => (
                <View key={b.userId} style={styles.banRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.banName}>{b.fullName}</Text>
                    <Text style={styles.banDate}>
                      {format(new Date(b.chatBannedAt), 'd MMM · HH:mm', { locale: tr })}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => unban(b.userId)} style={styles.unbanBtn}>
                    <Text style={styles.unbanBtnText}>Kaldır</Text>
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>
        </Pressable>
      </Modal>
    </KeyboardAvoidingView>
  );
}

function MenuRow({ label, danger, onPress }: { label: string; danger?: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} style={styles.menuRow}>
      <Text style={[styles.menuRowText, danger && { color: '#DC2626' }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingTop: 50,
    paddingBottom: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, fontSize: 16, fontWeight: 'bold', color: '#111827', textAlign: 'center' },
  headerRightBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: '#FEE2E2' },
  headerRightText: { color: '#DC2626', fontSize: 11, fontWeight: 'bold' },

  pinnedBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    backgroundColor: '#FEF3C7',
    borderBottomWidth: 1,
    borderBottomColor: '#FDE68A',
  },
  pinnedIcon: { fontSize: 18 },
  pinnedLabel: { fontSize: 10, fontWeight: 'bold', letterSpacing: 0.5, color: '#92400E', marginBottom: 2 },
  pinnedBody: { fontSize: 13, color: '#451A03' },
  pinnedAction: { color: '#92400E', fontSize: 12, fontWeight: 'bold' },

  empty: { textAlign: 'center', color: '#9CA3AF', padding: 30, fontSize: 13 },

  row: { flexDirection: 'row', marginBottom: 12, gap: 8, alignItems: 'flex-end' },
  rowOwn: { flexDirection: 'row-reverse' },
  rowOther: { flexDirection: 'row' },
  avatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#EEF2FF', justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontWeight: 'bold', color: '#4F46E5', fontSize: 13 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4, flexWrap: 'wrap' },
  rolePill: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  rolePillText: { fontSize: 10, fontWeight: 'bold' },
  adminPill: { backgroundColor: '#EEF2FF', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  adminPillText: { color: '#4338CA', fontSize: 10, fontWeight: 'bold' },
  senderName: { fontSize: 12, fontWeight: '700', color: '#374151' },

  bubble: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, flexDirection: 'row', flexWrap: 'wrap' },
  bubbleOwn: { backgroundColor: '#4F46E5', alignSelf: 'flex-end' },
  bubbleOther: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5E7EB', alignSelf: 'flex-start' },
  bubblePinned: { backgroundColor: '#FEF3C7', borderColor: '#FDE68A' },
  bubbleHidden: { opacity: 0.6 },
  pinPrefix: { fontSize: 12, fontWeight: 'bold' },
  bubbleBody: { fontSize: 13, lineHeight: 19, color: '#111827' },
  time: { fontSize: 10, color: '#9CA3AF', marginTop: 3 },

  inputBar: { flexDirection: 'row', padding: 10, backgroundColor: '#fff', borderTopWidth: 1, borderColor: '#E5E7EB', alignItems: 'flex-end' },
  input: { flex: 1, borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, maxHeight: 100, fontSize: 14, color: '#111827', backgroundColor: '#F9FAFB' },
  sendBtn: { backgroundColor: '#4F46E5', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20, marginLeft: 8 },
  sendText: { color: '#fff', fontWeight: 'bold', fontSize: 13 },

  bannedBar: { padding: 16, backgroundColor: '#FEE2E2', borderTopWidth: 1, borderTopColor: '#FECACA' },
  bannedText: { color: '#DC2626', fontSize: 13, fontWeight: '600', textAlign: 'center' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: '#fff', borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingVertical: 8 },
  menuRow: { paddingHorizontal: 20, paddingVertical: 14 },
  menuRowText: { fontSize: 15, fontWeight: '700', color: '#111827' },

  bansSheet: { backgroundColor: '#fff', borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: 16, maxHeight: '70%' },
  sheetTitle: { fontSize: 16, fontWeight: 'bold', color: '#111827', marginBottom: 12 },
  banRow: { flexDirection: 'row', alignItems: 'center', padding: 10, borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 10, marginBottom: 8 },
  banName: { fontSize: 13, fontWeight: '700', color: '#111827' },
  banDate: { fontSize: 11, color: '#9CA3AF', marginTop: 2 },
  unbanBtn: { backgroundColor: '#EEF2FF', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  unbanBtnText: { color: '#4F46E5', fontSize: 11, fontWeight: 'bold' },
});
