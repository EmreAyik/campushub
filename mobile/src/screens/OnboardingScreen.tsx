import React, { useState } from 'react';
import { View, Text, StyleSheet, Dimensions, FlatList, Pressable } from 'react-native';
import { colors, radius, spacing } from '../lib/tokens';
import Btn from '../components/Btn';

type Slide = {
  key: string;
  badge: string;
  title: string;
  desc: string;
  accent: string;
  visual: React.ReactNode;
};

const { width } = Dimensions.get('window');

export default function OnboardingScreen({ onFinish }: { onFinish?: () => void }) {
  const [index, setIndex] = useState(0);
  const listRef = React.useRef<FlatList>(null);

  const slides: Slide[] = [
    {
      key: '1',
      badge: 'KEŞFET',
      title: '80+ kulüp bir arada',
      desc: 'Yeditepe kampüsündeki tüm kulüpleri tek uygulamada keşfet.',
      accent: colors.yeditepeBlue,
      visual: <GridVisual />,
    },
    {
      key: '2',
      badge: 'ETKİNLİK',
      title: 'Hiçbir etkinliği kaçırma',
      desc: 'Takvim, hatırlatma ve tek tıkla kayıt. Bugün ne var, biliyorsun.',
      accent: colors.teal,
      visual: <CalendarVisual />,
    },
    {
      key: '3',
      badge: 'AI ÖNERİ',
      title: 'Sana özel kulüp önerileri',
      desc: 'İlgi alanlarına göre seninle en uyumlu kulüpleri öneriyoruz.',
      accent: colors.lavender,
      visual: <AIVisual />,
    },
  ];

  const scrollTo = (i: number) => {
    listRef.current?.scrollToOffset({ offset: i * width, animated: true });
    setIndex(i);
  };

  return (
    <View style={styles.root}>
      <Pressable onPress={onFinish} style={styles.skip}>
        <Text style={styles.skipText}>Atla</Text>
      </Pressable>

      <FlatList
        ref={listRef}
        data={slides}
        keyExtractor={(s) => s.key}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        renderItem={({ item }) => (
          <View style={{ width, paddingHorizontal: spacing.s6 }}>
            <View style={styles.visual}>{item.visual}</View>
            <View style={[styles.pill, { backgroundColor: `${item.accent}22` }]}>
              <Text style={[styles.pillText, { color: item.accent }]}>{item.badge}</Text>
            </View>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.desc}>{item.desc}</Text>
          </View>
        )}
      />

      <View style={styles.bottom}>
        <View style={styles.dots}>
          {slides.map((_, i) => (
            <View key={i} style={[styles.dot, index === i && styles.dotActive]} />
          ))}
        </View>
        <Btn
          block
          size="lg"
          onPress={() => (index === slides.length - 1 ? onFinish?.() : scrollTo(index + 1))}
        >
          {index === slides.length - 1 ? 'Haydi başlayalım' : 'Devam'}
        </Btn>
      </View>
    </View>
  );
}

function GridVisual() {
  const cells = [
    { bg: '#0B3D91', letter: 'I' },
    { bg: '#FF7AB6', letter: 'P' },
    { bg: '#FFCB3D', letter: 'M' },
    { bg: '#2DD4BF', letter: 'B' },
    { bg: '#A78BFA', letter: 'R' },
    { bg: '#FF5B5B', letter: 'T' },
    { bg: '#C6F24E', letter: 'D' },
    { bg: '#1E5FD6', letter: 'A' },
    { bg: '#F04438', letter: 'F' },
  ];
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center' }}>
      {cells.map((c, i) => (
        <View
          key={i}
          style={{
            width: 72,
            height: 72,
            borderRadius: 18,
            backgroundColor: c.bg,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ color: 'white', fontSize: 28, fontWeight: '800' }}>{c.letter}</Text>
        </View>
      ))}
    </View>
  );
}

function CalendarVisual() {
  return (
    <View style={{ backgroundColor: 'white', borderRadius: 24, padding: 20, borderWidth: 1, borderColor: colors.border, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 16, elevation: 4 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
        <Text style={{ fontWeight: '800', fontSize: 18 }}>Nisan 2026</Text>
        <Text style={{ color: colors.textTertiary, fontWeight: '600' }}>→</Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {Array.from({ length: 28 }).map((_, i) => {
          const special = [8, 14, 22, 27].includes(i);
          return (
            <View
              key={i}
              style={{
                width: 32,
                height: 32,
                margin: 2,
                borderRadius: 10,
                backgroundColor: special ? colors.yeditepeBlue : colors.bgMuted,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ color: special ? 'white' : colors.textSecondary, fontWeight: '700', fontSize: 12 }}>
                {i + 1}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function AIVisual() {
  return (
    <View style={{ alignItems: 'center' }}>
      <View
        style={{
          width: 140,
          height: 140,
          borderRadius: 999,
          backgroundColor: colors.lavender,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 16,
        }}
      >
        <Text style={{ fontSize: 64 }}>✨</Text>
      </View>
      {['Robotik', 'AI Topluluğu', 'Girişim'].map((t, i) => (
        <View
          key={t}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            paddingHorizontal: 14,
            paddingVertical: 10,
            borderRadius: 12,
            backgroundColor: i === 0 ? `${colors.lavender}22` : colors.bgMuted,
            marginBottom: 6,
            minWidth: 220,
            justifyContent: 'space-between',
          }}
        >
          <Text style={{ fontWeight: '700' }}>{t}</Text>
          <Text style={{ color: colors.lavender, fontWeight: '800' }}>{82 - i * 4}% uyum</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, paddingTop: 60 },
  skip: { alignSelf: 'flex-end', padding: spacing.s5 },
  skipText: { color: colors.textSecondary, fontWeight: '700' },
  visual: { aspectRatio: 1, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.s8 },
  pill: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.full, marginBottom: 14 },
  pillText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.8, color: colors.text, marginBottom: 8 },
  desc: { fontSize: 15, color: colors.textSecondary, lineHeight: 22 },
  bottom: { paddingHorizontal: spacing.s6, paddingBottom: 40 },
  dots: { flexDirection: 'row', gap: 6, justifyContent: 'center', marginBottom: 20 },
  dot: { width: 6, height: 6, borderRadius: 999, backgroundColor: colors.bgMuted },
  dotActive: { width: 22, backgroundColor: colors.yeditepeBlue },
});
