import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Animated, StatusBar } from 'react-native';
import { colors } from '../lib/tokens';

export default function SplashScreen({ onReady }: { onReady?: () => void }) {
  const scale = React.useRef(new Animated.Value(0.6)).current;
  const opacity = React.useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, bounciness: 12 }),
      Animated.timing(opacity, { toValue: 1, duration: 500, useNativeDriver: true }),
    ]).start();
    const id = setTimeout(() => onReady?.(), 1800);
    return () => clearTimeout(id);
  }, []);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />
      <View style={styles.glow1} />
      <View style={styles.glow2} />
      <Animated.View style={[styles.logo, { transform: [{ scale }], opacity }]}>
        <Text style={styles.logoText}>cH</Text>
      </Animated.View>
      <Text style={styles.brand}>
        Campus<Text style={{ color: colors.sunshine }}>Hub</Text>
      </Text>
      <Text style={styles.tag}>Tüm kulüpler, tek uygulamada.</Text>
      <View style={styles.dots}>
        <View style={styles.dot} />
        <View style={styles.dot} />
        <View style={styles.dot} />
      </View>
      <Text style={styles.yu}>YEDİTEPE ÜNİVERSİTESİ</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.yeditepeBlue, overflow: 'hidden' },
  glow1: {
    position: 'absolute',
    top: -120,
    right: -80,
    width: 320,
    height: 320,
    borderRadius: 999,
    backgroundColor: colors.sunshine,
    opacity: 0.18,
  },
  glow2: {
    position: 'absolute',
    bottom: -100,
    left: -100,
    width: 300,
    height: 300,
    borderRadius: 999,
    backgroundColor: colors.lavender,
    opacity: 0.22,
  },
  logo: {
    width: 120,
    height: 120,
    borderRadius: 32,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 28,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  logoText: { color: 'white', fontSize: 44, fontWeight: '800', letterSpacing: -2 },
  brand: { color: 'white', fontSize: 44, fontWeight: '800', letterSpacing: -1.5 },
  tag: { color: 'white', opacity: 0.85, fontSize: 15, marginTop: 14, fontWeight: '500' },
  dots: { flexDirection: 'row', gap: 6, position: 'absolute', bottom: 100 },
  dot: { width: 6, height: 6, borderRadius: 999, backgroundColor: 'white', opacity: 0.5 },
  yu: { color: 'white', opacity: 0.55, fontSize: 11, fontWeight: '700', letterSpacing: 1.2, position: 'absolute', bottom: 50 },
});
