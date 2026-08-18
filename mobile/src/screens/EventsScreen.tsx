import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import Screen from '../components/Screen';
import Chip from '../components/Chip';
import { colors, radius } from '../lib/tokens';
import { MapPin, Clock, Users } from '../components/Icon';
import api from '../lib/api';
import { format, isSameDay } from 'date-fns';
import { tr } from 'date-fns/locale';

type Evt = {
  id: string;
  title: string;
  location: string;
  date: string;
  capacity: number;
  registrationCount?: number;
  club?: { id: string; name: string };
};

const CATS = ['Tümü', 'Bugün', 'Bu hafta', 'Bu ay'];
const CARD_COLORS = ['#0B3D91', '#A78BFA', '#2DD4BF', '#FF7AB6', '#FFCB3D', '#FF5B5B'];

export default function EventsScreen({ navigation }: { navigation: { navigate: (name: string, params?: unknown) => void } }) {
  const [events, setEvents] = useState<Evt[]>([]);
  const [cat, setCat] = useState('Tümü');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/events/upcoming');
      setEvents(data);
    } catch {
      setEvents([]);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const filtered = events.filter((e) => {
    const d = new Date(e.date);
    if (cat === 'Bugün') return isSameDay(d, new Date());
    if (cat === 'Bu hafta') {
      const diff = (d.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
      return diff >= 0 && diff <= 7;
    }
    if (cat === 'Bu ay') {
      const diff = (d.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
      return diff >= 0 && diff <= 30;
    }
    return true;
  });

  const grouped: Record<string, Evt[]> = {};
  filtered.forEach((e) => {
    const key = format(new Date(e.date), 'd MMMM yyyy', { locale: tr });
    (grouped[key] ||= []).push(e);
  });

  return (
    <Screen background={colors.bg} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} refreshing={refreshing}>
      <View style={styles.header}>
        <Text style={styles.title}>Etkinlikler</Text>
        <Text style={styles.sub}>{filtered.length} etkinlik</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }} style={{ marginBottom: 16 }}>
        {CATS.map((c) => (
          <Chip key={c} label={c} active={cat === c} onPress={() => setCat(c)} />
        ))}
      </ScrollView>

      {Object.keys(grouped).length === 0 ? (
        <Text style={{ color: colors.textTertiary, fontSize: 13, textAlign: 'center', paddingVertical: 40 }}>
          Etkinlik bulunamadı.
        </Text>
      ) : (
        Object.entries(grouped).map(([date, list]) => (
          <View key={date} style={{ paddingHorizontal: 20, marginBottom: 16 }}>
            <Text style={styles.dateHeader}>{date}</Text>
            {list.map((e, i) => {
              const d = new Date(e.date);
              const color = CARD_COLORS[i % CARD_COLORS.length];
              const reg = e.registrationCount ?? 0;
              const pct = e.capacity ? Math.min(100, Math.round((reg / e.capacity) * 100)) : 0;
              return (
                <Pressable
                  key={e.id}
                  onPress={() => navigation.navigate?.('EventDetail', { id: e.id })}
                  style={styles.row}
                >
                  <View style={[styles.dateTile, { backgroundColor: `${color}18`, borderColor: `${color}30` }]}>
                    <Text style={[styles.dateDay, { color }]}>{format(d, 'd')}</Text>
                    <Text style={[styles.dateMonth, { color }]}>{format(d, 'MMM', { locale: tr }).toUpperCase()}</Text>
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.rowTitle} numberOfLines={2}>
                      {e.title}
                    </Text>
                    {e.club && (
                      <View style={[styles.clubChip, { backgroundColor: `${color}22` }]}>
                        <Text style={{ color, fontSize: 11, fontWeight: '700' }}>{e.club.name}</Text>
                      </View>
                    )}
                    <View style={styles.metaRow}>
                      <Clock size={12} color={colors.textTertiary} />
                      <Text style={styles.metaText}>{format(d, 'HH:mm')}</Text>
                      <MapPin size={12} color={colors.textTertiary} />
                      <Text style={styles.metaText} numberOfLines={1}>{e.location}</Text>
                    </View>
                    <View style={styles.barWrap}>
                      <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: color }]} />
                    </View>
                    <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center', marginTop: 4 }}>
                      <Users size={12} color={colors.textTertiary} />
                      <Text style={styles.metaText}>
                        {reg}/{e.capacity} · %{pct}
                      </Text>
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  title: { fontSize: 30, fontWeight: '800', letterSpacing: -0.8, color: colors.text },
  sub: { fontSize: 14, color: colors.textSecondary, fontWeight: '600' },
  dateHeader: { fontSize: 13, fontWeight: '800', color: colors.textSecondary, letterSpacing: 0.6, marginBottom: 10, textTransform: 'uppercase' },
  row: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: 14,
    marginBottom: 10,
  },
  dateTile: {
    width: 56,
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
    borderWidth: 1,
  },
  dateDay: { fontSize: 24, fontWeight: '800', letterSpacing: -0.5 },
  dateMonth: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8, marginTop: 2 },
  rowTitle: { fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 8 },
  clubChip: { alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, marginBottom: 8 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4, flexWrap: 'wrap' },
  metaText: { fontSize: 13, color: colors.textSecondary, fontWeight: '600' },
  barWrap: { marginTop: 8, height: 6, backgroundColor: colors.bgMuted, borderRadius: 999, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 999 },
});
