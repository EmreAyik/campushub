import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, Alert } from 'react-native';
import Screen from '../components/Screen';
import Card from '../components/Card';
import Avatar from '../components/Avatar';
import { colors, radius } from '../lib/tokens';
import { Settings, LogOut, ChevronRight, Sparkles } from '../components/Icon';
import api from '../lib/api';
import { useAuth } from '../lib/auth-context';

type Me = {
  id: string;
  email: string;
  fullName: string;
  points?: number;
  role?: string;
  profilePhoto?: string | null;
};
type Membership = {
  id: string;
  club: { id: string; name: string; logoUrl?: string | null; logoPhoto?: string | null };
  role?: string;
  status: 'PENDING' | 'ACTIVE' | 'REJECTED';
};
type Badge = { id: string; badge: { id: string; name: string; emoji?: string; description?: string }; earnedAt: string };

export default function ProfileScreen({ navigation }: { navigation: { navigate: (name: string, params?: unknown) => void } }) {
  const { user, logout } = useAuth();
  const [me, setMe] = useState<Me | null>(null);
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [p, m, b] = await Promise.all([
        api.get('/users/me').then((r) => r.data).catch(() => null),
        api.get('/memberships/my').then((r) => r.data).catch(() => []),
        api.get('/badges/my').then((r) => r.data).catch(() => []),
      ]);
      setMe(p);
      setMemberships((m as Membership[]).filter((x) => x.status === 'ACTIVE'));
      setBadges(b);
    } catch {}
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const points = me?.points ?? 0;
  const level = Math.floor(points / 500) + 1;
  const progressToNext = (points % 500) / 5; // %

  return (
    <Screen background={colors.bg} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} refreshing={refreshing}>
      {/* Top */}
      <View style={styles.top}>
        <Avatar
          uri={me?.profilePhoto}
          name={me?.fullName ?? user?.fullName}
          size={88}
          bg={colors.yeditepeBlue}
          color="white"
          style={{ marginBottom: 14 }}
        />
        <Text style={styles.name}>{me?.fullName ?? user?.fullName ?? '—'}</Text>
        <Text style={styles.email}>{me?.email ?? user?.email ?? ''}</Text>
      </View>

      {/* Level card */}
      <View style={styles.levelCard}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <Sparkles color="white" size={18} />
          <Text style={{ color: 'white', fontSize: 13, fontWeight: '700', letterSpacing: 0.6 }}>LEVEL {level}</Text>
        </View>
        <Text style={{ color: 'white', fontSize: 28, fontWeight: '800', letterSpacing: -0.5 }}>
          {points.toLocaleString('tr-TR')} puan
        </Text>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${progressToNext}%` }]} />
        </View>
        <Text style={{ color: 'white', opacity: 0.85, fontSize: 12, marginTop: 6, fontWeight: '600' }}>
          {500 - (points % 500)} puan daha → Level {level + 1}
        </Text>
      </View>

      {/* 3 stats */}
      <View style={styles.statsRow}>
        <View style={styles.statTile}>
          <Text style={styles.statValue}>{memberships.length}</Text>
          <Text style={styles.statLabel}>Kulüp</Text>
        </View>
        <View style={styles.statTile}>
          <Text style={styles.statValue}>{badges.length}</Text>
          <Text style={styles.statLabel}>Rozet</Text>
        </View>
        <View style={styles.statTile}>
          <Text style={styles.statValue}>{points}</Text>
          <Text style={styles.statLabel}>Puan</Text>
        </View>
      </View>

      {/* Badges */}
      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>Rozetler</Text>
          <Pressable onPress={() => navigation.navigate?.('Badges')}>
            <Text style={styles.see}>Tümü →</Text>
          </Pressable>
        </View>
        {badges.length === 0 ? (
          <Card>
            <Text style={{ color: colors.textSecondary, fontSize: 14, lineHeight: 20 }}>
              Henüz rozet yok. Etkinliklere katılarak rozet kazanmaya başla!
            </Text>
          </Card>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {badges.slice(0, 6).map((b) => (
              <View key={b.id} style={styles.badgeBox}>
                <Text style={{ fontSize: 32 }}>{b.badge.emoji ?? '🏆'}</Text>
                <Text style={styles.badgeName} numberOfLines={1}>
                  {b.badge.name}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* My clubs */}
      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>Kulüplerim</Text>
        </View>
        {memberships.length === 0 ? (
          <Card>
            <Text style={{ color: colors.textSecondary, fontSize: 14 }}>Henüz kulübe katılmadın.</Text>
          </Card>
        ) : (
          memberships.map((m) => (
            <Pressable
              key={m.id}
              onPress={() => navigation.navigate?.('ClubDetail', { id: m.club.id })}
              style={styles.clubRow}
            >
              <Avatar
                uri={m.club.logoUrl ?? m.club.logoPhoto}
                name={m.club.name}
                size={40}
                shape="rounded"
                cornerRadius={11}
                bg={colors.yeditepeBlue}
                color="white"
              />
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700', fontSize: 15 }}>{m.club.name}</Text>
                <Text style={{ fontSize: 12, color: colors.textSecondary, fontWeight: '600', marginTop: 3 }}>
                  {m.role ?? 'Üye'}
                </Text>
              </View>
              <ChevronRight size={16} color={colors.textTertiary} />
            </Pressable>
          ))
        )}
      </View>

      {/* Settings */}
      <View style={styles.section}>
        <Pressable
          style={styles.menuRow}
          onPress={() => navigation.navigate?.('EditProfile')}
        >
          <Settings size={18} color={colors.text} />
          <Text style={styles.menuText}>Profili düzenle</Text>
          <ChevronRight size={16} color={colors.textTertiary} />
        </Pressable>
        <Pressable
          style={styles.menuRow}
          onPress={() =>
            Alert.alert('Çıkış', 'Çıkış yapmak istediğine emin misin?', [
              { text: 'İptal', style: 'cancel' },
              { text: 'Çıkış', style: 'destructive', onPress: logout },
            ])
          }
        >
          <LogOut size={18} color={colors.danger} />
          <Text style={[styles.menuText, { color: colors.danger }]}>Çıkış yap</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { alignItems: 'center', paddingTop: 8, paddingBottom: 20 },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 999,
    backgroundColor: colors.yeditepeBlue,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  avatarText: { color: 'white', fontSize: 34, fontWeight: '800' },
  name: { fontSize: 22, fontWeight: '800', color: colors.text, letterSpacing: -0.5 },
  email: { fontSize: 14, color: colors.textSecondary, fontWeight: '600', marginTop: 4 },
  levelCard: {
    marginHorizontal: 20,
    backgroundColor: colors.yeditepeBlue,
    borderRadius: 20,
    padding: 20,
    marginBottom: 14,
  },
  progressBar: { marginTop: 12, height: 6, backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 999, overflow: 'hidden' },
  progressFill: { height: 6, backgroundColor: colors.sunshine },
  statsRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 20, marginBottom: 20 },
  statTile: { flex: 1, backgroundColor: colors.bgSubtle, borderRadius: 14, padding: 16, alignItems: 'center' },
  statValue: { fontSize: 22, fontWeight: '800', color: colors.text, letterSpacing: -0.3 },
  statLabel: { fontSize: 12, color: colors.textSecondary, fontWeight: '600', marginTop: 4 },
  section: { paddingHorizontal: 20, marginBottom: 20 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 17, fontWeight: '800', letterSpacing: -0.3, color: colors.text },
  see: { fontSize: 14, color: colors.yeditepeBlue, fontWeight: '700' },
  badgeBox: {
    width: '30%',
    backgroundColor: colors.bgSubtle,
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
  },
  badgeName: { fontSize: 12, fontWeight: '700', color: colors.text, marginTop: 6, textAlign: 'center' },
  clubRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 12,
    marginBottom: 8,
  },
  clubLogo: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: colors.yeditepeBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    marginBottom: 8,
  },
  menuText: { flex: 1, fontSize: 14, fontWeight: '700', color: colors.text },
});
