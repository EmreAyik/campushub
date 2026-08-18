import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius, shadow } from '../lib/tokens';
import Btn from '../components/Btn';
import { Mail, Lock, Eye, ArrowLeft } from '../components/Icon';
import { useAuth } from '../lib/auth-context';
import { API_BASE_URL } from '../lib/api';

type Mode = 'student' | 'club';

export default function LoginScreen({ navigation }: { navigation: { goBack: () => void; navigate: (name: string) => void } }) {
  const [mode, setMode] = useState<Mode>('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, clubLogin } = useAuth();

  const switchMode = (m: Mode) => {
    setMode(m);
    setEmail('');
    setPassword('');
    setError('');
  };

  const submit = async () => {
    if (!email || !password) {
      setError('E-posta ve şifre zorunlu.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      if (mode === 'club') {
        await clubLogin(email, password);
      } else {
        await login(email, password);
      }
    } catch (e) {
      const err = e as {
        response?: { status?: number; data?: { message?: string } };
        code?: string;
        message?: string;
      };
      const apiMsg = err.response?.data?.message;
      const status = err.response?.status;
      let msg: string;
      if (apiMsg) {
        msg = apiMsg;
      } else if (err.code === 'ECONNABORTED') {
        msg = `Sunucuya ulaşılamıyor (zaman aşımı).\nAPI: ${API_BASE_URL}`;
      } else if (!status) {
        msg = `Sunucuya bağlanılamadı. Aynı Wi-Fi'da olduğundan ve API IP'sinin doğru olduğundan emin ol.\nAPI: ${API_BASE_URL}`;
      } else if (status >= 500) {
        msg = `Sunucu hatası (${status}). Backend logunu kontrol et.`;
      } else {
        msg = `Giriş başarısız (${status})`;
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">

          <Pressable onPress={() => navigation.goBack?.()} style={styles.back}>
            <ArrowLeft size={20} color={colors.text} />
          </Pressable>

          <View style={styles.logo}>
            <Text style={styles.logoText}>cH</Text>
          </View>

          <Text style={styles.title}>Tekrar hoş geldin 👋</Text>
          <Text style={styles.sub}>Yeditepe kampüsündeki her şey seni bekliyor.</Text>

          {/* Öğrenci / Kulüp Admin sekmesi */}
          <View style={styles.tabRow}>
            {(['student', 'club'] as Mode[]).map((m) => (
              <Pressable
                key={m}
                style={[styles.tab, mode === m && styles.tabActive]}
                onPress={() => switchMode(m)}
              >
                <Text style={[styles.tabText, mode === m && styles.tabTextActive]}>
                  {m === 'student' ? 'Öğrenci' : 'Kulüp Admin'}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>{mode === 'club' ? 'KULÜP ADMIN E-POSTA' : 'E-POSTA'}</Text>
          <View style={styles.field}>
            <Mail size={18} color={colors.textTertiary} />
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder={mode === 'club' ? 'kulup@club.yeditepe.edu.tr' : 'isim@std.yeditepe.edu.tr'}
              placeholderTextColor={colors.textTertiary}
              keyboardType="email-address"
              autoCapitalize="none"
              style={styles.input}
            />
          </View>

          <Text style={styles.label}>ŞİFRE</Text>
          <View style={styles.field}>
            <Lock size={18} color={colors.textTertiary} />
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              placeholderTextColor={colors.textTertiary}
              secureTextEntry={!showPw}
              style={styles.input}
            />
            <Pressable onPress={() => setShowPw((v) => !v)}>
              <Eye size={18} color={colors.textTertiary} />
            </Pressable>
          </View>

          {mode === 'student' && (
            <View style={{ alignItems: 'flex-end', marginBottom: 6 }}>
              <Text style={{ color: colors.yeditepeBlue, fontWeight: '700', fontSize: 13 }}>
                Şifremi unuttum
              </Text>
            </View>
          )}

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Btn block size="lg" onPress={submit} loading={loading} style={{ marginTop: 16 }}>
            {mode === 'club' ? 'Kulüp Paneline Giriş' : 'Giriş yap'}
          </Btn>

          {mode === 'student' && (
            <>
              <View style={styles.divider}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>veya</Text>
                <View style={styles.dividerLine} />
              </View>

              <View style={styles.socialRow}>
                <Pressable style={styles.socialBtn}>
                  <Text style={{ color: '#EA4335', fontSize: 16, fontWeight: '800' }}>G</Text>
                  <Text style={styles.socialBtnText}>Google</Text>
                </Pressable>
                <Pressable style={styles.socialBtn}>
                  <Text style={{ fontSize: 16 }}>🎓</Text>
                  <Text style={styles.socialBtnText}>Yeditepe</Text>
                </Pressable>
              </View>

              <Pressable onPress={() => navigation.navigate?.('Register')} style={{ marginTop: 24, alignItems: 'center' }}>
                <Text style={{ color: colors.textSecondary, fontSize: 14 }}>
                  Hesabın yok mu?{' '}
                  <Text style={{ color: colors.yeditepeBlue, fontWeight: '700' }}>Hesap oluştur</Text>
                </Text>
              </Pressable>
            </>
          )}

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 28, paddingVertical: 12 },
  back: {
    width: 40,
    height: 40,
    borderRadius: 999,
    backgroundColor: colors.bgMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  logo: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: colors.yeditepeBlue,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    ...shadow.brand,
  },
  logoText: { color: 'white', fontSize: 24, fontWeight: '800', letterSpacing: -1 },
  title: { fontSize: 32, fontWeight: '800', letterSpacing: -0.8, color: colors.text, marginBottom: 8 },
  sub: { color: colors.textSecondary, fontSize: 15, marginBottom: 24 },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: colors.bgMuted,
    borderRadius: radius.sm,
    padding: 4,
    marginBottom: 20,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radius.xs,
    alignItems: 'center',
  },
  tabActive: { backgroundColor: colors.yeditepeBlue },
  tabText: { fontSize: 13, fontWeight: '700', color: colors.textSecondary },
  tabTextActive: { color: 'white' },
  label: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, marginBottom: 8, letterSpacing: 0.7, marginTop: 4 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.bgSubtle,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 14,
  },
  input: { flex: 1, fontSize: 15, color: colors.text, padding: 0 },
  error: { color: colors.danger, marginTop: 4, fontSize: 13, fontWeight: '600' },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 24 },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { color: colors.textTertiary, fontSize: 12, fontWeight: '600' },
  socialRow: { flexDirection: 'row', gap: 12 },
  socialBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 13,
    borderRadius: 14,
    backgroundColor: colors.bgSubtle,
    borderWidth: 1,
    borderColor: colors.border,
  },
  socialBtnText: { fontWeight: '700', fontSize: 13, color: colors.text },
});
