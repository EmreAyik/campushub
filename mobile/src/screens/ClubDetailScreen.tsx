import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Image, Alert } from 'react-native';
import Screen from '../components/Screen';
import Card from '../components/Card';
import Btn from '../components/Btn';
import { colors, radius } from '../lib/tokens';
import { ArrowLeft, Users, Calendar, Heart } from '../components/Icon';
import api from '../lib/api';
import { useAuth } from '../lib/auth-context';
import { absUrl } from '../lib/media';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

type Club = {
  id: string;
  name: string;
  description?: string;
  category?: string;
  logoUrl?: string;
  coverImageUrl?: string;
};
type Stats = { memberCount: number; eventCount: number; announcementCount: number };
type Ann = { id: string; title: string; body: string; category: string; publishedAt: string };
type Evt = { id: string; title: string; date: string; location: string; capacity: number; registrationCount?: number };

export default function ClubDetailScreen({
  route,
  navigation,
}: {
  route: { params: { id: string } };
  navigation: { goBack: () => void; navigate: (name: string, params?: unknown) => void };
}) {
  const { id } = route.params;
  const { user } = useAuth();
  const [club, setClub] = useState<Club | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [announcements, setAnnouncements] = useState<Ann[]>([]);
  const [events, setEvents] = useState<Evt[]>([]);
  const [isMember, setIsMember] = useState<'none' | 'pending' | 'active'>('none');
  const [tab, setTab] = useState<'announcements' | 'events'>('announcements');

  const load = async () => {
    try {
      const [c, s, a, e, my] = await Promise.all([
        api.get(`/clubs/${id}`).then((r) => r.data),
        api.get(`/clubs/${id}/stats`).then((r) => r.data).catch(() => null),
        api.get(`/announcements/club/${id}`).then((r) => r.data).catch(() => []),
        api.get(`/events/club/${id}`).then((r) => r.data).catch(() => []),
        user ? api.get('/memberships/my').then((r) => r.data).catch(() => []) : Promise.resolve([]),
      ]);
      setClub(c);
      setStats(s);
      setAnnouncements(a);
      setEvents(e);
      const me = my.find((m: { club: { id: string }; status: string }) => m.club?.id === id);
      setIsMember(me ? (me.status === 'ACTIVE' ? 'active' : 'pending') : 'none');
    } catch {}
  };
  useEffect(() => {
    load();
  }, [id]);

  const join = async () => {
    try {
      await api.post(`/memberships/join/${id}`);
      await load();
    } catch (err) {
      Alert.alert('Hata', (err as { response?: { data?: { message?: string } } }).response?.data?.message || 'Katılamadın');
    }
  };
  const leave = async () => {
    try {
      await api.delete(`/memberships/leave/${id}`);
      await load();
    } catch {}
  };

  if (!club) {
    return (
      <Screen>
        <Text style={{ padding: 20 }}>Yükleniyor…</Text>
      </Screen>
    );
  }

  return (
    <Screen scroll background={colors.bg}>
      {/* Hero — cover Image MUTLAKA back button + logodan ÖNCE render edilmeli ve
          pointerEvents="none" verilmeli; aksi halde absoluteFillObject ile back butonu
          tıklamayı yutar. */}
      <View style={[styles.hero, { backgroundColor: colors.yeditepeBlue }]}>
        {club.coverImageUrl && (
          <Image
            source={{ uri: absUrl(club.coverImageUrl) }}
            style={{ ...StyleSheet.absoluteFillObject, opacity: 0.5 }}
            pointerEvents="none"
          />
        )}
        <Pressable
          onPress={() => navigation.goBack?.()}
          style={styles.backBtn}
          hitSlop={10}
        >
          <ArrowLeft size={20} color="white" />
        </Pressable>
        <View style={styles.heroOverlay}>
          <View style={styles.clubLogo}>
            {club.logoUrl ? (
              <Image source={{ uri: absUrl(club.logoUrl) }} style={{ width: 72, height: 72, borderRadius: 20 }} />
            ) : (
              <Text style={{ color: 'white', fontSize: 32, fontWeight: '800' }}>{club.name[0]}</Text>
            )}
          </View>
        </View>
      </View>

      <View style={{ paddingHorizontal: 20, paddingTop: 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <Text style={styles.title}>{club.name}</Text>
          {club.category && (
            <View style={styles.catChip}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: colors.yeditepeBlue }}>{club.category}</Text>
            </View>
          )}
        </View>
        {club.description && <Text style={styles.desc}>{club.description}</Text>}

        <View style={styles.statsRow}>
          <StatPill value={stats?.memberCount ?? 0} label="Üye" icon={<Users size={16} color={colors.text} />} />
          <StatPill value={stats?.eventCount ?? events.length} label="Etkinlik" icon={<Calendar size={16} color={colors.text} />} />
          <StatPill value={stats?.announcementCount ?? announcements.length} label="Duyuru" icon={<Heart size={16} color={colors.text} />} />
        </View>

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
          {isMember === 'active' ? (
            <Btn variant="secondary" onPress={leave} block>
              ✓ Üye — Ayrıl
            </Btn>
          ) : isMember === 'pending' ? (
            <Btn variant="secondary" disabled block>
              Onay bekliyor…
            </Btn>
          ) : (
            <Btn variant="primary" onPress={join} block>
              Kulübe katıl
            </Btn>
          )}
        </View>

        {isMember === 'active' && (
          <View style={{ marginTop: 10 }}>
            <Btn
              variant="primary"
              block
              onPress={() => navigation.navigate?.('ClubChat', { id, name: club.name })}
            >
              💬 Kulüp sohbeti
            </Btn>
          </View>
        )}

        {/* Tabs */}
        <View style={styles.tabs}>
          <TabBtn active={tab === 'announcements'} onPress={() => setTab('announcements')} label="Duyurular" />
          <TabBtn active={tab === 'events'} onPress={() => setTab('events')} label="Etkinlikler" />
        </View>

        {tab === 'announcements' ? (
          announcements.length === 0 ? (
            <Card><Text style={{ color: colors.textTertiary }}>Henüz duyuru yok.</Text></Card>
          ) : (
            announcements.slice(0, 8).map((a) => (
              <Card key={a.id} style={{ marginBottom: 10 }}>
                <Text style={styles.rowTitle}>{a.title}</Text>
                <Text style={{ color: colors.textSecondary, fontSize: 13, marginTop: 4 }} numberOfLines={3}>
                  {a.body}
                </Text>
                <Text style={{ color: colors.textTertiary, fontSize: 11, fontWeight: '600', marginTop: 8 }}>
                  {format(new Date(a.publishedAt), 'd MMM · HH:mm', { locale: tr })}
                </Text>
              </Card>
            ))
          )
        ) : events.length === 0 ? (
          <Card><Text style={{ color: colors.textTertiary }}>Yaklaşan etkinlik yok.</Text></Card>
        ) : (
          events.slice(0, 8).map((e) => (
            <Pressable key={e.id} onPress={() => navigation.navigate?.('EventDetail', { id: e.id })}>
              <Card style={{ marginBottom: 10 }}>
                <Text style={styles.rowTitle}>{e.title}</Text>
                <Text style={{ color: colors.textTertiary, fontSize: 12, fontWeight: '600', marginTop: 4 }}>
                  {format(new Date(e.date), "d MMM · HH:mm", { locale: tr })} · {e.location}
                </Text>
              </Card>
            </Pressable>
          ))
        )}
      </View>
    </Screen>
  );
}

function StatPill({ value, label, icon }: { value: number | string; label: string; icon: React.ReactNode }) {
  return (
    <View style={styles.statPill}>
      {icon}
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function TabBtn({ active, onPress, label }: { active: boolean; onPress: () => void; label: string }) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.tabBtn, active && { borderBottomColor: colors.yeditepeBlue, borderBottomWidth: 2 }]}
    >
      <Text style={{ color: active ? colors.yeditepeBlue : colors.textSecondary, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hero: { height: 220, justifyContent: 'space-between', padding: 20, paddingTop: 10, position: 'relative' },
  heroOverlay: { alignItems: 'flex-start' },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
    elevation: 2,
  },
  clubLogo: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  title: { fontSize: 26, fontWeight: '800', letterSpacing: -0.5, color: colors.text },
  catChip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: colors.yeditepeBlue50 },
  desc: { fontSize: 14, color: colors.textSecondary, lineHeight: 21, marginTop: 4 },
  statsRow: { flexDirection: 'row', gap: 10, marginTop: 16 },
  statPill: {
    flex: 1,
    backgroundColor: colors.bgSubtle,
    borderRadius: 14,
    padding: 12,
    alignItems: 'center',
  },
  statValue: { fontSize: 20, fontWeight: '800', marginTop: 6, color: colors.text, letterSpacing: -0.3 },
  statLabel: { fontSize: 11, color: colors.textTertiary, fontWeight: '600', marginTop: 2 },
  tabs: { flexDirection: 'row', gap: 16, marginTop: 20, borderBottomWidth: 1, borderBottomColor: colors.border, marginBottom: 16 },
  tabBtn: { paddingVertical: 10, marginBottom: -1 },
  rowTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
});
