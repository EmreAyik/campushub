import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
  Image,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import api from '../lib/api';
import { absUrl } from '../lib/media';

export default function EditProfileScreen({ navigation }: any) {
  const [fullName, setFullName] = useState('');
  const [profilePhoto, setProfilePhoto] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get('/users/me');
        setFullName(data.fullName ?? '');
        setProfilePhoto(data.profilePhoto ?? '');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const pickAndUpload = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Izin Gerekli', 'Galeriden foto secmek icin izin gerekli.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (result.canceled) return;
    const asset = result.assets[0];

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', {
        uri: asset.uri,
        name: `avatar-${Date.now()}.jpg`,
        type: 'image/jpeg',
      } as any);
      const { data } = await api.post('/users/me/photo', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setProfilePhoto(data.url);
    } catch (e: any) {
      Alert.alert('Hata', e?.response?.data?.message ?? 'Yukleme basarisiz');
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    if (fullName.trim().length < 2) {
      Alert.alert('Hata', 'Ad en az 2 karakter olmali.');
      return;
    }
    setSaving(true);
    try {
      const payload: any = { fullName: fullName.trim() };
      if (profilePhoto.trim()) payload.profilePhoto = profilePhoto.trim();
      await api.patch('/users/me', payload);
      Alert.alert('Basarili', 'Profiliniz guncellendi.', [
        { text: 'Tamam', onPress: () => navigation.goBack() },
      ]);
    } catch (e: any) {
      Alert.alert('Hata', e?.response?.data?.message ?? 'Guncelleme basarisiz');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#4F46E5" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: '#F9FAFB' }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
      >
      <View style={styles.avatarWrap}>
        <View style={styles.avatar}>
          {profilePhoto ? (
            <Image source={{ uri: absUrl(profilePhoto) }} style={styles.avatarImg} />
          ) : (
            <Text style={styles.avatarText}>{fullName?.charAt(0) || '?'}</Text>
          )}
          <TouchableOpacity style={styles.avatarEdit} onPress={pickAndUpload} disabled={uploading}>
            {uploading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.avatarEditText}>+</Text>
            )}
          </TouchableOpacity>
        </View>
        <Text style={styles.avatarHint}>Fotografi degistirmek icin + dokun</Text>
      </View>

      <Text style={styles.label}>Ad Soyad</Text>
      <TextInput
        style={styles.input}
        value={fullName}
        onChangeText={setFullName}
        placeholder="Ad Soyad"
        placeholderTextColor="#9CA3AF"
      />

      <Text style={styles.label}>Profil Fotografi URL (opsiyonel)</Text>
      <TextInput
        style={styles.input}
        value={profilePhoto}
        onChangeText={setProfilePhoto}
        placeholder="https://..."
        placeholderTextColor="#9CA3AF"
        autoCapitalize="none"
        keyboardType="url"
      />

      <TouchableOpacity
        style={[styles.saveBtn, saving && { opacity: 0.6 }]}
        onPress={save}
        disabled={saving}
      >
        <Text style={styles.saveText}>{saving ? 'Kaydediliyor...' : 'Kaydet'}</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.cancelBtn} onPress={() => navigation.goBack()}>
        <Text style={styles.cancelText}>Iptal</Text>
      </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F9FAFB' },
  avatarWrap: { alignItems: 'center', marginVertical: 20 },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'visible',
  },
  avatarImg: { width: '100%', height: '100%', borderRadius: 48 },
  avatarText: { fontSize: 36, fontWeight: 'bold', color: '#4F46E5' },
  avatarEdit: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#4F46E5',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#F9FAFB',
  },
  avatarEditText: { color: '#fff', fontSize: 18, fontWeight: 'bold', lineHeight: 18 },
  avatarHint: { fontSize: 11, color: '#6B7280', marginTop: 8 },
  label: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6, marginTop: 14 },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#111827',
  },
  saveBtn: {
    marginTop: 24,
    backgroundColor: '#4F46E5',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  saveText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  cancelBtn: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelText: { color: '#6B7280', fontWeight: 'bold', fontSize: 14 },
});
