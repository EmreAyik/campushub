'use client';
import { useEffect, useState, use } from 'react';
import api from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { Wbtn } from '@/components/ui/Wbtn';
import { Avatar } from '@/components/ui/Avatar';
import { Calendar, Clock, MapPin, Users } from '@/components/shell/icons';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

type Evt = {
  id: string;
  title: string;
  description?: string;
  location: string;
  date: string;
  capacity: number;
  registrationCount?: number;
  club?: { id: string; name: string; logoUrl?: string | null; logoPhoto?: string | null };
  isRegistered?: boolean;
};

export default function StudentEventDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user } = useAuth();
  const [event, setEvent] = useState<Evt | null>(null);
  const [registered, setRegistered] = useState(false);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    try {
      const { data } = await api.get(`/events/${id}`);
      setEvent(data);
      setRegistered(!!data.isRegistered);
    } catch {}
  };
  useEffect(() => {
    load();
  }, [id]);

  const toggle = async () => {
    if (!user) return alert('Giriş yap');
    setLoading(true);
    try {
      if (registered) {
        await api.delete(`/events/${id}/register`);
        setRegistered(false);
      } else {
        await api.post(`/events/${id}/register`);
        setRegistered(true);
      }
      await load();
    } catch (e) {
      alert((e as { response?: { data?: { message?: string } } }).response?.data?.message || 'İşlem başarısız');
    } finally {
      setLoading(false);
    }
  };

  if (!event) return <div style={{ padding: 40, color: 'var(--text-tertiary)' }}>Yükleniyor…</div>;

  const d = new Date(event.date);
  const reg = event.registrationCount ?? 0;
  const pct = event.capacity ? Math.min(100, Math.round((reg / event.capacity) * 100)) : 0;

  return (
    <div>
      {/* Hero */}
      <div
        style={{
          background: 'linear-gradient(135deg, var(--yeditepe-blue), var(--accent-lavender))',
          borderRadius: 24,
          padding: '32px 28px',
          color: 'white',
          marginBottom: 20,
        }}
      >
        {event.club && (
          <div
            style={{
              background: 'rgba(255,255,255,0.2)',
              padding: '4px 10px 4px 4px',
              borderRadius: 999,
              fontSize: 11,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              marginBottom: 10,
            }}
          >
            <Avatar
              src={event.club.logoUrl ?? event.club.logoPhoto}
              name={event.club.name}
              size={20}
              bg="rgba(255,255,255,0.4)"
              color="white"
            />
            {event.club.name}
          </div>
        )}
        <h1 style={{ font: '800 32px/1.1 var(--font-display)', letterSpacing: '-0.03em', margin: 0 }}>{event.title}</h1>
      </div>

      {/* Info grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: 12,
          marginBottom: 20,
        }}
      >
        <InfoTile icon={<Calendar className="w-5 h-5" />} label="Tarih" value={format(d, 'd MMMM', { locale: tr })} color="var(--yeditepe-blue)" />
        <InfoTile icon={<Clock className="w-5 h-5" />} label="Saat" value={format(d, 'HH:mm')} color="var(--accent-lavender)" />
        <InfoTile icon={<MapPin className="w-5 h-5" />} label="Mekan" value={event.location} color="var(--accent-coral)" />
        <InfoTile icon={<Users className="w-5 h-5" />} label="Kapasite" value={`${reg}/${event.capacity}`} color="var(--accent-teal)" />
      </div>

      {event.description && (
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: 20, marginBottom: 16 }}>
          <div style={{ font: '700 12px/1 var(--font-body)', letterSpacing: '0.06em', color: 'var(--text-secondary)', marginBottom: 10 }}>
            AÇIKLAMA
          </div>
          <p style={{ color: 'var(--text)', fontSize: 14, lineHeight: 1.6, margin: 0 }}>{event.description}</p>
        </div>
      )}

      {/* Participation */}
      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: 20, marginBottom: 20 }}>
        <div style={{ font: '700 12px/1 var(--font-body)', letterSpacing: '0.06em', color: 'var(--text-secondary)', marginBottom: 12 }}>
          KATILIM
        </div>
        <div style={{ height: 8, background: 'var(--bg-muted)', borderRadius: 999, overflow: 'hidden' }}>
          <div style={{ width: `${pct}%`, height: '100%', background: 'var(--yeditepe-blue)' }} />
        </div>
        <div style={{ marginTop: 8, fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>
          {reg} kişi kayıtlı · {Math.max(0, event.capacity - reg)} koltuk kaldı (%{pct})
        </div>
      </div>

      <Wbtn
        variant={registered ? 'default' : 'primary'}
        onClick={toggle}
        disabled={loading}
        style={{
          padding: '14px 24px',
          fontSize: 14,
          borderRadius: 12,
          fontWeight: 700,
          width: '100%',
          justifyContent: 'center',
        }}
      >
        {loading ? 'Yükleniyor…' : registered ? '✓ Kayıtlısın — Ayrıl' : 'Kayıt ol'}
      </Wbtn>
    </div>
  );
}

function InfoTile({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 14, padding: 14 }}>
      <div style={{ color }}>{icon}</div>
      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-tertiary)', letterSpacing: '0.06em', marginTop: 10 }}>
        {label}
      </div>
      <div style={{ fontSize: 14, fontWeight: 700, marginTop: 3 }}>{value}</div>
    </div>
  );
}
