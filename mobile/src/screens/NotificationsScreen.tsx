import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Screen from '../components/Screen';
import Card from '../components/Card';
import { colors, radius } from '../lib/tokens';
import { Bell, Calendar, Users, Heart } from '../components/Icon';
import api from '../lib/api';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

/**
 * Notifications endpoint'i henüz backend'de yok; bu ekran mevcut duyuru feed'ini
 * "bildirim listesi" gibi gösteriyor. Gerçek /notifications endpoint eklendiğinde
 * BACKEND_GAPS.md'deki şekilde entegrasyon yapılacak.
 */

type Ann = { id: string; title: string; body: string; category: 'URGENT' | 'EVENT' | 'GENERAL'; publishedAt: string; club?: { name: string } };

export default function NotificationsScreen() {
  const [items, setItems] = useState<Ann[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/announcements/feed');
      setItems(data);
    } catch {
      setItems([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <Screen background={colors.bg} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} refreshing={refreshing}>
      <View style={styles.header}>
        <Text style={styles.title}>Bildirimler</Text>
      </View>

      <View style={{ paddingHorizontal: 20 }}>
        {items.length === 0 ? (
          <Card style={{ alignItems: 'center', paddingVertical: 32 }}>
            <Bell size={40} color={colors.textTertiary} />
            <Text style={{ color: colors.textTertiary, fontSize: 13, marginTop: 10 }}>Henüz bildirim yok.</Text>
          </Card>
        ) : (
          items.map((a) => <Row key={a.id} item={a} />)
        )}
      </View>
    </Screen>
  );
}

function Row({ item }: { item: Ann }) {
  const cat = item.category ?? 'GENERAL';
  const color = cat === 'URGENT' ? colors.coral : cat === 'EVENT' ? colors.teal : colors.yeditepeBlue;
  const Icon = cat === 'EVENT' ? Calendar : cat === 'URGENT' ? Heart : Bell;
  return (
    <View style={styles.row}>
      <View style={[styles.iconBox, { backgroundColor: `${color}18` }]}>
        <Icon size={18} color={color} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ fontSize: 11, fontWeight: '700', color, letterSpacing: 0.5 }}>
          {item.club?.name ?? 'Kulüp'} • {format(new Date(item.publishedAt), 'd MMM · HH:mm', { locale: tr })}
        </Text>
        <Text style={{ fontSize: 14, fontWeight: '700', marginTop: 4 }}>{item.title}</Text>
        <Text numberOfLines={2} style={{ fontSize: 12, color: colors.textSecondary, marginTop: 4, lineHeight: 17 }}>
          {item.body}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 16 },
  title: { fontSize: 30, fontWeight: '800', letterSpacing: -0.8, color: colors.text },
  row: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 14,
    marginBottom: 10,
  },
  iconBox: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
