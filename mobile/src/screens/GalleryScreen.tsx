import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, Image, Pressable, Dimensions, Alert, ActivityIndicator } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import Screen from '../components/Screen';
import { colors } from '../lib/tokens';
import { ArrowLeft } from '../components/Icon';
import api from '../lib/api';
import { absUrl } from '../lib/media';
import { useAuth } from '../lib/auth-context';

type Photo = { id: string; url: string; uploadedBy?: string; createdAt?: string };

const { width } = Dimensions.get('window');
const CELL = (width - 40 - 8 * 2) / 3;

export default function GalleryScreen({
  route,
  navigation,
}: {
  route: { params?: { clubId?: string; eventId?: string } };
  navigation: { goBack: () => void };
}) {
  const { clubId, eventId } = route.params ?? {};
  const { user } = useAuth();
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [uploading, setUploading] = useState(false);

  const fetchUrl = eventId ? `/photos/event/${eventId}` : clubId ? `/photos/club/${clubId}` : null;

  const load = useCallback(() => {
    if (!fetchUrl) return;
    api.get(fetchUrl).then((r) => setPhotos(r.data)).catch(() => setPhotos([]));
  }, [fetchUrl]);

  useEffect(() => {
    load();
  }, [load]);

  const pickAndUpload = async () => {
    if (!clubId) {
      Alert.alert('Hata', 'Yukleme icin kulup bilgisi eksik.');
      return;
    }
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Izin Gerekli', 'Galeriden foto secmek icin izin gerekli.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 0.8,
    });
    if (result.canceled) return;
    const asset = result.assets[0];

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', {
        uri: asset.uri,
        name: `gallery-${Date.now()}.jpg`,
        type: 'image/jpeg',
      } as any);

      const params: Record<string, string> = { clubId, context: 'GALLERY' };
      if (eventId) params.eventId = eventId;

      await api.post('/photos/upload', fd, {
        params,
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      load();
    } catch (e: any) {
      Alert.alert('Hata', e?.response?.data?.message || 'Yukleme basarisiz');
    } finally {
      setUploading(false);
    }
  };

  return (
    <Screen background={colors.bg} scroll>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack?.()} style={styles.backBtn}>
          <ArrowLeft size={20} color={colors.text} />
        </Pressable>
        <Text style={styles.title}>Galeri</Text>
        {user && clubId ? (
          <Pressable onPress={pickAndUpload} style={styles.uploadBtn} disabled={uploading}>
            {uploading ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <Text style={styles.uploadText}>+ Foto</Text>
            )}
          </Pressable>
        ) : (
          <View style={{ width: 70 }} />
        )}
      </View>
      {photos.length === 0 ? (
        <Text style={{ color: colors.textTertiary, fontSize: 13, textAlign: 'center', padding: 40 }}>
          Bu kulüpte henüz fotoğraf yok.
        </Text>
      ) : (
        <View style={styles.grid}>
          {photos.map((p) => (
            <Image
              key={p.id}
              source={{ uri: absUrl(p.url) }}
              style={{ width: CELL, height: CELL, borderRadius: 10, backgroundColor: colors.bgMuted }}
            />
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 16 },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 999,
    backgroundColor: colors.bgMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '800' },
  uploadBtn: {
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: colors.yeditepeBlue,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 70,
  },
  uploadText: { color: 'white', fontWeight: '800', fontSize: 13 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 20 },
});
