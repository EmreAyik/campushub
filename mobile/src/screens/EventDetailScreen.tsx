import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Alert } from 'react-native';
import Screen from '../components/Screen';
import Card from '../components/Card';
import Btn from '../components/Btn';
import { colors, radius } from '../lib/tokens';
import { ArrowLeft, MapPin, Clock, Calendar, Users } from '../components/Icon';
import api from '../lib/api';
import { useAuth } from '../lib/auth-context';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

type Evt = {
  id: string;
  title: string;
  description?: string;
  location: string;
  date: string;
  maxParticipants: number;
  registrationCount?: number;
  registrations?: { userId: string; status: string }[];
  club?: { id: string; name: string };
  isRegistered?: boolean;
};

export default function EventDetailScreen({
  route,
  navigation,
}: {
  route: { params: { id: string } };
  navigation: { goBack: () => void };
}) {
  const { id } = route.params;
  const { user } = useAuth();
  const [event, setEvent] = useState<Evt | null>(null);
  const [registered, setRegistered] = useState(false);
  const [loading, setLoading] = useState(false);

  const fetchEvent = async () => {
    const { data } = await api.get(`/events/${id}`);
    setEvent(data);
    setRegistered(!!data.isRegistered);
    return data;
  };

  useEffect(() => {
    fetchEvent().catch(() => {});
  }, [id]);

  const toggle = async () => {
    if (!user) return Alert.alert('Giriş yap', 'Kayıt olmak için giriş yapmalısın.');
    setLoading(true);
    try {
      if (registered) {
        await api.delete(`/events/${id}/register`);
        setRegistered(false);
      } else {
        await api.post(`/events/${id}/register`);
        setRegistered(true);
      }
      await fetchEvent();
    } catch (e) {
      Alert.alert('Hata', (e as { response?: { data?: { message?: string } } }).response?.data?.message || 'İşlem başarısız');
    } finally {
      setLoading(false);
    }
  };

  if (!event) {
    return (
      <Screen>
        <Text style={{ padding: 20, color: colors.textTertiary }}>Yükleniyor…</Text>
      </Screen>
    );
  }

  const d = new Date(event.date);
  const reg = event.registrationCount ?? (event.registrations?.filter(r => r.status !== 'CANCELLED').length ?? 0);
  const maxP = event.maxParticipants ?? 0;
  const pct = maxP > 0 ? Math.min(100, Math.round((reg / maxP) * 100)) : 0;

  return (
    <Screen scroll background={colors.bg} edges={['top']}>
      {/* Hero */}
      <View style={[styles.hero, { backgroundColor: colors.yeditepeBlue }]}>
        <Pressable onPress={() => navigation.goBack?.()} style={styles.backBtn}>
          <ArrowLeft size={20} color="white" />
        </Pressable>
        <View style={{ flex: 1 }} />
        <View>
          {event.club && (
            <View style={styles.clubChip}>
              <Text style={{ color: 'white', fontSize: 11, fontWeight: '700' }}>{event.club.name}</Text>
            </View>
          )}
          <Text style={styles.heroTitle}>{event.title}</Text>
        </View>
      </View>

      <View style={{ paddingHorizontal: 20, paddingTop: 20 }}>
        <View style={styles.infoGrid}>
          <InfoTile icon={<Calendar size={18} color={colors.yeditepeBlue} />} label="Tarih" value={format(d, "d MMMM", { locale: tr })} />
          <InfoTile icon={<Clock size={18} color={colors.lavender} />} label="Saat" value={format(d, 'HH:mm')} />
          <InfoTile icon={<MapPin size={18} color={colors.coral} />} label="Mekan" value={event.location} />
          <InfoTile icon={<Users size={18} color={colors.teal} />} label="Kapasite" value={`${reg}/${maxP}`} />
        </View>

        <Card style={{ marginTop: 16 }}>
          <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textSecondary, marginBottom: 10, letterSpacing: 0.6 }}>
            AÇIKLAMA
          </Text>
          <Text style={{ fontSize: 14, color: colors.text, lineHeight: 21 }}>
            {event.description || 'Detay henüz eklenmedi.'}
          </Text>
        </Card>

        <Card style={{ marginTop: 16 }}>
          <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textSecondary, marginBottom: 12, letterSpacing: 0.6 }}>
            KATILIM
          </Text>
          <View style={{ height: 8, backgroundColor: colors.bgMuted, borderRadius: 999, overflow: 'hidden' }}>
            <View style={{ width: `${pct}%`, height: '100%', backgroundColor: colors.yeditepeBlue }} />
          </View>
          <Text style={{ marginTop: 8, fontSize: 13, fontWeight: '600', color: colors.textSecondary }}>
            {reg} kişi kayıtlı · {Math.max(0, maxP - reg)} koltuk kaldı (%{pct})
          </Text>
        </Card>
      </View>

      <View style={{ padding: 20 }}>
        <Btn
          block
          size="lg"
          variant={registered ? 'secondary' : 'primary'}
          onPress={toggle}
          loading={loading}
        >
          {registered ? '✓ Kayıtlısın — Ayrıl' : 'Kayıt ol'}
        </Btn>
      </View>
    </Screen>
  );
}

function InfoTile({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <View style={styles.tile}>
      {icon}
      <Text style={styles.tileLabel}>{label}</Text>
      <Text style={styles.tileValue} numberOfLines={1}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    height: 260,
    paddingTop: 10,
    paddingHorizontal: 20,
    paddingBottom: 24,
    justifyContent: 'space-between',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  clubChip: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, marginBottom: 10 },
  heroTitle: { color: 'white', fontSize: 28, fontWeight: '800', letterSpacing: -0.8, lineHeight: 32 },
  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: {
    flexGrow: 1,
    minWidth: '47%',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 14,
  },
  tileLabel: { fontSize: 11, fontWeight: '700', color: colors.textTertiary, letterSpacing: 0.6, marginTop: 10 },
  tileValue: { fontSize: 14, fontWeight: '700', color: colors.text, marginTop: 4 },
});
