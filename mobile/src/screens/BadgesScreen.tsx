import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import Screen from '../components/Screen';
import Card from '../components/Card';
import { colors, radius } from '../lib/tokens';
import { ArrowLeft } from '../components/Icon';
import api from '../lib/api';

type Badge = {
  id: string;
  name: string;
  description?: string;
  emoji?: string;
};
type UserBadge = {
  id: string;
  badge: Badge;
  earnedAt: string;
};

export default function BadgesScreen({ navigation }: { navigation: { goBack: () => void } }) {
  const [all, setAll] = useState<Badge[]>([]);
  const [mine, setMine] = useState<UserBadge[]>([]);

  useEffect(() => {
    Promise.all([
      api.get('/badges').then((r) => r.data).catch(() => []),
      api.get('/badges/my').then((r) => r.data).catch(() => []),
    ]).then(([a, m]) => {
      setAll(a);
      setMine(m);
    });
  }, []);

  const earnedIds = new Set(mine.map((m) => m.badge.id));
  const pct = all.length ? Math.round((mine.length / all.length) * 100) : 0;

  return (
    <Screen background={colors.bg}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack?.()} style={styles.backBtn}>
          <ArrowLeft size={20} color={colors.text} />
        </Pressable>
        <Text style={styles.title}>Rozetler</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Progress hero */}
      <View style={styles.hero}>
        <Text style={{ fontSize: 56, marginBottom: 8 }}>🏆</Text>
        <Text style={styles.percent}>%{pct}</Text>
        <Text style={styles.heroSub}>
          {mine.length} / {all.length} rozet kazanıldı
        </Text>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${pct}%` }]} />
        </View>
      </View>

      {/* Earned */}
      {mine.length > 0 && (
        <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
          <Text style={styles.sectionTitle}>KAZANILAN ROZETLER</Text>
          <View style={styles.grid}>
            {mine.map((m) => (
              <View key={m.id} style={[styles.badgeTile, { borderColor: colors.success }]}>
                <Text style={{ fontSize: 40 }}>{m.badge.emoji ?? '🏆'}</Text>
                <Text style={styles.badgeName} numberOfLines={2}>
                  {m.badge.name}
                </Text>
                <View style={styles.checkBadge}>
                  <Text style={{ color: 'white', fontSize: 11 }}>✓</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Locked */}
      {all.filter((b) => !earnedIds.has(b.id)).length > 0 && (
        <View style={{ paddingHorizontal: 20 }}>
          <Text style={styles.sectionTitle}>KİLİTLİ</Text>
          <View style={styles.grid}>
            {all
              .filter((b) => !earnedIds.has(b.id))
              .map((b) => (
                <View key={b.id} style={[styles.badgeTile, { opacity: 0.55 }]}>
                  <Text style={{ fontSize: 40 }}>{b.emoji ?? '🔒'}</Text>
                  <Text style={styles.badgeName} numberOfLines={2}>
                    {b.name}
                  </Text>
                </View>
              ))}
          </View>
        </View>
      )}

      {all.length === 0 && (
        <Card style={{ marginHorizontal: 20 }}>
          <Text style={{ color: colors.textTertiary, fontSize: 13, textAlign: 'center' }}>
            Henüz rozet tanımı yok.
          </Text>
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 12 },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 999,
    backgroundColor: colors.bgMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '800' },
  hero: {
    marginHorizontal: 20,
    marginBottom: 24,
    padding: 28,
    borderRadius: 20,
    backgroundColor: colors.yeditepeBlue,
    alignItems: 'center',
  },
  percent: { color: 'white', fontSize: 40, fontWeight: '800', letterSpacing: -1 },
  heroSub: { color: 'white', opacity: 0.88, fontSize: 13, marginTop: 4 },
  progressBar: { width: '100%', marginTop: 16, height: 6, backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 999, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: colors.sunshine },
  sectionTitle: { fontSize: 12, fontWeight: '800', color: colors.textTertiary, letterSpacing: 0.7, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  badgeTile: {
    width: '31%',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 14,
    alignItems: 'center',
    position: 'relative',
  },
  badgeName: { fontSize: 11, fontWeight: '700', color: colors.text, marginTop: 8, textAlign: 'center' },
  checkBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 22,
    height: 22,
    borderRadius: 999,
    backgroundColor: colors.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
