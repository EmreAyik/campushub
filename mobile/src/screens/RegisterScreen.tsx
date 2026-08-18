import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius, shadow } from '../lib/tokens';
import Btn from '../components/Btn';
import { User, Mail, Lock, ArrowLeft } from '../components/Icon';
import { useAuth } from '../lib/auth-context';

type InterestCategory = { title: string; tags: string[] };

const INTEREST_CATEGORIES: InterestCategory[] = [
  {
    title: 'Teknoloji',
    tags: ['Yazılım', 'Web Geliştirme', 'Mobil', 'Yapay Zeka', 'Veri Bilimi', 'Siber Güvenlik', 'Oyun Geliştirme', 'Robotik'],
  },
  {
    title: 'Girişim & İş',
    tags: ['Girişimcilik', 'Pazarlama', 'Finans', 'Yönetim', 'Sosyal Girişim'],
  },
  {
    title: 'Bilim',
    tags: ['Matematik', 'Fizik', 'Biyoloji', 'Kimya', 'Astronomi', 'Mühendislik'],
  },
  {
    title: 'Sanat & Tasarım',
    tags: ['Fotoğraf', 'Grafik Tasarım', 'UI/UX', 'Resim', 'Sinema', 'Mimari'],
  },
  {
    title: 'Müzik & Sahne',
    tags: ['Müzik', 'Tiyatro', 'Dans', 'Şiir'],
  },
  {
    title: 'Spor',
    tags: ['Futbol', 'Basketbol', 'Voleybol', 'Tenis', 'Yüzme', 'Outdoor', 'Fitness', 'E-spor'],
  },
  {
    title: 'Kültür & İletişim',
    tags: ['Edebiyat', 'Yazarlık', 'Münazara', 'Yabancı Diller', 'Tarih', 'Felsefe'],
  },
  {
    title: 'Sosyal Sorumluluk',
    tags: ['Gönüllülük', 'Çevre', 'İnsan Hakları', 'Hayvan Hakları', 'Topluluk'],
  },
];

export default function RegisterScreen({ navigation }: { navigation: { goBack: () => void } }) {
  const [step, setStep] = useState(1);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [detail, setDetail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();

  const totalSteps = 3;
  const progressPct = (step / totalSteps) * 100;

  const toggle = (t: string) =>
    setPicked((p) => (p.includes(t) ? p.filter((x) => x !== t) : [...p, t]));

  const goNextFromBasics = () => {
    if (!fullName || !email || password.length < 6) {
      setError('Tüm alanları doldur; şifre en az 6 karakter.');
      return;
    }
    setError('');
    setStep(2);
  };

  const goNextFromInterests = () => {
    if (picked.length < 3) {
      setError('En az 3 ilgi alanı seç.');
      return;
    }
    setError('');
    setStep(3);
  };

  const submit = async () => {
    setLoading(true);
    setError('');
    try {
      await register(email, password, fullName, {
        interests: picked,
        interestsDetail: detail.trim() || undefined,
      });
    } catch (e) {
      setError((e as { response?: { data?: { message?: string } } }).response?.data?.message || 'Kayıt başarısız');
    } finally {
      setLoading(false);
    }
  };

  const onBack = () => {
    if (step > 1) setStep(step - 1);
    else navigation.goBack?.();
  };

  const pickedCount = picked.length;

  const stepTitle = useMemo(() => {
    if (step === 1) return 'Hesap oluştur';
    if (step === 2) return 'İlgi alanların?';
    return 'Biraz da kendini anlat';
  }, [step]);

  const stepSub = useMemo(() => {
    if (step === 1) return 'Yeditepe kimlik bilgileriyle başlayalım.';
    if (step === 2) return 'AI sana özel kulüp ve etkinlik önerileri için en az 3 etiket seç.';
    return 'Hangi diller, projeler, hobiler veya hedeflerin var? AI rehberini kişiselleştirmek için kullanılacak (opsiyonel).';
  }, [step]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
          <Pressable onPress={onBack} style={styles.back}>
            <ArrowLeft size={20} color={colors.text} />
          </Pressable>
          <Text style={styles.step}>Adım {step} / {totalSteps}</Text>
          <View style={styles.progress}>
            <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
          </View>

          <Text style={styles.title}>{stepTitle}</Text>
          <Text style={styles.sub}>{stepSub}</Text>

          {step === 1 && (
            <>
              <Text style={styles.label}>AD SOYAD</Text>
              <View style={styles.field}>
                <User size={18} color={colors.textTertiary} />
                <TextInput
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="Zeynep Aydın"
                  placeholderTextColor={colors.textTertiary}
                  style={styles.input}
                />
              </View>

              <Text style={styles.label}>ÖĞRENCİ E-POSTASI</Text>
              <View style={styles.field}>
                <Mail size={18} color={colors.textTertiary} />
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="isim@std.yeditepe.edu.tr"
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
                  placeholder="En az 6 karakter"
                  placeholderTextColor={colors.textTertiary}
                  secureTextEntry
                  style={styles.input}
                />
              </View>

              {error ? <Text style={styles.error}>{error}</Text> : null}

              <Btn block size="lg" style={{ marginTop: 24 }} onPress={goNextFromBasics}>
                Devam
              </Btn>
            </>
          )}

          {step === 2 && (
            <>
              <View style={styles.counterRow}>
                <Text style={styles.counterText}>
                  {pickedCount} seçildi {pickedCount < 3 ? `(en az 3)` : '✓'}
                </Text>
              </View>

              {INTEREST_CATEGORIES.map((cat) => (
                <View key={cat.title} style={{ marginBottom: 18 }}>
                  <Text style={styles.catTitle}>{cat.title}</Text>
                  <View style={styles.tags}>
                    {cat.tags.map((t) => {
                      const active = picked.includes(t);
                      return (
                        <Pressable
                          key={t}
                          onPress={() => toggle(t)}
                          style={[
                            styles.tag,
                            active && { backgroundColor: colors.yeditepeBlue, borderColor: colors.yeditepeBlue },
                          ]}
                        >
                          <Text style={{ color: active ? 'white' : colors.text, fontWeight: '700', fontSize: 13 }}>
                            {active ? '✓ ' : ''}{t}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ))}

              {error ? <Text style={styles.error}>{error}</Text> : null}

              <Btn block size="lg" style={{ marginTop: 8, marginBottom: 24 }} onPress={goNextFromInterests}>
                Devam
              </Btn>
            </>
          )}

          {step === 3 && (
            <>
              <Text style={styles.label}>KENDİNDEN BAHSET (OPSİYONEL)</Text>
              <View style={[styles.field, { alignItems: 'flex-start', minHeight: 140 }]}>
                <TextInput
                  value={detail}
                  onChangeText={setDetail}
                  placeholder={'Örn: 2. sınıf bilgisayar mühendisliği öğrencisiyim, React ve Python ile projeler yapıyorum, vakit buldukça basketbol oynuyorum, kısa film çekmeye merak duyuyorum...'}
                  placeholderTextColor={colors.textTertiary}
                  multiline
                  textAlignVertical="top"
                  style={[styles.input, { minHeight: 120, paddingTop: 4 }]}
                  maxLength={2000}
                />
              </View>
              <Text style={styles.helper}>{detail.length} / 2000</Text>

              <View style={styles.summaryBox}>
                <Text style={styles.summaryTitle}>Seçtiğin ilgi alanları</Text>
                <View style={[styles.tags, { marginTop: 8 }]}>
                  {picked.map((t) => (
                    <View key={t} style={[styles.tag, { backgroundColor: colors.bgMuted, borderColor: colors.bgMuted }]}>
                      <Text style={{ color: colors.text, fontWeight: '700', fontSize: 12 }}>{t}</Text>
                    </View>
                  ))}
                </View>
              </View>

              {error ? <Text style={styles.error}>{error}</Text> : null}

              <Btn block size="lg" style={{ marginTop: 24 }} onPress={submit} loading={loading}>
                Hesabı oluştur ve AI rehberi al
              </Btn>
              <Text style={styles.skipHelper}>
                Detay yazmak zorunda değilsin — boş bırakabilirsin.
              </Text>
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
    marginBottom: 16,
  },
  step: { fontSize: 12, fontWeight: '800', color: colors.textTertiary, letterSpacing: 0.7 },
  progress: { height: 4, backgroundColor: colors.bgMuted, borderRadius: 999, marginTop: 8, marginBottom: 28 },
  progressFill: { height: 4, backgroundColor: colors.yeditepeBlue, borderRadius: 999 },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.8, color: colors.text, marginBottom: 6 },
  sub: { color: colors.textSecondary, fontSize: 15, marginBottom: 24 },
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
  catTitle: { fontSize: 13, fontWeight: '800', color: colors.textSecondary, marginBottom: 10, letterSpacing: 0.5 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: colors.bgSubtle,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  counterRow: { flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 12 },
  counterText: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  helper: { fontSize: 11, color: colors.textTertiary, alignSelf: 'flex-end', marginBottom: 16 },
  summaryBox: {
    marginTop: 8,
    backgroundColor: colors.bgSubtle,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.brand,
  },
  summaryTitle: { fontSize: 12, fontWeight: '800', color: colors.textSecondary, letterSpacing: 0.5 },
  skipHelper: { textAlign: 'center', color: colors.textTertiary, fontSize: 12, marginTop: 12 },
  error: { color: colors.danger, marginTop: 10, fontSize: 13, fontWeight: '600' },
});
