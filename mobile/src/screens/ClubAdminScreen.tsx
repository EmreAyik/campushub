import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, TextInput, Alert, RefreshControl, Modal, Image, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import api, { API_BASE_URL } from '../lib/api';
import { useAuth } from '../lib/auth-context';
import { colors, radius, spacing } from '../lib/tokens';
import Avatar from '../components/Avatar';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

const MEDIA_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '');
const absUrl = (p?: string) => (p ? (p.startsWith('http') ? p : `${MEDIA_ORIGIN}${p}`) : '');

type TabKey = 'info' | 'announcements' | 'events' | 'members' | 'roles' | 'chat' | 'moderation';

export default function ClubAdminScreen({ route, navigation }: any) {
  const { club: authClub, logout } = useAuth();
  const id: string | undefined = route?.params?.id ?? authClub?.id;
  const [club, setClub] = useState<any>(null);
  const [pending, setPending] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [modLogs, setModLogs] = useState<any[]>([]);
  const [tab, setTab] = useState<TabKey>('info');
  const [loading, setLoading] = useState(true);
  const [formVisible, setFormVisible] = useState<'' | 'announcement' | 'event'>('');
  const [form, setForm] = useState<any>({});
  const [editingId, setEditingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [clubRes, pendingRes, membersRes] = await Promise.all([
        api.get(`/clubs/${id}`),
        api.get(`/memberships/club/${id}/pending`).catch(() => ({ data: [] })),
        api.get(`/memberships/club/${id}/members`).catch(() => ({ data: [] })),
      ]);
      setClub(clubRes.data);
      setPending(pendingRes.data);
      setMembers(membersRes.data);
      const logsRes = await api.get(`/moderation/logs/${id}`).catch(() => ({ data: [] }));
      setModLogs(logsRes.data);
    } catch (e: any) {
      Alert.alert('Hata', e?.response?.data?.message || 'Yukleme basarisiz');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { if (id) load(); }, [id, load]);
  useEffect(() => {
    if (club && navigation.setOptions) navigation.setOptions({ title: club.name });
  }, [club, navigation]);

  const runOrError = async (fn: () => Promise<any>) => {
    try {
      await fn();
      await load();
    } catch (e: any) {
      const raw = e?.response?.data?.message;
      Alert.alert('Hata', Array.isArray(raw) ? raw.join('\n') : raw || 'Islem basarisiz');
    }
  };

  const approveMember = (mid: string) => runOrError(() => api.patch(`/memberships/${mid}/approve`));
  const rejectMember = (mid: string) => runOrError(() => api.patch(`/memberships/${mid}/reject`));
  const hideAnn = (aid: string) => runOrError(() => api.post('/moderation/hide', { clubId: id, targetType: 'ANNOUNCEMENT', targetId: aid }));
  const deleteAnn = (aid: string) =>
    Alert.alert('Sil', 'Duyuru silinsin mi?', [
      { text: 'Iptal', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: () => runOrError(() => api.post('/moderation/delete', { clubId: id, targetType: 'ANNOUNCEMENT', targetId: aid })) },
    ]);
  const hideComment = (cid: string) => runOrError(() => api.post('/moderation/hide', { clubId: id, targetType: 'COMMENT', targetId: cid }));
  const deleteComment = (cid: string) =>
    Alert.alert('Sil', 'Yorum silinsin mi?', [
      { text: 'Iptal', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: () => runOrError(() => api.post('/moderation/delete', { clubId: id, targetType: 'COMMENT', targetId: cid })) },
    ]);
  const deleteEvent = (eid: string) =>
    Alert.alert('Sil', 'Etkinlik silinsin mi?', [
      { text: 'Iptal', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: () => runOrError(() => api.delete(`/events/${eid}`)) },
    ]);

  const removeMember = (mid: string, name?: string) =>
    Alert.alert('Uye Cikar', `${name || 'Uye'} kulupten cikarilsin mi?`, [
      { text: 'Iptal', style: 'cancel' },
      { text: 'Cikar', style: 'destructive', onPress: () => runOrError(() => api.delete(`/memberships/${mid}`)) },
    ]);

  const startEditAnnouncement = (ann: any) => {
    setEditingId(ann.id);
    setForm({ title: ann.title, body: ann.body, category: ann.category || 'GENERAL' });
    setFormVisible('announcement');
  };

  const startEditEvent = (e: any) => {
    setEditingId(e.id);
    setForm({
      title: e.title,
      description: e.description || '',
      date: format(new Date(e.date), 'yyyy-MM-dd HH:mm'),
      location: e.location || '',
      maxParticipants: e.maxParticipants?.toString() || '',
      requiresMembership: e.requiresMembership ? 'true' : 'false',
    });
    setFormVisible('event');
  };

  const closeForm = () => {
    setFormVisible('');
    setForm({});
    setEditingId(null);
  };

  const submitAnnouncement = () => {
    if (!form.title?.trim() || !form.body?.trim()) {
      Alert.alert('Eksik Bilgi', 'Baslik ve icerik gerekli');
      return;
    }
    const payload = { title: form.title, body: form.body, category: form.category || 'GENERAL' };
    const req = editingId
      ? () => api.patch(`/announcements/${editingId}`, payload)
      : () => api.post(`/announcements/club/${id}`, payload);
    runOrError(req).then(closeForm);
  };

  const submitEvent = () => {
    if (!form.title?.trim() || !form.date) {
      Alert.alert('Eksik Bilgi', 'Baslik ve tarih gerekli');
      return;
    }
    const payload = {
      title: form.title,
      description: form.description,
      date: form.date,
      location: form.location,
      maxParticipants: form.maxParticipants ? Math.max(0, parseInt(form.maxParticipants, 10)) : undefined,
      requiresMembership: form.requiresMembership === 'true',
    };
    const req = editingId
      ? () => api.patch(`/events/${editingId}`, payload)
      : () => api.post(`/events/club/${id}`, payload);
    runOrError(req).then(closeForm);
  };

  if (!club && loading) {
    return <View style={styles.center}><Text style={styles.muted}>Yukleniyor...</Text></View>;
  }
  if (!club) {
    return <View style={styles.center}><Text style={styles.muted}>Kulup bulunamadi.</Text></View>;
  }

  const tabs: { key: TabKey; label: string; badge?: number }[] = [
    { key: 'info', label: 'Bilgi' },
    { key: 'announcements', label: 'Duyuru' },
    { key: 'events', label: 'Etkinlik' },
    { key: 'members', label: 'Uye', badge: pending.length },
    { key: 'roles', label: 'Rol' },
    { key: 'chat', label: 'Sohbet' },
    { key: 'moderation', label: 'Mod' },
  ];

  const showTopBar = !route?.params?.id; // tab mode (club admin's own panel)

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.bgSubtle }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {showTopBar && (
        <View style={styles.topBar}>
          <View style={{ flex: 1 }}>
            <Text style={styles.topTitle}>{club.name}</Text>
            <Text style={styles.topSub}>{club.category} — Kulup Yonetimi</Text>
          </View>
          <TouchableOpacity style={styles.logoutTop} onPress={logout}>
            <Text style={styles.logoutTopText}>Cikis</Text>
          </TouchableOpacity>
        </View>
      )}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.tabBar}
        contentContainerStyle={styles.tabBarContent}
      >
        {tabs.map((t) => (
          <TouchableOpacity key={t.key} style={[styles.tab, tab === t.key && styles.tabActive]} onPress={() => setTab(t.key)}>
            <Text style={[styles.tabText, tab === t.key && styles.tabTextActive]}>{t.label}</Text>
            {t.badge ? <View style={styles.badge}><Text style={styles.badgeText}>{t.badge}</Text></View> : null}
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
      >
        {tab === 'info' && (
          <ClubInfoEditor club={club} onSaved={load} />
        )}

        {tab === 'roles' && (
          <ClubRolesManagerMobile clubId={id!} />
        )}

        {tab === 'chat' && (
          <AdminChatMobile clubId={id!} />
        )}

        {tab === 'announcements' && (
          <View style={styles.section}>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => { setEditingId(null); setFormVisible('announcement'); setForm({}); }}>
              <Text style={styles.primaryBtnText}>+ Yeni Duyuru</Text>
            </TouchableOpacity>
            {club.announcements?.map((ann: any) => (
              <View key={ann.id} style={[styles.card, ann.isHidden && { opacity: 0.5 }]}>
                <View style={styles.cardHeader}>
                  <View style={[styles.categoryPill, ann.category === 'URGENT' ? styles.pillRed : ann.category === 'EVENT' ? styles.pillGreen : styles.pillGray]}>
                    <Text style={styles.pillText}>{ann.category}</Text>
                  </View>
                  {ann.isHidden && <Text style={styles.hidden}>Gizlenmis</Text>}
                </View>
                <Text style={styles.cardTitle}>{ann.title}</Text>
                <Text style={styles.cardBody}>{ann.body}</Text>
                <View style={styles.actions}>
                  <TouchableOpacity style={styles.iconBtn} onPress={() => startEditAnnouncement(ann)}>
                    <Text style={styles.iconBtnText}>Duzenle</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.iconBtn} onPress={() => hideAnn(ann.id)}>
                    <Text style={styles.iconBtnText}>Gizle</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.iconBtn, styles.dangerBtn]} onPress={() => deleteAnn(ann.id)}>
                    <Text style={[styles.iconBtnText, styles.dangerText]}>Sil</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
            {(!club.announcements || club.announcements.length === 0) && (
              <Text style={styles.muted}>Henuz duyuru yok.</Text>
            )}
          </View>
        )}

        {tab === 'events' && (
          <View style={styles.section}>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => { setEditingId(null); setFormVisible('event'); setForm({}); }}>
              <Text style={styles.primaryBtnText}>+ Yeni Etkinlik</Text>
            </TouchableOpacity>
            {club.events?.map((e: any) => (
              <View key={e.id} style={styles.card}>
                <Text style={styles.cardTitle}>{e.title}</Text>
                <Text style={styles.cardBody}>
                  {format(new Date(e.date), 'd MMM yyyy HH:mm', { locale: tr })} — {e.location}
                </Text>
                <Text style={styles.meta}>
                  {e.requiresMembership ? 'Uyelere Ozel' : 'Herkese Acik'} — Maks: {e.maxParticipants || '~'}
                </Text>
                <View style={styles.actions}>
                  <TouchableOpacity style={styles.iconBtn} onPress={() => startEditEvent(e)}>
                    <Text style={styles.iconBtnText}>Duzenle</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.iconBtn, styles.dangerBtn]} onPress={() => deleteEvent(e.id)}>
                    <Text style={[styles.iconBtnText, styles.dangerText]}>Sil</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
            {(!club.events || club.events.length === 0) && (
              <Text style={styles.muted}>Henuz etkinlik yok.</Text>
            )}
          </View>
        )}

        {tab === 'members' && (
          <View style={styles.section}>
            {pending.length > 0 && (
              <View style={styles.pendingBox}>
                <Text style={styles.pendingTitle}>Bekleyen Basvurular ({pending.length})</Text>
                {pending.map((m: any) => (
                  <View key={m.id} style={styles.memberRow}>
                    <Avatar uri={m.user?.profilePhoto} name={m.user?.fullName} size={36} />
                    <View style={{ flex: 1, marginLeft: spacing.s3 }}>
                      <Text style={styles.memberName}>{m.user?.fullName}</Text>
                      <Text style={styles.memberEmail}>{m.user?.email}</Text>
                    </View>
                    <TouchableOpacity style={styles.approveBtn} onPress={() => approveMember(m.id)}>
                      <Text style={styles.approveBtnText}>Onayla</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.rejectBtn} onPress={() => rejectMember(m.id)}>
                      <Text style={styles.rejectBtnText}>Reddet</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
            <Text style={styles.sectionLabel}>Aktif Uyeler ({members.length})</Text>
            {members.map((m: any) => (
              <MemberRowMobile key={m.id} mem={m} clubId={id!} onChanged={load} onRemove={() => removeMember(m.id, m.user?.fullName)} />
            ))}
            {members.length === 0 && <Text style={styles.muted}>Aktif uye yok.</Text>}
          </View>
        )}

        {tab === 'moderation' && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Moderasyon Kayitlari</Text>
            {modLogs.length > 0 ? (
              modLogs.map((log: any) => (
                <View key={log.id} style={styles.logRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.logText}>
                      <Text style={{ fontWeight: 'bold' }}>{log.admin?.fullName || 'Admin'}</Text>
                      <Text style={{ color: log.action === 'HIDE' ? colors.warning : colors.danger }}>
                        {' '}— {log.action === 'HIDE' ? 'Gizledi' : 'Sildi'}
                      </Text>
                      <Text style={styles.muted}> ({log.targetType})</Text>
                    </Text>
                  </View>
                  <Text style={styles.logTime}>{format(new Date(log.timestamp), 'd MMM HH:mm', { locale: tr })}</Text>
                </View>
              ))
            ) : (
              <Text style={styles.muted}>Henuz moderasyon islemi yok.</Text>
            )}

            <Text style={[styles.sectionLabel, { marginTop: 20 }]}>Duyuru Yorumlari</Text>
            {club.announcements?.map((ann: any) =>
              ann.comments?.map((c: any) => (
                <View key={c.id} style={[styles.commentRow, c.isHidden && { opacity: 0.55 }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.commentText}>
                      <Text style={{ fontWeight: 'bold' }}>{c.user?.fullName}: </Text>
                      <Text style={c.isHidden ? { fontStyle: 'italic', color: colors.textTertiary } : undefined}>{c.body}</Text>
                    </Text>
                    {c.isHidden && (
                      <Text style={{ fontSize: 10, color: colors.danger, marginTop: 2, fontWeight: 'bold' }}>Gizlenmis</Text>
                    )}
                  </View>
                  {!c.isHidden && (
                    <TouchableOpacity onPress={() => hideComment(c.id)}><Text style={styles.actionLink}>Gizle</Text></TouchableOpacity>
                  )}
                  <TouchableOpacity onPress={() => deleteComment(c.id)}><Text style={[styles.actionLink, { color: colors.danger }]}>Sil</Text></TouchableOpacity>
                </View>
              )),
            )}
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Duyuru Formu */}
      <Modal visible={formVisible === 'announcement'} animationType="slide" transparent onRequestClose={closeForm}>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>{editingId ? 'Duyuruyu Duzenle' : 'Yeni Duyuru'}</Text>
            <ScrollView keyboardShouldPersistTaps="handled">
              <TextInput style={styles.input} placeholder="Baslik" placeholderTextColor={colors.textTertiary} value={form.title || ''} onChangeText={(t) => setForm({ ...form, title: t })} />
              <TextInput style={[styles.input, { height: 90, textAlignVertical: 'top' }]} placeholder="Icerik" placeholderTextColor={colors.textTertiary} multiline value={form.body || ''} onChangeText={(t) => setForm({ ...form, body: t })} />
              <View style={styles.categoryRow}>
                {['GENERAL', 'EVENT', 'URGENT'].map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.catBtn, (form.category || 'GENERAL') === cat && styles.catBtnActive]}
                    onPress={() => setForm({ ...form, category: cat })}
                  >
                    <Text style={[styles.catBtnText, (form.category || 'GENERAL') === cat && styles.catBtnTextActive]}>
                      {cat === 'GENERAL' ? 'Genel' : cat === 'EVENT' ? 'Etkinlik' : 'Acil'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={closeForm}>
                <Text style={styles.cancelText}>Iptal</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.submitBtn} onPress={submitAnnouncement}>
                <Text style={styles.submitText}>{editingId ? 'Kaydet' : 'Yayinla'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Etkinlik Formu */}
      <Modal visible={formVisible === 'event'} animationType="slide" transparent onRequestClose={closeForm}>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>{editingId ? 'Etkinligi Duzenle' : 'Yeni Etkinlik'}</Text>
            <ScrollView keyboardShouldPersistTaps="handled">
              <TextInput style={styles.input} placeholder="Baslik" placeholderTextColor={colors.textTertiary} value={form.title || ''} onChangeText={(t) => setForm({ ...form, title: t })} />
              <TextInput style={[styles.input, { height: 70, textAlignVertical: 'top' }]} placeholder="Aciklama" placeholderTextColor={colors.textTertiary} multiline value={form.description || ''} onChangeText={(t) => setForm({ ...form, description: t })} />
              <TextInput style={styles.input} placeholder="Tarih (YYYY-MM-DD HH:mm)" placeholderTextColor={colors.textTertiary} value={form.date || ''} onChangeText={(t) => setForm({ ...form, date: t })} />
              <TextInput style={styles.input} placeholder="Konum" placeholderTextColor={colors.textTertiary} value={form.location || ''} onChangeText={(t) => setForm({ ...form, location: t })} />
              <TextInput style={styles.input} placeholder="Maks. katilimci" placeholderTextColor={colors.textTertiary} keyboardType="numeric" value={form.maxParticipants?.toString() || ''} onChangeText={(t) => setForm({ ...form, maxParticipants: t })} />
              <View style={styles.categoryRow}>
                {[
                  { v: 'false', l: 'Herkese Acik' },
                  { v: 'true', l: 'Uyelere Ozel' },
                ].map((o) => (
                  <TouchableOpacity
                    key={o.v}
                    style={[styles.catBtn, (form.requiresMembership || 'false') === o.v && styles.catBtnActive]}
                    onPress={() => setForm({ ...form, requiresMembership: o.v })}
                  >
                    <Text style={[styles.catBtnText, (form.requiresMembership || 'false') === o.v && styles.catBtnTextActive]}>{o.l}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={closeForm}>
                <Text style={styles.cancelText}>Iptal</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.submitBtn} onPress={submitEvent}>
                <Text style={styles.submitText}>{editingId ? 'Kaydet' : 'Olustur'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </KeyboardAvoidingView>
  );
}

// Web "club admin shell" tasarımı ile uyum:
//  - Brand: yeditepeBlue (#0B3D91)
//  - Panel: 16px radius, surface bg, var(--border)
//  - Button: 10px radius (radius.sm), 11/18 padding
//  - Input: 10px radius, 10/12 padding, bgSubtle
//  - Tag: 11px font, 4/9 padding, color-mix bg
const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  muted: { color: colors.textTertiary, fontSize: 13, paddingHorizontal: spacing.s4 },

  // TOP BAR (web Topbar.tsx — 68px height, h1 700/20)
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.s5,
    paddingTop: 48,
    paddingBottom: spacing.s3,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  topTitle: { fontSize: 20, fontWeight: '700', color: colors.text, letterSpacing: -0.3 },
  topSub: { fontSize: 11, fontWeight: '700', color: colors.textTertiary, marginTop: 2, textTransform: 'uppercase', letterSpacing: 0.6 },
  logoutTop: {
    paddingHorizontal: spacing.s3,
    paddingVertical: 7,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bgSubtle,
  },
  logoutTopText: { color: colors.danger, fontWeight: '700', fontSize: 12 },

  // TAB BAR (web Sidebar nav-item style — pill bg w/ brand-active, horizontal scroll)
  tabBar: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderColor: colors.border,
    flexGrow: 0,
  },
  tabBarContent: {
    paddingHorizontal: spacing.s3,
    paddingVertical: spacing.s2,
    gap: 6,
    alignItems: 'center',
  },
  tab: {
    paddingVertical: 9,
    paddingHorizontal: spacing.s4,
    borderRadius: radius.sm,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    gap: 5,
  },
  tabActive: { backgroundColor: colors.yeditepeBlue },
  tabText: { fontSize: 13, color: colors.textSecondary, fontWeight: '700', letterSpacing: -0.1 },
  tabTextActive: { color: colors.textOnBrand },
  badge: {
    marginLeft: 5,
    backgroundColor: colors.coral,
    borderRadius: radius.full,
    paddingHorizontal: 5,
    minWidth: 16,
    alignItems: 'center',
  },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },

  // SECTION (web .content padding 28/32)
  section: { padding: spacing.s5, gap: spacing.s3 },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: spacing.s2,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },

  // PRIMARY ACTION BUTTON (web .wbtn.primary)
  primaryBtn: {
    backgroundColor: colors.yeditepeBlue,
    borderRadius: radius.sm,
    paddingVertical: 11,
    paddingHorizontal: spacing.s4,
    alignItems: 'center',
    marginBottom: spacing.s3,
  },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },

  // CARD (web .panel — 16px radius, 24px pad)
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: spacing.s5,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.s3,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.s2 },

  // TAG / PILL (web .tag — 4/9, 11px)
  categoryPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.full,
    marginRight: spacing.s2,
  },
  pillRed: { backgroundColor: 'rgba(255,91,91,0.14)' },        // accent-coral 14%
  pillGreen: { backgroundColor: 'rgba(45,212,191,0.16)' },     // accent-teal 16%
  pillGray: { backgroundColor: colors.bgMuted },
  pillText: { fontSize: 11, fontWeight: '700', color: colors.text },

  hidden: { fontSize: 10, color: colors.danger, fontWeight: '700' },
  cardTitle: { fontSize: 15, fontWeight: '700', color: colors.text, letterSpacing: -0.2 },
  cardBody: { fontSize: 13, color: colors.textSecondary, marginTop: 4, lineHeight: 19 },
  meta: { fontSize: 11, color: colors.textTertiary, marginTop: 4 },

  // ICON ACTION BUTTONS (web .wbtn / .wbtn-sm)
  actions: { flexDirection: 'row', gap: 8, marginTop: spacing.s3 },
  iconBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  iconBtnText: { fontSize: 12, color: colors.textSecondary, fontWeight: '600' },
  dangerBtn: { borderColor: colors.coral, backgroundColor: 'rgba(255,91,91,0.08)' },
  dangerText: { color: colors.danger, fontWeight: '700' },

  // PENDING BOX (web blue info-box)
  pendingBox: {
    backgroundColor: colors.yeditepeBlue50,
    borderWidth: 1,
    borderColor: colors.yeditepeBlue100,
    borderRadius: 16,
    padding: spacing.s4,
    marginBottom: spacing.s4,
  },
  pendingTitle: { fontWeight: '700', color: colors.yeditepeBlue, marginBottom: spacing.s2, fontSize: 13 },

  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.s3,
    borderRadius: radius.sm,
    marginBottom: 6,
  },
  memberName: { fontWeight: '700', color: colors.text, fontSize: 13 },
  memberEmail: { fontSize: 11, color: colors.textSecondary },
  approveBtn: {
    backgroundColor: colors.yeditepeBlue,
    paddingHorizontal: spacing.s3,
    paddingVertical: 7,
    borderRadius: radius.sm,
    marginRight: 6,
  },
  approveBtnText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  rejectBtn: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.s3,
    paddingVertical: 7,
    borderRadius: radius.sm,
  },
  rejectBtnText: { color: colors.text, fontSize: 11, fontWeight: '700' },

  memberListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.s3,
    borderRadius: radius.sm,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.yeditepeBlue50,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.s3,
  },
  avatarText: { fontWeight: '800', color: colors.yeditepeBlue, fontSize: 13 },

  // LOG ROW (web .table tr)
  logRow: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    padding: spacing.s3,
    borderRadius: radius.sm,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  logText: { fontSize: 12, color: colors.text },
  logTime: { fontSize: 11, color: colors.textTertiary },

  commentRow: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    padding: spacing.s3,
    borderRadius: radius.sm,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    gap: spacing.s2,
  },
  commentText: { fontSize: 12, color: colors.text },
  actionLink: { fontSize: 11, color: colors.textSecondary, fontWeight: '700', marginLeft: spacing.s2 },

  // MODAL (web modal — backdrop rgba(0,0,0,.45))
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modalBox: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: spacing.s5,
    maxHeight: '85%',
  },
  modalTitle: { fontSize: 17, fontWeight: '700', color: colors.text, marginBottom: spacing.s3, letterSpacing: -0.2 },

  // INPUT (web .input — 10/12 pad, 10px radius)
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.s3,
    paddingVertical: 10,
    marginBottom: spacing.s3,
    color: colors.text,
    fontSize: 14,
  },

  // CATEGORY BUTTON ROW (web mutually-exclusive btn group)
  categoryRow: { flexDirection: 'row', marginBottom: spacing.s3, gap: 6 },
  catBtn: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.bgSubtle,
    borderRadius: radius.sm,
  },
  catBtnActive: { backgroundColor: colors.yeditepeBlue, borderColor: colors.yeditepeBlue },
  catBtnText: { fontSize: 13, color: colors.textSecondary, fontWeight: '700' },
  catBtnTextActive: { color: '#fff' },

  // MODAL FOOTER ACTIONS
  modalActions: { flexDirection: 'row', gap: spacing.s2, marginTop: spacing.s2 },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
  },
  cancelText: { color: colors.text, fontWeight: '700' },
  submitBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: radius.sm,
    backgroundColor: colors.yeditepeBlue,
    alignItems: 'center',
  },
  submitText: { color: '#fff', fontWeight: '700' },

  // HERO / COVER (web settings cover)
  heroCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.s4,
  },
  coverBox: {
    height: 140,
    backgroundColor: colors.yeditepeBlue,
    justifyContent: 'center',
    alignItems: 'center',
  },
  coverImg: { position: 'absolute', width: '100%', height: '100%' },
  coverOverlay: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(255,255,255,0.92)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.sm,
    flexDirection: 'row',
    alignItems: 'center',
  },
  coverOverlayText: { fontSize: 11, color: colors.text, fontWeight: '700' },
  logoRow: {
    paddingHorizontal: spacing.s4,
    paddingBottom: spacing.s4,
    marginTop: -36,
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  logoBox: {
    width: 72,
    height: 72,
    borderRadius: 18,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: colors.surface,
    overflow: 'hidden',
  },
  logoImg: { width: '100%', height: '100%' },
  logoFallback: { fontSize: 28, fontWeight: '800', color: colors.yeditepeBlue },
  logoEdit: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 26,
    height: 26,
    borderRadius: radius.full,
    backgroundColor: colors.yeditepeBlue,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoEditText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  clubMetaBox: { marginLeft: spacing.s3, paddingBottom: 6 },
  clubMetaName: { fontSize: 17, fontWeight: '700', color: colors.text, letterSpacing: -0.2 },
  clubMetaCat: { fontSize: 12, color: colors.textSecondary, fontWeight: '600' },

  // INFO CARD (web .panel inside info section)
  infoCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: spacing.s5,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.s3,
  },
  infoTitle: { fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: spacing.s3, letterSpacing: -0.2 },

  // FIELD LABEL (web label — 700 12px uppercase 0.06em)
  fieldLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '700',
    marginBottom: spacing.s2,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  fieldInput: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.s3,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.text,
    marginBottom: spacing.s3,
  },
  saveBtn: {
    backgroundColor: colors.yeditepeBlue,
    paddingVertical: 12,
    paddingHorizontal: spacing.s4,
    borderRadius: radius.sm,
    alignItems: 'center',
    marginTop: spacing.s2,
  },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },

  // BANNER (web success/error toast inline)
  banner: { padding: spacing.s3, borderRadius: radius.sm, marginBottom: spacing.s3 },
  bannerOk: { backgroundColor: 'rgba(23,178,106,0.12)', borderWidth: 1, borderColor: 'rgba(23,178,106,0.3)' },
  bannerErr: { backgroundColor: 'rgba(240,68,56,0.10)', borderWidth: 1, borderColor: 'rgba(240,68,56,0.28)' },
  bannerText: { fontSize: 12, fontWeight: '600' },
});

function ClubInfoEditor({ club, onSaved }: { club: any; onSaved: () => void }) {
  const [form, setForm] = useState<any>({
    description: club.description || '',
    membershipType: club.membershipType || 'OPEN',
    foundedYear: club.foundedYear ? String(club.foundedYear) : '',
    instagram: club.instagram || '',
    linkedin: club.linkedin || '',
    discord: club.discord || '',
    website: club.website || '',
  });
  // /clubs/:id endpoint'i sanitize ile logoUrl/coverImageUrl döndürüyor (raw logoPhoto/coverPhoto eski cevaplara fallback).
  const [logo, setLogo] = useState(club.logoUrl ?? club.logoPhoto ?? '');
  const [cover, setCover] = useState(club.coverImageUrl ?? club.coverPhoto ?? '');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<'' | 'logo' | 'cover'>('');
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const pickAndUpload = async (target: 'logo' | 'cover') => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Izin Gerekli', 'Galeriden foto secmek icin izin gerekli.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: target === 'logo' ? [1, 1] : [16, 9],
      quality: 0.8,
    });
    if (result.canceled) return;
    const asset = result.assets[0];
    setUploading(target);
    setMsg(null);
    try {
      const fd = new FormData();
      fd.append('target', target);
      fd.append('file', {
        uri: asset.uri,
        name: `${target}.jpg`,
        type: 'image/jpeg',
      } as any);
      const { data } = await api.post(`/clubs/${club.id}/upload`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (target === 'logo') setLogo(data.url);
      else setCover(data.url);
      setMsg({ type: 'ok', text: 'Gorsel yuklendi' });
      onSaved();
    } catch (e: any) {
      setMsg({ type: 'err', text: e?.response?.data?.message || 'Yukleme basarisiz' });
    } finally {
      setUploading('');
    }
  };

  const save = async () => {
    setSaving(true);
    setMsg(null);
    try {
      await api.patch(`/clubs/${club.id}`, {
        ...form,
        foundedYear: form.foundedYear ? parseInt(form.foundedYear, 10) : undefined,
      });
      setMsg({ type: 'ok', text: 'Degisiklikler kaydedildi' });
      onSaved();
    } catch (e: any) {
      const raw = e?.response?.data?.message;
      setMsg({ type: 'err', text: Array.isArray(raw) ? raw.join('\n') : raw || 'Kayit basarisiz' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ padding: 14 }}>
      {msg && (
        <View style={[styles.banner, msg.type === 'ok' ? styles.bannerOk : styles.bannerErr]}>
          <Text style={[styles.bannerText, { color: msg.type === 'ok' ? colors.success : colors.danger }]}>{msg.text}</Text>
        </View>
      )}

      {/* Hero */}
      <View style={styles.heroCard}>
        <View style={styles.coverBox}>
          {cover ? (
            <Image
              source={{ uri: absUrl(cover) }}
              style={styles.coverImg}
              resizeMode="cover"
              pointerEvents="none"
            />
          ) : null}
          <TouchableOpacity style={styles.coverOverlay} onPress={() => pickAndUpload('cover')} disabled={!!uploading}>
            {uploading === 'cover' ? <ActivityIndicator size="small" color={colors.yeditepeBlue} /> : <Text style={styles.coverOverlayText}>📷 Kapak Degistir</Text>}
          </TouchableOpacity>
        </View>
        <View style={styles.logoRow}>
          <View>
            <View style={styles.logoBox}>
              {logo ? <Image source={{ uri: absUrl(logo) }} style={styles.logoImg} /> : <Text style={styles.logoFallback}>{club.name?.charAt(0)}</Text>}
            </View>
            <TouchableOpacity style={styles.logoEdit} onPress={() => pickAndUpload('logo')} disabled={!!uploading}>
              {uploading === 'logo' ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.logoEditText}>+</Text>}
            </TouchableOpacity>
          </View>
          <View style={styles.clubMetaBox}>
            <Text style={styles.clubMetaName}>{club.name}</Text>
            <Text style={styles.clubMetaCat}>{club.category}</Text>
          </View>
        </View>
      </View>

      {/* Temel Bilgiler */}
      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>Temel Bilgiler</Text>

        <Text style={styles.fieldLabel}>Aciklama</Text>
        <TextInput
          style={[styles.fieldInput, { height: 90, textAlignVertical: 'top' }]}
          value={form.description}
          onChangeText={(t) => setForm({ ...form, description: t })}
          multiline
          placeholder="Kulubunuzu taniten bir metin..."
          placeholderTextColor={colors.textTertiary}
        />

        <Text style={styles.fieldLabel}>Kurulus Yili</Text>
        <TextInput
          style={styles.fieldInput}
          value={form.foundedYear}
          onChangeText={(t) => setForm({ ...form, foundedYear: t })}
          keyboardType="numeric"
          placeholder="2020"
          placeholderTextColor={colors.textTertiary}
        />

        <Text style={styles.fieldLabel}>Uyelik Tipi</Text>
        <View style={styles.categoryRow}>
          {[{ v: 'OPEN', l: 'Serbest' }, { v: 'RESTRICTED', l: 'Onay Gerekli' }].map((o) => (
            <TouchableOpacity
              key={o.v}
              style={[styles.catBtn, form.membershipType === o.v && styles.catBtnActive]}
              onPress={() => setForm({ ...form, membershipType: o.v })}
            >
              <Text style={[styles.catBtnText, form.membershipType === o.v && styles.catBtnTextActive]}>{o.l}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Sosyal Medya */}
      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>Sosyal Medya & Web</Text>
        {[
          { k: 'instagram', l: 'Instagram', p: 'https://instagram.com/...' },
          { k: 'linkedin', l: 'LinkedIn', p: 'https://linkedin.com/company/...' },
          { k: 'discord', l: 'Discord', p: 'https://discord.gg/...' },
          { k: 'website', l: 'Web Sitesi', p: 'https://...' },
        ].map((f) => (
          <View key={f.k}>
            <Text style={styles.fieldLabel}>{f.l}</Text>
            <TextInput
              style={styles.fieldInput}
              value={form[f.k]}
              onChangeText={(t) => setForm({ ...form, [f.k]: t })}
              placeholder={f.p}
              placeholderTextColor={colors.textTertiary}
              autoCapitalize="none"
            />
          </View>
        ))}
      </View>

      <TouchableOpacity style={styles.saveBtn} onPress={save} disabled={saving}>
        <Text style={styles.saveBtnText}>{saving ? 'Kaydediliyor...' : 'Degisiklikleri Kaydet'}</Text>
      </TouchableOpacity>

      <View style={{ height: 30 }} />
    </View>
  );
}

const PERMISSIONS = [
  { key: 'POST', label: 'Sohbete Yazabilir' },
  { key: 'MODERATE', label: 'Mesaj Silebilir' },
  { key: 'CREATE_ANNOUNCEMENT', label: 'Duyuru Olusturabilir' },
  { key: 'CREATE_EVENT', label: 'Etkinlik Olusturabilir' },
  { key: 'MANAGE_MEMBERS', label: 'Uye Onaylayabilir' },
];
// web/src/app/(shell)/clubs/[id]/roles ile birebir aynı palet
const COLOR_PRESETS = ['#4F46E5', '#10B981', '#F59E0B', '#EF4444', '#EC4899', '#8B5CF6', '#06B6D4', colors.yeditepeBlue];

function MemberRowMobile({ mem, clubId, onChanged, onRemove }: { mem: any; clubId: string; onChanged: () => void; onRemove?: () => void }) {
  const [open, setOpen] = useState(false);
  const [roles, setRoles] = useState<any[]>([]);

  const openModal = async () => {
    const { data } = await api.get(`/clubs/${clubId}/roles`).catch(() => ({ data: [] }));
    setRoles(data);
    setOpen(true);
  };

  const assign = async (roleId: string | null) => {
    try {
      await api.patch(`/memberships/${mem.id}/custom-role`, { roleId });
      setOpen(false);
      onChanged();
    } catch (e: any) {
      Alert.alert('Hata', e?.response?.data?.message || 'Islem basarisiz');
    }
  };

  return (
    <>
      <View style={rolesStyles.memberRow}>
        <TouchableOpacity onPress={openModal} style={{ flexDirection: 'row', flex: 1, alignItems: 'center', gap: 10 }}>
          <Avatar uri={mem.user?.profilePhoto} name={mem.user?.fullName} size={36} />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={rolesStyles.name}>{mem.user?.fullName}</Text>
              {mem.customRole ? (
                <View style={[rolesStyles.rolePill, { backgroundColor: mem.customRole.color + '22' }]}>
                  <Text style={[rolesStyles.rolePillText, { color: mem.customRole.color }]}>{mem.customRole.name}</Text>
                </View>
              ) : (
                <View style={rolesStyles.memberPillGray}>
                  <Text style={rolesStyles.memberPillGrayText}>Uye</Text>
                </View>
              )}
            </View>
            <Text style={rolesStyles.email}>{mem.user?.email}</Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity onPress={openModal} style={{ paddingHorizontal: 8 }}>
          <Text style={{ color: colors.yeditepeBlue, fontSize: 11, fontWeight: '700' }}>Rol</Text>
        </TouchableOpacity>
        {onRemove && (
          <TouchableOpacity onPress={onRemove} style={{ paddingHorizontal: 8 }}>
            <Text style={{ color: colors.danger, fontSize: 11, fontWeight: '700' }}>Cikar</Text>
          </TouchableOpacity>
        )}
      </View>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <TouchableOpacity style={rolesStyles.overlay} activeOpacity={1} onPress={() => setOpen(false)}>
          <View style={rolesStyles.sheet}>
            <Text style={rolesStyles.sheetTitle}>Rol Sec — {mem.user?.fullName}</Text>
            <TouchableOpacity
              style={[rolesStyles.roleOpt, !mem.customRoleId && rolesStyles.roleOptActive]}
              onPress={() => assign(null)}
            >
              <Text style={rolesStyles.roleOptText}>Rolsuz</Text>
            </TouchableOpacity>
            {roles.map((r: any) => (
              <TouchableOpacity
                key={r.id}
                style={[rolesStyles.roleOpt, mem.customRoleId === r.id && rolesStyles.roleOptActive]}
                onPress={() => assign(r.id)}
              >
                <View style={[rolesStyles.colorDot, { backgroundColor: r.color }]} />
                <Text style={rolesStyles.roleOptText}>{r.name}</Text>
              </TouchableOpacity>
            ))}
            {roles.length === 0 && (
              <Text style={{ color: colors.textTertiary, fontSize: 12, paddingVertical: 8 }}>
                Henuz rol yok. "Roller" sekmesinden ekleyin.
              </Text>
            )}
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

function ClubRolesManagerMobile({ clubId }: { clubId: string }) {
  const [roles, setRoles] = useState<any[]>([]);
  const [editing, setEditing] = useState<any | null>(null);
  const [creating, setCreating] = useState(false);

  const load = () => api.get(`/clubs/${clubId}/roles`).then((r) => setRoles(r.data)).catch(() => {});

  useEffect(() => {
    load();
  }, [clubId]);

  const remove = (id: string) => {
    Alert.alert('Rolu Sil', 'Emin misiniz?', [
      { text: 'Iptal', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          await api.delete(`/club-roles/${id}`);
          load();
        },
      },
    ]);
  };

  return (
    <View style={{ padding: 14 }}>
      <TouchableOpacity style={rolesStyles.addBtn} onPress={() => setCreating(true)}>
        <Text style={rolesStyles.addBtnText}>+ Yeni Rol</Text>
      </TouchableOpacity>

      {roles.map((r: any) => (
        <View key={r.id} style={rolesStyles.roleCard}>
          <View style={[rolesStyles.colorBox, { backgroundColor: r.color }]} />
          <View style={{ flex: 1 }}>
            <Text style={rolesStyles.roleName}>{r.name}</Text>
            <Text style={rolesStyles.roleDesc}>
              {r.permissions?.length
                ? r.permissions.map((p: string) => PERMISSIONS.find((P) => P.key === p)?.label || p).join(' · ')
                : 'Izin yok'}
            </Text>
          </View>
          <TouchableOpacity onPress={() => setEditing(r)}>
            <Text style={{ color: colors.yeditepeBlue, fontSize: 12, fontWeight: '700' }}>Duzenle</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => remove(r.id)} style={{ marginLeft: 12 }}>
            <Text style={{ color: colors.danger, fontSize: 12, fontWeight: '700' }}>Sil</Text>
          </TouchableOpacity>
        </View>
      ))}

      {roles.length === 0 && (
        <Text style={{ color: colors.textTertiary, textAlign: 'center', marginTop: 30 }}>Henuz rol yok.</Text>
      )}

      {(creating || editing) && (
        <RoleFormMobile
          clubId={clubId}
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
    </View>
  );
}

function RoleFormMobile({
  clubId,
  initial,
  onClose,
  onSaved,
}: {
  clubId: string;
  initial: any | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(initial?.name || '');
  const [color, setColor] = useState(initial?.color || COLOR_PRESETS[0]);
  const [perms, setPerms] = useState<string[]>(initial?.permissions || []);
  const [saving, setSaving] = useState(false);

  const togglePerm = (key: string) =>
    setPerms((p) => (p.includes(key) ? p.filter((x) => x !== key) : [...p, key]));

  const save = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      if (initial) {
        await api.patch(`/club-roles/${initial.id}`, { name, color, permissions: perms });
      } else {
        await api.post(`/clubs/${clubId}/roles`, { name, color, permissions: perms });
      }
      onSaved();
    } catch (e: any) {
      Alert.alert('Hata', e?.response?.data?.message || 'Kayit basarisiz');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={rolesStyles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={rolesStyles.bigSheet}>
          <Text style={rolesStyles.sheetTitle}>{initial ? 'Rolu Duzenle' : 'Yeni Rol'}</Text>

          <Text style={rolesStyles.fieldLbl}>Rol Adi</Text>
          <TextInput
            style={rolesStyles.input}
            value={name}
            onChangeText={setName}
            placeholder="Ornek: Yonetim Kurulu"
            placeholderTextColor={colors.textTertiary}
          />

          <Text style={rolesStyles.fieldLbl}>Renk</Text>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
            {COLOR_PRESETS.map((c) => (
              <TouchableOpacity
                key={c}
                style={[
                  rolesStyles.colorPick,
                  { backgroundColor: c },
                  color === c && rolesStyles.colorPickActive,
                ]}
                onPress={() => setColor(c)}
              />
            ))}
          </View>

          <Text style={rolesStyles.fieldLbl}>Izinler</Text>
          <ScrollView style={{ maxHeight: 180, marginBottom: 12 }}>
            {PERMISSIONS.map((p) => (
              <TouchableOpacity key={p.key} style={rolesStyles.permRow} onPress={() => togglePerm(p.key)}>
                <View style={[rolesStyles.checkbox, perms.includes(p.key) && rolesStyles.checkboxActive]}>
                  {perms.includes(p.key) && <Text style={{ color: '#fff', fontSize: 12 }}>✓</Text>}
                </View>
                <Text style={{ fontSize: 13, color: colors.text }}>{p.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity style={rolesStyles.cancelBtn} onPress={onClose}>
              <Text style={rolesStyles.cancelBtnText}>Iptal</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[rolesStyles.saveBtn2, (saving || !name.trim()) && { opacity: 0.5 }]} onPress={save} disabled={saving || !name.trim()}>
              <Text style={rolesStyles.saveBtn2Text}>{saving ? 'Kaydediliyor...' : 'Kaydet'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const rolesStyles = StyleSheet.create({
  addBtn: {
    backgroundColor: colors.yeditepeBlue,
    paddingVertical: 11,
    paddingHorizontal: spacing.s4,
    borderRadius: radius.sm,
    alignItems: 'center',
    marginBottom: spacing.s3,
  },
  addBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  roleCard: {
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.s4,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.s2,
  },
  colorBox: { width: 36, height: 36, borderRadius: radius.sm, marginRight: spacing.s3 },
  roleName: { fontWeight: '700', color: colors.text, fontSize: 14, letterSpacing: -0.1 },
  roleDesc: { fontSize: 11, color: colors.textSecondary, marginTop: 2, lineHeight: 15 },

  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.s3,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 6,
    gap: spacing.s3,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.yeditepeBlue50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { fontWeight: '800', color: colors.yeditepeBlue, fontSize: 14 },
  name: { fontWeight: '700', color: colors.text, fontSize: 13 },
  email: { fontSize: 11, color: colors.textSecondary },
  rolePill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.full },
  rolePillText: { fontSize: 10, fontWeight: '700' },
  memberPillGray: {
    backgroundColor: colors.bgMuted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  memberPillGrayText: { color: colors.textSecondary, fontSize: 10, fontWeight: '700' },

  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.s5,
  },
  sheet: { backgroundColor: colors.surface, borderRadius: 20, padding: spacing.s5, width: '100%' },
  bigSheet: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: spacing.s5,
    width: '100%',
    maxHeight: '90%',
  },
  sheetTitle: { fontWeight: '700', fontSize: 17, color: colors.text, marginBottom: spacing.s3, letterSpacing: -0.2 },

  roleOpt: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.s3,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 6,
    gap: spacing.s2,
  },
  roleOptActive: { backgroundColor: colors.yeditepeBlue50, borderColor: colors.yeditepeBlue200 },
  roleOptText: { color: colors.text, fontSize: 13, fontWeight: '700' },
  colorDot: { width: 14, height: 14, borderRadius: 7 },

  fieldLbl: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: spacing.s2,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.s3,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.text,
    marginBottom: spacing.s3,
  },
  colorPick: { width: 36, height: 36, borderRadius: radius.sm, borderWidth: 2, borderColor: 'transparent' },
  colorPickActive: { borderColor: colors.text },

  permRow: { flexDirection: 'row', alignItems: 'center', padding: spacing.s2, gap: spacing.s3 },
  checkbox: {
    width: 18,
    height: 18,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxActive: { backgroundColor: colors.yeditepeBlue, borderColor: colors.yeditepeBlue },

  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
  },
  cancelBtnText: { color: colors.text, fontWeight: '700' },
  saveBtn2: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: radius.sm,
    backgroundColor: colors.yeditepeBlue,
    alignItems: 'center',
  },
  saveBtn2Text: { color: '#fff', fontWeight: '700' },
});

type ChatMsg = {
  id: string;
  body: string;
  createdAt: string;
  isHidden: boolean;
  isPinned: boolean;
  isAdminMessage?: boolean;
  user?: { id: string; fullName: string; profilePhoto?: string | null };
  role?: { name: string; color: string } | null;
};
type ChatListResp = { pinned: ChatMsg | null; messages: ChatMsg[]; isBanned: boolean; isAdmin: boolean };
type ChatBan = { membershipId: string; userId: string; fullName: string; chatBannedAt: string };

function AdminChatMobile({ clubId }: { clubId: string }) {
  const [pinned, setPinned] = useState<ChatMsg | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [bans, setBans] = useState<ChatBan[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [openMenu, setOpenMenu] = useState<ChatMsg | null>(null);
  const [showBans, setShowBans] = useState(false);

  const load = async () => {
    try {
      const { data } = await api.get<ChatListResp>(`/clubs/${clubId}/messages?limit=50`);
      setPinned(data.pinned);
      setMessages(data.messages);
      const r = await api.get<ChatBan[]>(`/clubs/${clubId}/chat-bans`).catch(() => ({ data: [] }));
      setBans(r.data);
    } catch {
      setMessages([]);
    }
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [clubId]);

  const send = async () => {
    if (!text.trim()) return;
    setSending(true);
    try {
      await api.post(`/clubs/${clubId}/messages`, { body: text.trim() });
      setText('');
      load();
    } catch (e: any) {
      Alert.alert('Hata', e?.response?.data?.message || 'Gonderilemedi');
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
      Alert.alert('Hata', e?.response?.data?.message || 'Islem basarisiz');
    }
  };

  const hide = (id: string) => action(() => api.patch(`/club-messages/${id}/hide`));
  const unhide = (id: string) => action(() => api.patch(`/club-messages/${id}/unhide`));
  const pin = (id: string) => action(() => api.patch(`/club-messages/${id}/pin`));
  const unpin = (id: string) => action(() => api.patch(`/club-messages/${id}/unpin`));
  const remove = (id: string) =>
    Alert.alert('Mesaji sil', 'Kalici olarak silinsin mi?', [
      { text: 'Iptal', style: 'cancel', onPress: () => setOpenMenu(null) },
      { text: 'Sil', style: 'destructive', onPress: () => action(() => api.delete(`/club-messages/${id}`)) },
    ]);
  const ban = (m: ChatMsg) => {
    if (!m.user?.id) return;
    Alert.alert('Uyeyi sustur', `${m.user.fullName} susturulsun mu?`, [
      { text: 'Iptal', style: 'cancel', onPress: () => setOpenMenu(null) },
      { text: 'Sustur', style: 'destructive', onPress: () => action(() => api.post(`/clubs/${clubId}/chat-bans/${m.user!.id}`)) },
    ]);
  };
  const unban = async (uid: string) => {
    try {
      await api.delete(`/clubs/${clubId}/chat-bans/${uid}`);
      await load();
    } catch {
      Alert.alert('Hata', 'Susturma kaldirilamadi');
    }
  };

  return (
    <View style={{ padding: 12 }}>
      <TouchableOpacity onPress={() => setShowBans(true)} style={adminChatStyles.bansBtn}>
        <Text style={adminChatStyles.bansBtnText}>Susturulan uyeler ({bans.length})</Text>
      </TouchableOpacity>

      {pinned && (
        <View style={adminChatStyles.pinnedBar}>
          <Text style={{ fontSize: 16 }}>📌</Text>
          <View style={{ flex: 1 }}>
            <Text style={adminChatStyles.pinnedLabel}>Sabitlenmis — {pinned.user?.fullName}</Text>
            <Text style={adminChatStyles.pinnedBody} numberOfLines={2}>
              {pinned.isHidden ? '[silindi]' : pinned.body}
            </Text>
          </View>
          <TouchableOpacity onPress={() => unpin(pinned.id)}>
            <Text style={adminChatStyles.pinnedAction}>Kaldir</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={adminChatStyles.box}>
        {messages.length === 0 && (
          <Text style={{ textAlign: 'center', color: colors.textTertiary, padding: 20, fontSize: 13 }}>
            Henuz mesaj yok. Uyelerinle sohbete basla!
          </Text>
        )}
        {messages.map((m) => {
          const isOwn = m.user?.id === clubId || !!m.isAdminMessage;
          return (
            <View key={m.id} style={[adminChatStyles.msgRow, isOwn && { flexDirection: 'row-reverse' }]}>
              {!isOwn && (
                <Avatar uri={m.user?.profilePhoto} name={m.user?.fullName} size={32} />
              )}
              <View style={{ maxWidth: '78%' }}>
                {!isOwn && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 3, flexWrap: 'wrap' }}>
                    {m.role ? (
                      <View style={[adminChatStyles.rolePill, { backgroundColor: m.role.color + '22' }]}>
                        <Text style={[adminChatStyles.rolePillText, { color: m.role.color }]}>{m.role.name}</Text>
                      </View>
                    ) : (
                      <View style={adminChatStyles.memberPill}>
                        <Text style={adminChatStyles.memberPillText}>Uye</Text>
                      </View>
                    )}
                    <Text style={adminChatStyles.name}>{m.user?.fullName}</Text>
                  </View>
                )}
                <TouchableOpacity
                  onLongPress={() => setOpenMenu(m)}
                  delayLongPress={250}
                  style={[
                    adminChatStyles.bubble,
                    isOwn ? adminChatStyles.bubbleOwn : adminChatStyles.bubbleOther,
                    m.isPinned && !isOwn ? { backgroundColor: 'rgba(255,203,61,0.18)', borderColor: 'rgba(255,203,61,0.45)' } : null,
                    m.isHidden ? { opacity: 0.6 } : null,
                  ]}
                >
                  {m.isPinned && (
                    <Text style={{ fontSize: 11, marginRight: 2, color: isOwn ? 'rgba(255,255,255,0.85)' : colors.warning }}>📌</Text>
                  )}
                  <Text style={[adminChatStyles.bubbleBody, isOwn && { color: 'white' }, m.isHidden && { fontStyle: 'italic' }]}>
                    {m.body}
                  </Text>
                </TouchableOpacity>
                <Text style={[adminChatStyles.time, isOwn && { textAlign: 'right' }]}>
                  {format(new Date(m.createdAt), 'd MMM · HH:mm', { locale: tr })}
                </Text>
              </View>
            </View>
          );
        })}
      </View>

      <View style={adminChatStyles.sendRow}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Admin olarak mesaj yaz..."
          placeholderTextColor={colors.textTertiary}
          style={adminChatStyles.input}
        />
        <TouchableOpacity
          onPress={send}
          disabled={sending || !text.trim()}
          style={[adminChatStyles.sendBtn, (!text.trim() || sending) && { opacity: 0.4 }]}
        >
          <Text style={adminChatStyles.sendBtnText}>Gonder</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={!!openMenu} transparent animationType="fade" onRequestClose={() => setOpenMenu(null)}>
        <TouchableOpacity activeOpacity={1} style={adminChatStyles.modalOverlay} onPress={() => setOpenMenu(null)}>
          <View style={adminChatStyles.modalSheet}>
            {openMenu && (() => {
              const m = openMenu;
              const isOwn = m.user?.id === clubId || !!m.isAdminMessage;
              return (
                <>
                  {!isOwn && (
                    <>
                      {m.isHidden ? (
                        <AdminMenuRow label="Goster" onPress={() => unhide(m.id)} />
                      ) : (
                        <AdminMenuRow label="Gizle" onPress={() => hide(m.id)} />
                      )}
                      {m.isPinned ? (
                        <AdminMenuRow label="Sabiti kaldir" onPress={() => unpin(m.id)} />
                      ) : (
                        <AdminMenuRow label="Sabitle" onPress={() => pin(m.id)} />
                      )}
                      <AdminMenuRow label="Kalici sil" danger onPress={() => remove(m.id)} />
                      {!m.isAdminMessage && m.user?.id && (
                        <AdminMenuRow label="Uyeyi sustur" danger onPress={() => ban(m)} />
                      )}
                    </>
                  )}
                  {isOwn && <AdminMenuRow label="Kalici sil" danger onPress={() => remove(m.id)} />}
                  <AdminMenuRow label="Iptal" onPress={() => setOpenMenu(null)} />
                </>
              );
            })()}
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal visible={showBans} transparent animationType="slide" onRequestClose={() => setShowBans(false)}>
        <TouchableOpacity activeOpacity={1} style={adminChatStyles.modalOverlay} onPress={() => setShowBans(false)}>
          <View style={adminChatStyles.bansSheet}>
            <Text style={adminChatStyles.sheetTitle}>Susturulan uyeler</Text>
            {bans.length === 0 ? (
              <Text style={{ color: colors.textTertiary, padding: 12 }}>Susturulan uye yok.</Text>
            ) : (
              bans.map((b) => (
                <View key={b.userId} style={adminChatStyles.banRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={adminChatStyles.banName}>{b.fullName}</Text>
                    <Text style={adminChatStyles.banDate}>
                      {format(new Date(b.chatBannedAt), 'd MMM · HH:mm', { locale: tr })}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => unban(b.userId)} style={adminChatStyles.unbanBtn}>
                    <Text style={adminChatStyles.unbanBtnText}>Kaldir</Text>
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

function AdminMenuRow({ label, danger, onPress }: { label: string; danger?: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} style={adminChatStyles.menuRow}>
      <Text style={[adminChatStyles.menuRowText, danger && { color: colors.danger }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const adminChatStyles = StyleSheet.create({
  bansBtn: {
    alignSelf: 'flex-end',
    backgroundColor: 'rgba(240,68,56,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(240,68,56,0.22)',
    paddingHorizontal: spacing.s3,
    paddingVertical: 7,
    borderRadius: radius.sm,
    marginBottom: spacing.s3,
  },
  bansBtnText: { color: colors.danger, fontSize: 11, fontWeight: '700' },

  // Pinned message bar (web sunshine accent)
  pinnedBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.s3,
    padding: spacing.s3,
    backgroundColor: 'rgba(255,203,61,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,203,61,0.45)',
    borderRadius: radius.sm,
    marginBottom: spacing.s3,
  },
  pinnedLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: colors.warning,
    marginBottom: 2,
    textTransform: 'uppercase',
  },
  pinnedBody: { fontSize: 13, color: colors.text },
  pinnedAction: { color: colors.warning, fontSize: 12, fontWeight: '700' },

  // Chat box (web .panel)
  box: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: spacing.s3,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 300,
  },
  msgRow: { flexDirection: 'row', gap: spacing.s2, marginBottom: spacing.s3, alignItems: 'flex-end' },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: colors.yeditepeBlue50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { fontWeight: '800', color: colors.yeditepeBlue, fontSize: 13 },
  rolePill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.full },
  rolePillText: { fontSize: 10, fontWeight: '700' },
  adminPill: {
    backgroundColor: colors.yeditepeBlue50,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  adminPillText: { color: colors.yeditepeBlue, fontSize: 10, fontWeight: '700' },
  memberPill: {
    backgroundColor: colors.bgMuted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  memberPillText: { color: colors.textSecondary, fontSize: 10, fontWeight: '700' },
  name: { fontSize: 12, fontWeight: '700', color: colors.text },
  time: { fontSize: 10, color: colors.textTertiary, marginTop: 3 },

  // Message bubble (web own=blue, other=subtle)
  bubble: {
    paddingHorizontal: spacing.s3,
    paddingVertical: 9,
    borderRadius: radius.md,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  bubbleOwn: { backgroundColor: colors.yeditepeBlue, alignSelf: 'flex-end' },
  bubbleOther: {
    backgroundColor: colors.bgSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    alignSelf: 'flex-start',
  },
  bubbleBody: { fontSize: 13, lineHeight: 19, color: colors.text },

  // Send row (web chat input)
  sendRow: { flexDirection: 'row', gap: spacing.s2, marginTop: spacing.s3 },
  input: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.s3,
    paddingVertical: 10,
    color: colors.text,
    fontSize: 14,
  },
  sendBtn: {
    backgroundColor: colors.yeditepeBlue,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.s4,
    justifyContent: 'center',
  },
  sendBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },

  // Modal sheets
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingVertical: spacing.s2,
  },
  menuRow: { paddingHorizontal: spacing.s5, paddingVertical: 14 },
  menuRowText: { fontSize: 15, fontWeight: '700', color: colors.text },

  bansSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: spacing.s5,
    maxHeight: '70%',
  },
  sheetTitle: { fontSize: 17, fontWeight: '700', color: colors.text, marginBottom: spacing.s3, letterSpacing: -0.2 },
  banRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.s3,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    marginBottom: spacing.s2,
  },
  banName: { fontSize: 13, fontWeight: '700', color: colors.text },
  banDate: { fontSize: 11, color: colors.textTertiary, marginTop: 2 },
  unbanBtn: {
    backgroundColor: colors.yeditepeBlue50,
    paddingHorizontal: spacing.s3,
    paddingVertical: 8,
    borderRadius: radius.sm,
  },
  unbanBtnText: { color: colors.yeditepeBlue, fontSize: 11, fontWeight: '700' },
});
