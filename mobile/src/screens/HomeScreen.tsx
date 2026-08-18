import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Image } from 'react-native';
import { colors, radius, shadow } from '../lib/tokens';
import Screen from '../components/Screen';
import Card from '../components/Card';
import { Sparkles, Bell, Clock, MapPin } from '../components/Icon';
import { useAuth } from '../lib/auth-context';
import api from '../lib/api';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';
import { absUrl } from '../lib/media';

type Club = { id: string; name: string; logoUrl?: string; category?: string };
type Evt = {
  id: string;
  title: string;
  location: string;
  date: string;
  capacity: number;
  registrationCount?: number;
  club?: Club;
};
type Ann = {
  id: string;
  title: string;
  body: string;
  category: 'URGENT' | 'EVENT' | 'GENERAL';
  publishedAt: string;
  photoUrl?: string;
  club?: Club;
};

const CLUB_COLORS = ['#0B3D91', '#A78BFA', '#2DD4BF', '#FF7AB6', '#FFCB3D', '#C6F24E', '#FF5B5B', '#1E5FD6'];

export default function HomeScreen({ navigation }: { navigation: { navigate: (name: string, params?: unknown) => void } }) {
  const { user } = useAuth();
  const [events, setEvents] = useState<Evt[]>([]);
  const [announcements, setAnnouncements] = useState<Ann[]>([]);
  const [myClubs, setMyClubs] = useState<Club[]>([]);
  const [aiPicks, setAiPicks] = useState<Club[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [evRes, feedRes, mineRes, aiRes] = await Promise.all([
        api.get('/events/upcoming').catch(() => ({ data: [] })),
        api.get('/announcements/feed').catch(() => ({ data: [] })),
        api.get('/memberships/my').catch(() => ({ data: [] })),
        api.get('/ai-recommendations').catch(() => ({ data: [] })),
      ]);
      setEvents(evRes.data);
      setAnnouncements(feedRes.data);
      setMyClubs(
        (mineRes.data || [])
          .filter((m: { status?: string }) => m.status === 'ACTIVE')
          .map((m: { club: Club }) => m.club)
          .filter(Boolean),
      );
      setAiPicks((aiRes.data || []).slice(0, 4));
    } catch {}
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const firstName = user?.fullName?.split(' ')[0] ?? 'Hoş geldin';

  return (
    <Screen background={colors.bg} onRefresh={onRefresh} refreshing={refreshing}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Merhaba, {firstName} 👋</Text>
          <Text style={styles.sub}>Bugün kampüste neler var?</Text>
        </View>
        <Pressable style={styles.bellBtn}>
          <Bell size={20} color={colors.text} />
          <View style={styles.dot} />
        </Pressable>
      </View>

      <View style={styles.aiBanner}>
        <View style={styles.aiIconWrap}>
          <Sparkles color="white" size={20} />
        </View>
        <Text style={styles.aiTitle}>Sana özel AI önerileri</Text>
        <Text style={styles.aiSub}>İlgi alanlarına göre {aiPicks.length || 'yeni'} kulüp seçtik</Text>
        <View style={styles.miniClubs}>
          {(aiPicks.length ? aiPicks : [{ id: '1', name: 'Robotik' }, { id: '2', name: 'AI' }, { id: '3', name: 'Girişim' }]).slice(0, 3).map((c, i) => (
            <Pressable
              key={c.id}
              onPress={() => navigation.navigate?.('AIRecommendations')}
              style={styles.mc}
            >
              <View style={[styles.ml, { backgroundColor: CLUB_COLORS[i % CLUB_COLORS.length] }]}>
                <Text style={{ color: 'white', fontWeight: '800', fontSize: 11 }}>{c.name[0]}</Text>
              </View>
              <Text style={{ color: 'white', fontSize: 11, fontWeight: '700', flex: 1 }} numberOfLines={1}>
                {c.name}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {myClubs.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <View>
              <Text style={styles.sectionTitle}>Kulüplerim</Text>
              <Text style={styles.sectionSub}>{myClubs.length} kulüp</Text>
            </View>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 14 }}>
            {myClubs.map((c, i) => (
              <Pressable
                key={c.id}
                onPress={() => navigation.navigate?.('ClubDetail', { id: c.id })}
                style={styles.story}
              >
                <View style={styles.storyRing}>
                  <View style={[styles.storyLogo, { backgroundColor: CLUB_COLORS[i % CLUB_COLORS.length] }]}>
                    {c.logoUrl ? (
                      <Image source={{ uri: absUrl(c.logoUrl) }} style={{ width: '100%', height: '100%', borderRadius: 999 }} />
                    ) : (
                      <Text style={{ color: 'white', fontSize: 22, fontWeight: '800' }}>{c.name[0]}</Text>
                    )}
                  </View>
                </View>
                <Text style={styles.storyName} numberOfLines={2}>
                  {c.name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <View>
            <Text style={styles.sectionTitle}>Yaklaşan etkinlikler</Text>
            <Text style={styles.sectionSub}>Bu hafta · {events.length} etkinlik</Text>
          </View>
          <Pressable onPress={() => navigation.navigate?.('Events')}>
            <Text style={styles.see}>Tümü →</Text>
          </Pressable>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 14 }}>
          {events.length === 0 ? (
            <Text style={{ color: colors.textSecondary, fontSize: 14, padding: 12 }}>Yaklaşan etkinlik yok.</Text>
          ) : (
            events.slice(0, 6).map((e, i) => {
              const d = new Date(e.date);
              const color = CLUB_COLORS[i % CLUB_COLORS.length];
              return (
                <Pressable
                  key={e.id}
                  onPress={() => navigation.navigate?.('EventDetail', { id: e.id })}
                  style={styles.eventCard}
                >
                  <View style={[styles.cover, { backgroundColor: color }]}>
                    <View style={styles.dateTile}>
                      <Text style={styles.dateDay}>{format(d, 'd')}</Text>
                      <Text style={styles.dateMonth}>{format(d, 'MMM', { locale: tr }).toUpperCase()}</Text>
                    </View>
                    {e.club && (
                      <View style={styles.typeTag}>
                        <Text style={{ fontSize: 11, fontWeight: '700', color: colors.text }}>{e.club.name}</Text>
                      </View>
                    )}
                  </View>
                  <View style={styles.cardBody}>
                    <Text style={styles.cardTitle} numberOfLines={2}>
                      {e.title}
                    </Text>
                    <View style={styles.metaRow}>
                      <Clock size={14} color={colors.textTertiary} />
                      <Text style={styles.metaText}>{format(d, 'HH:mm')}</Text>
                    </View>
                    <View style={styles.metaRow}>
                      <MapPin size={14} color={colors.textTertiary} />
                      <Text style={styles.metaText} numberOfLines={1}>
                        {e.location}
                      </Text>
                    </View>
                  </View>
                </Pressable>
              );
            })
          )}
        </ScrollView>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>Duyurular</Text>
        </View>
        {announcements.length === 0 ? (
          <Card>
            <Text style={{ color: colors.textSecondary, fontSize: 14, lineHeight: 20 }}>
              Henüz duyuru yok. Kulüplere katılarak duyuruları takip edebilirsin.
            </Text>
          </Card>
        ) : (
          announcements.slice(0, 5).map((a) => <AnnouncementCard key={a.id} a={a} />)
        )}
      </View>
    </Screen>
  );
}

function AnnouncementCard({ a }: { a: Ann }) {
  const catColor = a.category === 'URGENT' ? colors.coral : a.category === 'EVENT' ? colors.teal : colors.textSecondary;
  const catLabel = a.category === 'URGENT' ? 'ACİL' : a.category === 'EVENT' ? 'ETKİNLİK' : 'GENEL';
  return (
    <Card style={{ marginBottom: 12 }}>
      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            backgroundColor: colors.yeditepeBlue,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ color: 'white', fontWeight: '800', fontSize: 14 }}>
            {a.club?.name?.[0] ?? 'C'}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 14, fontWeight: '700' }}>{a.club?.name ?? 'Kulüp'}</Text>
          <Text style={{ fontSize: 12, color: colors.textSecondary, fontWeight: '600', marginTop: 2 }}>
            {format(new Date(a.publishedAt), 'd MMM · HH:mm', { locale: tr })}
          </Text>
        </View>
        <View
          style={{
            paddingHorizontal: 8,
            paddingVertical: 4,
            borderRadius: 6,
            backgroundColor: `${catColor}22`,
            alignSelf: 'flex-start',
          }}
        >
          <Text style={{ color: catColor, fontSize: 11, fontWeight: '800', letterSpacing: 0.5 }}>{catLabel}</Text>
        </View>
      </View>
      <Text style={{ fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 6, letterSpacing: -0.2 }}>
        {a.title}
      </Text>
      <Text style={{ fontSize: 14, color: colors.textSecondary, lineHeight: 20 }} numberOfLines={3}>
        {a.body}
      </Text>
      {a.photoUrl ? (
        <Image
          source={{ uri: absUrl(a.photoUrl) }}
          style={{ width: '100%', height: 160, borderRadius: 10, marginTop: 10 }}
          resizeMode="cover"
        />
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  greeting: { fontSize: 24, fontWeight: '800', letterSpacing: -0.5, color: colors.text },
  sub: { color: colors.textSecondary, fontSize: 14, marginTop: 3 },
  bellBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.bgMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: { position: 'absolute', top: 10, right: 10, width: 10, height: 10, borderRadius: 999, backgroundColor: colors.coral },
  aiBanner: {
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 20,
    padding: 18,
    backgroundColor: colors.lavender,
  },
  aiIconWrap: { width: 36, height: 36, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  aiTitle: { color: 'white', fontSize: 17, fontWeight: '800' },
  aiSub: { color: 'white', opacity: 0.85, fontSize: 13, marginTop: 4, marginBottom: 14 },
  miniClubs: { flexDirection: 'row', gap: 8 },
  mc: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8 },
  ml: { width: 24, height: 24, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  section: { paddingHorizontal: 20, marginBottom: 20 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 12 },
  sectionTitle: { fontSize: 19, fontWeight: '800', letterSpacing: -0.3 },
  sectionSub: { fontSize: 13, color: colors.textSecondary, fontWeight: '600', marginTop: 3 },
  see: { fontSize: 14, color: colors.yeditepeBlue, fontWeight: '700' },
  story: { alignItems: 'center', gap: 6 },
  storyRing: { width: 62, height: 62, borderRadius: 999, padding: 2.5, backgroundColor: colors.yeditepeBlue },
  storyLogo: { width: '100%', height: '100%', borderRadius: 999, borderWidth: 2, borderColor: colors.bg, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  storyName: { fontSize: 11, fontWeight: '700', color: colors.textSecondary, maxWidth: 66, textAlign: 'center' },
  eventCard: { width: 260, borderRadius: 20, overflow: 'hidden', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  cover: { height: 140, padding: 14, justifyContent: 'flex-end', alignItems: 'flex-start', position: 'relative' },
  dateTile: {
    backgroundColor: 'white',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    alignItems: 'center',
    minWidth: 54,
    ...shadow.sm,
  },
  dateDay: { fontSize: 22, fontWeight: '800', letterSpacing: -0.4, color: colors.text },
  dateMonth: { fontSize: 11, fontWeight: '800', color: colors.textSecondary, letterSpacing: 0.8 },
  typeTag: {
    position: 'absolute',
    top: 14,
    right: 14,
    backgroundColor: 'rgba(255,255,255,0.95)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  cardBody: { padding: 14 },
  cardTitle: { fontSize: 15, fontWeight: '700', letterSpacing: -0.2, marginBottom: 8 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  metaText: { color: colors.textSecondary, fontSize: 13, fontWeight: '600' },
});
