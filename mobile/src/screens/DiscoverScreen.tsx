import React, { useEffect, useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, Pressable, Image } from 'react-native';
import { colors, radius } from '../lib/tokens';
import Screen from '../components/Screen';
import Card from '../components/Card';
import Chip from '../components/Chip';
import { Search } from '../components/Icon';
import api from '../lib/api';
import { absUrl } from '../lib/media';

type Club = {
  id: string;
  name: string;
  description?: string;
  category: string;
  logoUrl?: string;
  memberCount?: number;
};

const DEFAULT_CATS = ['Tümü', 'Academic', 'Art', 'Sports', 'Social', 'Career'];
const CLUB_COLORS = ['#0B3D91', '#A78BFA', '#2DD4BF', '#FF7AB6', '#FFCB3D', '#C6F24E', '#FF5B5B', '#1E5FD6'];

export default function DiscoverScreen({ navigation }: { navigation: { navigate: (name: string, params?: unknown) => void } }) {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('Tümü');
  const [clubs, setClubs] = useState<Club[]>([]);
  const [categories, setCategories] = useState<string[]>(DEFAULT_CATS);

  const load = async () => {
    try {
      const params: Record<string, string> = {};
      if (cat !== 'Tümü') params.category = cat;
      if (query.trim()) params.search = query.trim();
      const { data } = await api.get('/clubs', { params });
      setClubs(data);
    } catch {
      setClubs([]);
    }
  };

  useEffect(() => {
    load();
  }, [cat]);

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    api.get('/clubs/categories').then((r) => {
      const list = Array.isArray(r.data) ? r.data : [];
      if (list.length) setCategories(['Tümü', ...list]);
    }).catch(() => {});
  }, []);

  const featured = clubs[0];
  const rest = useMemo(() => clubs.slice(1), [clubs]);

  return (
    <Screen background={colors.bg}>
      <View style={styles.header}>
        <Text style={styles.title}>Keşfet</Text>
        <Text style={styles.sub}>{clubs.length} kulüp</Text>
      </View>

      <View style={styles.searchWrap}>
        <View style={styles.searchField}>
          <Search size={18} color={colors.textTertiary} />
          <TextInput
            placeholder="Kulüp ara…"
            placeholderTextColor={colors.textTertiary}
            value={query}
            onChangeText={setQuery}
            style={styles.searchInput}
          />
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }} style={{ marginBottom: 16 }}>
        {categories.map((c) => (
          <Chip key={c} label={c} active={cat === c} onPress={() => setCat(c)} />
        ))}
      </ScrollView>

      {featured && (
        <Pressable
          onPress={() => navigation.navigate?.('ClubDetail', { id: featured.id })}
          style={[styles.featured, { backgroundColor: CLUB_COLORS[0] }]}
        >
          <Text style={styles.featuredBadge}>ÖNE ÇIKAN</Text>
          <Text style={styles.featuredTitle}>{featured.name}</Text>
          <Text style={styles.featuredDesc} numberOfLines={2}>
            {featured.description || 'Kulüp hakkında detayları keşfet'}
          </Text>
          <View style={{ flexDirection: 'row', gap: 14, marginTop: 12 }}>
            <Text style={styles.featuredMeta}>👥 {featured.memberCount ?? '—'} üye</Text>
            <Text style={styles.featuredMeta}>• {featured.category}</Text>
          </View>
        </Pressable>
      )}

      <View style={styles.gridWrap}>
        {rest.length === 0 && !featured && (
          <Text style={{ color: colors.textSecondary, fontSize: 14, textAlign: 'center', paddingVertical: 32, fontWeight: '500' }}>
            Kulüp bulunamadı.
          </Text>
        )}
        {rest.map((c, i) => (
          <Pressable
            key={c.id}
            onPress={() => navigation.navigate?.('ClubDetail', { id: c.id })}
            style={styles.clubCard}
          >
            <View style={[styles.clubLogo, { backgroundColor: CLUB_COLORS[(i + 1) % CLUB_COLORS.length] }]}>
              {c.logoUrl ? (
                <Image source={{ uri: absUrl(c.logoUrl) }} style={{ width: '100%', height: '100%', borderRadius: 16 }} />
              ) : (
                <Text style={{ color: 'white', fontSize: 22, fontWeight: '800' }}>{c.name[0]}</Text>
              )}
            </View>
            <Text style={styles.clubName} numberOfLines={2}>
              {c.name}
            </Text>
            <Text style={styles.clubCount}>{c.memberCount ?? 0} üye</Text>
            <View
              style={{
                marginTop: 8,
                alignSelf: 'flex-start',
                backgroundColor: colors.bgSubtle,
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 999,
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: '700', color: colors.textSecondary, letterSpacing: 0.4 }}>
                {c.category?.toUpperCase() || 'KULÜP'}
              </Text>
            </View>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  title: { fontSize: 30, fontWeight: '800', letterSpacing: -0.8, color: colors.text },
  sub: { fontSize: 14, color: colors.textSecondary, fontWeight: '600' },
  searchWrap: { paddingHorizontal: 20, marginVertical: 14 },
  searchField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: colors.bgSubtle,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: { flex: 1, fontSize: 15, color: colors.text, padding: 0 },
  featured: {
    marginHorizontal: 20,
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
  },
  featuredBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    color: 'white',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 12,
  },
  featuredTitle: { color: 'white', fontSize: 22, fontWeight: '800', letterSpacing: -0.5 },
  featuredDesc: { color: 'white', opacity: 0.9, fontSize: 14, marginTop: 6, lineHeight: 20 },
  featuredMeta: { color: 'white', fontSize: 13, fontWeight: '700', opacity: 0.95 },
  gridWrap: {
    paddingHorizontal: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  clubCard: {
    width: '47%',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: 14,
  },
  clubLogo: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    overflow: 'hidden',
  },
  clubName: { fontSize: 15, fontWeight: '700', color: colors.text, letterSpacing: -0.2 },
  clubCount: { fontSize: 13, color: colors.textSecondary, fontWeight: '600', marginTop: 4 },
});
