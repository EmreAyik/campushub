import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import Screen from '../components/Screen';
import Card from '../components/Card';
import { colors, radius } from '../lib/tokens';
import { Sparkles, ArrowLeft } from '../components/Icon';
import api from '../lib/api';

type Rec = {
  club: { id: string; name: string; category?: string; description?: string };
  score: number;
  reason?: string;
};

const CLUB_COLORS = ['#A78BFA', '#FF7AB6', '#2DD4BF', '#FFCB3D', '#FF5B5B', '#0B3D91'];

export default function AIRecommendationsScreen({ navigation }: { navigation: { goBack: () => void; navigate: (name: string, params?: unknown) => void } }) {
  const [recs, setRecs] = useState<Rec[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    api
      .get('/ai-recommendations')
      .then((r) => {
        setRecs(r.data.recommendations ?? r.data ?? []);
        setMessage(r.data.message ?? '');
      })
      .catch(() => setRecs([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <Screen background={colors.bg}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack?.()} style={styles.backBtn}>
          <ArrowLeft size={20} color={colors.text} />
        </Pressable>
      </View>

      {/* Hero */}
      <View style={styles.hero}>
        <View style={styles.heroBlob1} />
        <View style={styles.heroBlob2} />
        <View style={styles.heroIcon}>
          <Sparkles color="white" size={28} />
        </View>
        <Text style={styles.heroTitle}>Sana özel öneriler</Text>
        <Text style={styles.heroSub}>
          {message || 'İlgi alanlarına ve katıldığın kulüplere göre hazırlandı'}
        </Text>
      </View>

      <View style={{ paddingHorizontal: 20, paddingTop: 16 }}>
        {loading ? (
          <ActivityIndicator color={colors.yeditepeBlue} style={{ marginTop: 40 }} />
        ) : recs.length === 0 ? (
          <Card>
            <Text style={{ color: colors.textTertiary, fontSize: 13 }}>
              Henüz öneri yok. Birkaç kulübe katılıp puan topladığında AI senin için öneriler hazırlayacak.
            </Text>
          </Card>
        ) : (
          recs.map((r, i) => (
            <Pressable
              key={r.club.id}
              onPress={() => navigation.navigate?.('ClubDetail', { id: r.club.id })}
              style={styles.recCard}
            >
              <View style={[styles.recLogo, { backgroundColor: CLUB_COLORS[i % CLUB_COLORS.length] }]}>
                <Text style={{ color: 'white', fontSize: 22, fontWeight: '800' }}>{r.club.name[0]}</Text>
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.recName}>{r.club.name}</Text>
                {r.club.category && (
                  <Text style={styles.recCat}>{r.club.category}</Text>
                )}
                {r.reason && (
                  <View style={styles.reasonBox}>
                    <Text style={{ color: colors.lavender, fontSize: 11, fontWeight: '800', letterSpacing: 0.5 }}>✨ NEDEN</Text>
                    <Text style={{ color: colors.text, fontSize: 13, lineHeight: 19, marginTop: 4 }}>
                      {r.reason}
                    </Text>
                  </View>
                )}
              </View>
              <View style={styles.scoreBadge}>
                <Text style={{ color: colors.lavender, fontSize: 16, fontWeight: '800' }}>
                  {Math.round((r.score ?? 0) * 100)}%
                </Text>
                <Text style={{ color: colors.lavender, fontSize: 11, fontWeight: '800', letterSpacing: 0.5, marginTop: 2 }}>UYUM</Text>
              </View>
            </Pressable>
          ))
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 10 },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 999,
    backgroundColor: colors.bgMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: {
    marginHorizontal: 20,
    borderRadius: 20,
    padding: 24,
    backgroundColor: colors.lavender,
    overflow: 'hidden',
    position: 'relative',
  },
  heroBlob1: {
    position: 'absolute',
    top: -40,
    right: -20,
    width: 160,
    height: 160,
    borderRadius: 999,
    backgroundColor: colors.pink,
    opacity: 0.4,
  },
  heroBlob2: {
    position: 'absolute',
    bottom: -30,
    left: -20,
    width: 120,
    height: 120,
    borderRadius: 999,
    backgroundColor: colors.sunshine,
    opacity: 0.3,
  },
  heroIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  heroTitle: { color: 'white', fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  heroSub: { color: 'white', opacity: 0.88, fontSize: 14, marginTop: 4, lineHeight: 19 },
  recCard: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: 16,
    marginBottom: 12,
  },
  recLogo: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recName: { fontSize: 16, fontWeight: '800', letterSpacing: -0.3 },
  recCat: { fontSize: 13, color: colors.textSecondary, fontWeight: '600', marginTop: 3 },
  reasonBox: {
    marginTop: 10,
    backgroundColor: `${colors.lavender}14`,
    padding: 10,
    borderRadius: 10,
    borderLeftWidth: 3,
    borderLeftColor: colors.lavender,
  },
  scoreBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
    backgroundColor: `${colors.lavender}18`,
    borderRadius: 12,
    minWidth: 64,
    alignSelf: 'center',
  },
});
