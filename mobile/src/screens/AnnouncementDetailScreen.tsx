import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';
import { absUrl } from '../lib/media';
import Avatar from '../components/Avatar';
import { useAuth } from '../lib/auth-context';
import api from '../lib/api';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

export default function AnnouncementDetailScreen({ route }: any) {
  const { id } = route.params;
  const { user, token } = useAuth();
  const [ann, setAnn] = useState<any>(null);
  const [comments, setComments] = useState<any[]>([]);
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    load();
  }, [id]);

  const load = async () => {
    try {
      const [aRes, cRes] = await Promise.all([
        api.get(`/announcements/${id}`),
        api.get(`/comments/announcement/${id}`),
      ]);
      setAnn(aRes.data);
      setComments(cRes.data);
    } catch (e) {
      console.error(e);
    }
  };

  const postComment = async () => {
    const text = body.trim();
    if (!text) return;
    if (!token) {
      Alert.alert('Giris gerekli', 'Yorum yapabilmek icin giris yapmalisiniz.');
      return;
    }
    setSending(true);
    try {
      await api.post(`/comments/announcement/${id}`, { body: text });
      setBody('');
      await load();
    } catch (e: any) {
      Alert.alert('Hata', e?.response?.data?.message ?? 'Yorum gonderilemedi');
    } finally {
      setSending(false);
    }
  };

  const deleteComment = (cid: string) => {
    Alert.alert('Yorumu Sil', 'Bu yorum silinsin mi?', [
      { text: 'Iptal', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/comments/${cid}`);
            await load();
          } catch (e: any) {
            Alert.alert('Hata', e?.response?.data?.message ?? 'Silinemedi');
          }
        },
      },
    ]);
  };

  if (!ann) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#4F46E5" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: '#F9FAFB' }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 80 : 0}
    >
      <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
        <View style={styles.headerCard}>
          <View style={styles.row}>
            <Text style={styles.badge}>{ann.club?.name}</Text>
            <Text
              style={[
                styles.categoryBadge,
                ann.category === 'URGENT'
                  ? styles.urgent
                  : ann.category === 'EVENT'
                    ? styles.event
                    : styles.general,
              ]}
            >
              {ann.category === 'URGENT' ? 'Acil' : ann.category === 'EVENT' ? 'Etkinlik' : 'Genel'}
            </Text>
          </View>
          <Text style={styles.title}>{ann.title}</Text>
          <Text style={styles.date}>
            {format(new Date(ann.publishedAt), 'd MMM yyyy — HH:mm', { locale: tr })}
          </Text>
          <Text style={styles.body}>{ann.body}</Text>
          {ann.photoUrl ? (
            <Image
              source={{ uri: absUrl(ann.photoUrl) }}
              style={{ width: '100%', height: 200, borderRadius: 10, marginTop: 14 }}
              resizeMode="cover"
            />
          ) : null}
        </View>

        <Text style={styles.sectionTitle}>Yorumlar ({comments.length})</Text>

        {comments.length === 0 ? (
          <Text style={styles.empty}>Henuz yorum yok. Ilk yorumu sen yap!</Text>
        ) : (
          comments.map((c) => {
            const isOwn = user && c.user?.id === user.id;
            return (
              <View key={c.id} style={styles.commentCard}>
                <View style={styles.commentHeader}>
                  <Avatar uri={c.user?.profilePhoto} name={c.user?.fullName} size={32} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.commentName}>{c.user?.fullName ?? 'Kullanici'}</Text>
                    <Text style={styles.commentDate}>
                      {format(new Date(c.createdAt), 'd MMM HH:mm', { locale: tr })}
                    </Text>
                  </View>
                  {isOwn && (
                    <TouchableOpacity onPress={() => deleteComment(c.id)} style={styles.deleteBtn}>
                      <Text style={styles.deleteBtnText}>Sil</Text>
                    </TouchableOpacity>
                  )}
                </View>
                <Text style={styles.commentBody}>{c.body}</Text>
              </View>
            );
          })
        )}
        <View style={{ height: 20 }} />
      </ScrollView>

      {token && (
        <View style={styles.inputBar}>
          <TextInput
            style={styles.input}
            placeholder="Yorum yaz..."
            placeholderTextColor="#9CA3AF"
            value={body}
            onChangeText={setBody}
            multiline
          />
          <TouchableOpacity
            onPress={postComment}
            disabled={sending || !body.trim()}
            style={[styles.sendBtn, (!body.trim() || sending) && { opacity: 0.5 }]}
          >
            <Text style={styles.sendText}>{sending ? '...' : 'Gonder'}</Text>
          </TouchableOpacity>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F9FAFB' },
  headerCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 16,
  },
  row: { flexDirection: 'row', marginBottom: 8 },
  badge: {
    fontSize: 11,
    color: '#4F46E5',
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginRight: 6,
  },
  categoryBadge: { fontSize: 11, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  urgent: { backgroundColor: '#FEF2F2', color: '#DC2626' },
  event: { backgroundColor: '#F0FDF4', color: '#16A34A' },
  general: { backgroundColor: '#F3F4F6', color: '#6B7280' },
  title: { fontSize: 18, fontWeight: 'bold', color: '#111827', marginTop: 4 },
  date: { fontSize: 12, color: '#9CA3AF', marginTop: 4 },
  body: { fontSize: 14, color: '#374151', marginTop: 12, lineHeight: 20 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#111827', marginBottom: 10 },
  empty: { fontSize: 13, color: '#9CA3AF', textAlign: 'center', paddingVertical: 20 },
  commentCard: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 10,
  },
  commentHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  avatarText: { fontSize: 13, fontWeight: 'bold', color: '#4F46E5' },
  commentName: { fontSize: 13, fontWeight: 'bold', color: '#111827' },
  commentDate: { fontSize: 11, color: '#9CA3AF' },
  commentBody: { fontSize: 13, color: '#374151', lineHeight: 18 },
  deleteBtn: { paddingHorizontal: 8, paddingVertical: 4 },
  deleteBtnText: { color: '#DC2626', fontSize: 11, fontWeight: 'bold' },
  inputBar: {
    flexDirection: 'row',
    padding: 10,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'flex-end',
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    maxHeight: 100,
    fontSize: 14,
    color: '#111827',
    backgroundColor: '#F9FAFB',
  },
  sendBtn: {
    backgroundColor: '#4F46E5',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    marginLeft: 8,
  },
  sendText: { color: '#fff', fontWeight: 'bold', fontSize: 13 },
});
