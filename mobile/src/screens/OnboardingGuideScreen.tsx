import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius, shadow } from '../lib/tokens';
import Btn from '../components/Btn';
import { Sparkles } from '../components/Icon';
import api from '../lib/api';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

type GuideClub = { id: string; name: string; category: string; reason: string; matchScore: number };
type GuideAction = { step: number; title: string; description: string; clubId?: string };
type GuideEvent = { id: string; title: string; clubName: string; date: string; reason: string };
type Guide = {
  summary: string;
  primaryFocus: string[];
  suggestedClubs: GuideClub[];
  actionPlan: GuideAction[];
  events: GuideEvent[];
  tips: string[];
};

const CLUB_COLORS = ['#A78BFA', '#FF7AB6', '#2DD4BF', '#FFCB3D', '#FF5B5B', '#0B3D91'];

export default function OnboardingGuideScreen({
  onContinue,
}: {
  onContinue: () => void;
}) {
  const [guide, setGuide] = useState<Guide | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [finishing, setFinishing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const existing = await api.get('/ai-recommendations/guide').catch(() => null);
        if (!cancelled && existing?.data) {
          setGuide(existing.data);
          setLoading(false);
          return;
        }
        const { data } = await api.post('/ai-recommendations/guide', {});
        if (!cancelled) setGuide(data);
      } catch (e: any) {
        if (!cancelled) setError(e?.response?.data?.message ?? 'Rehber oluşturulamadı.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const finish = async () => {
    setFinishing(true);
    try {
      await api.patch('/users/me', { onboardingCompleted: true });
    } catch {}
    onContinue();
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: colors.bg }]}>
        <View style={styles.loadingHero}>
          <View style={styles.heroIcon}>
            <Sparkles color="white" size={28} />
          </View>
          <Text style={styles.loadingTitle}>AI rehberin hazırlanıyor...</Text>
          <Text style={styles.loadingSub}>İlgi alanlarına göre kişisel önerilerin üretiliyor.</Text>
          <ActivityIndicator color={colors.lavender} size="large" style={{ marginTop: 24 }} />
        </View>
      </SafeAreaView>
    );
  }

  if (error || !guide) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: colors.bg, paddingHorizontal: 28 }]}>
        <Text style={styles.errorTitle}>Rehber oluşturulamadı</Text>
        <Text style={styles.errorBody}>{error || 'Bilinmeyen bir hata oluştu.'}</Text>
        <Btn block size="lg" style={{ marginTop: 24 }} onPress={finish}>
          Yine de devam et
        </Btn>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <View style={styles.hero}>
          <View style={styles.heroBlob1} />
          <View style={styles.heroBlob2} />
          <View style={styles.heroIcon}>
            <Sparkles color="white" size={28} />
          </View>
          <Text style={styles.heroTitle}>Kampüs rehberin hazır</Text>
          <Text style={styles.heroSummary}>{guide.summary}</Text>
          {guide.primaryFocus.length > 0 && (
            <View style={styles.focusRow}>
              {guide.primaryFocus.map((f) => (
                <View key={f} style={styles.focusPill}>
                  <Text style={styles.focusPillText}>{f}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Suggested Clubs */}
        {guide.suggestedClubs.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Sana uygun kulüpler</Text>
            <Text style={styles.sectionSub}>İlgi alanlarına en yakın eşleşmeler</Text>
            {guide.suggestedClubs.map((c, i) => (
              <View key={c.id} style={styles.recCard}>
                <View style={[styles.recLogo, { backgroundColor: CLUB_COLORS[i % CLUB_COLORS.length] }]}>
                  <Text style={{ color: 'white', fontSize: 22, fontWeight: '800' }}>{c.name[0]}</Text>
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.recName} numberOfLines={1}>{c.name}</Text>
                  <Text style={styles.recCat}>{c.category}</Text>
                  <View style={styles.reasonBox}>
                    <Text style={styles.reasonLabel}>✨ NEDEN</Text>
                    <Text style={styles.reasonText}>{c.reason}</Text>
                  </View>
                </View>
                <View style={styles.scoreBadge}>
                  <Text style={styles.scoreText}>{Math.round(c.matchScore * 100)}%</Text>
                  <Text style={styles.scoreLabel}>UYUM</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Action Plan */}
        {guide.actionPlan.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>İlk adımların</Text>
            <Text style={styles.sectionSub}>Kampüste hızlıca aktif olmak için sıralı plan</Text>
            {guide.actionPlan.map((a) => (
              <View key={a.step} style={styles.actionCard}>
                <View style={styles.stepCircle}>
                  <Text style={styles.stepNumber}>{a.step}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.actionTitle}>{a.title}</Text>
                  <Text style={styles.actionDesc}>{a.description}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Events */}
        {guide.events.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Yaklaşan etkinlikler</Text>
            <Text style={styles.sectionSub}>Sana göre olabilecek etkinlikler</Text>
            {guide.events.map((e) => (
              <View key={e.id} style={styles.eventCard}>
                <View style={styles.eventDateBox}>
                  <Text style={styles.eventDay}>
                    {format(new Date(e.date), 'd', { locale: tr })}
                  </Text>
                  <Text style={styles.eventMonth}>
                    {format(new Date(e.date), 'MMM', { locale: tr }).toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.eventTitle} numberOfLines={1}>{e.title}</Text>
                  <Text style={styles.eventClub}>{e.clubName}</Text>
                  <Text style={styles.eventReason} numberOfLines={2}>{e.reason}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Tips */}
        {guide.tips.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>İpuçları</Text>
            <View style={styles.tipsBox}>
              {guide.tips.map((t, i) => (
                <View key={i} style={styles.tipRow}>
                  <Text style={styles.tipBullet}>•</Text>
                  <Text style={styles.tipText}>{t}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <View style={{ paddingHorizontal: 20, marginTop: 8 }}>
          <Btn block size="lg" onPress={finish} loading={finishing}>
            Keşfetmeye başla
          </Btn>
          <Text style={styles.bottomHelper}>
            Bu rehbere profil ekranından her zaman tekrar erişebilirsin.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingHero: { alignItems: 'center', paddingHorizontal: 28 },
  loadingTitle: { fontSize: 22, fontWeight: '800', color: colors.text, marginTop: 14, textAlign: 'center', letterSpacing: -0.4 },
  loadingSub: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', marginTop: 8, lineHeight: 20 },
  errorTitle: { fontSize: 20, fontWeight: '800', color: colors.text, marginBottom: 8 },
  errorBody: { fontSize: 14, color: colors.textSecondary, textAlign: 'center' },

  hero: {
    margin: 20,
    borderRadius: 20,
    padding: 24,
    backgroundColor: colors.lavender,
    overflow: 'hidden',
    position: 'relative',
  },
  heroBlob1: {
    position: 'absolute', top: -40, right: -20, width: 160, height: 160, borderRadius: 999,
    backgroundColor: colors.pink, opacity: 0.4,
  },
  heroBlob2: {
    position: 'absolute', bottom: -30, left: -20, width: 120, height: 120, borderRadius: 999,
    backgroundColor: colors.sunshine, opacity: 0.3,
  },
  heroIcon: {
    width: 52, height: 52, borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center', justifyContent: 'center', marginBottom: 14,
  },
  heroTitle: { color: 'white', fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  heroSummary: { color: 'white', opacity: 0.92, fontSize: 14, marginTop: 8, lineHeight: 20 },
  focusRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 14 },
  focusPill: { backgroundColor: 'rgba(255,255,255,0.25)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  focusPillText: { color: 'white', fontSize: 12, fontWeight: '700' },

  section: { paddingHorizontal: 20, marginBottom: 18 },
  sectionTitle: { fontSize: 19, fontWeight: '800', color: colors.text, letterSpacing: -0.3 },
  sectionSub: { fontSize: 13, color: colors.textSecondary, marginTop: 2, marginBottom: 12 },

  recCard: {
    flexDirection: 'row', gap: 12,
    backgroundColor: colors.surface,
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg,
    padding: 14, marginBottom: 10,
  },
  recLogo: { width: 52, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  recName: { fontSize: 15, fontWeight: '800', color: colors.text, letterSpacing: -0.2 },
  recCat: { fontSize: 12, color: colors.textTertiary, fontWeight: '600', marginTop: 2 },
  reasonBox: {
    marginTop: 8, backgroundColor: `${colors.lavender}14`,
    padding: 10, borderRadius: 10, borderLeftWidth: 3, borderLeftColor: colors.lavender,
  },
  reasonLabel: { color: colors.lavender, fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  reasonText: { color: colors.text, fontSize: 12, lineHeight: 17, marginTop: 4 },
  scoreBadge: {
    alignItems: 'center', justifyContent: 'center', padding: 8,
    backgroundColor: `${colors.lavender}18`, borderRadius: 12, minWidth: 60, alignSelf: 'center',
  },
  scoreText: { color: colors.lavender, fontSize: 15, fontWeight: '800' },
  scoreLabel: { color: colors.lavender, fontSize: 9, fontWeight: '700', letterSpacing: 0.5 },

  actionCard: {
    flexDirection: 'row', gap: 12,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.lg, padding: 14, marginBottom: 10, alignItems: 'flex-start',
  },
  stepCircle: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: colors.yeditepeBlue, alignItems: 'center', justifyContent: 'center',
    ...shadow.brand,
  },
  stepNumber: { color: 'white', fontSize: 14, fontWeight: '800' },
  actionTitle: { fontSize: 15, fontWeight: '800', color: colors.text, letterSpacing: -0.2 },
  actionDesc: { fontSize: 13, color: colors.textSecondary, marginTop: 4, lineHeight: 18 },

  eventCard: {
    flexDirection: 'row', gap: 12,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.lg, padding: 14, marginBottom: 10,
  },
  eventDateBox: {
    width: 56, height: 56, borderRadius: 12,
    backgroundColor: colors.yeditepeBlue50, alignItems: 'center', justifyContent: 'center',
  },
  eventDay: { color: colors.yeditepeBlue, fontSize: 18, fontWeight: '800' },
  eventMonth: { color: colors.yeditepeBlue, fontSize: 10, fontWeight: '700' },
  eventTitle: { fontSize: 15, fontWeight: '800', color: colors.text },
  eventClub: { fontSize: 12, color: colors.textTertiary, marginTop: 2 },
  eventReason: { fontSize: 12, color: colors.textSecondary, marginTop: 4, lineHeight: 17 },

  tipsBox: {
    backgroundColor: colors.bgSubtle, borderRadius: radius.lg, padding: 14,
    borderWidth: 1, borderColor: colors.border,
  },
  tipRow: { flexDirection: 'row', gap: 10, marginBottom: 8 },
  tipBullet: { color: colors.yeditepeBlue, fontSize: 16, fontWeight: '800', lineHeight: 18 },
  tipText: { flex: 1, color: colors.text, fontSize: 13, lineHeight: 19 },

  bottomHelper: { textAlign: 'center', color: colors.textTertiary, fontSize: 12, marginTop: 12 },
});
