'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import api from '@/lib/api';
import { Avatar } from '@/components/ui/Avatar';
import { Sparkles } from '@/components/shell/icons';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

type GuideClub = { id: string; name: string; category: string; reason: string; matchScore: number; logoUrl?: string | null; logoPhoto?: string | null };
type GuideAction = { step: number; title: string; description: string; clubId?: string };
type GuideEvent = { id: string; title: string; clubName: string; date: string; reason: string };
type Guide = {
  summary: string;
  primaryFocus: string[];
  suggestedClubs: GuideClub[];
  actionPlan: GuideAction[];
  events: GuideEvent[];
  tips: string[];
};

const CLUB_COLORS = ['#A78BFA', '#FF7AB6', '#2DD4BF', '#FFCB3D', '#FF5B5B', '#0B3D91'];

export default function OnboardingGuidePage() {
  const router = useRouter();
  const { user, isLoading, refreshUser } = useAuth();
  const [guide, setGuide] = useState<Guide | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [finishing, setFinishing] = useState(false);

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace('/auth');
      return;
    }
    if (user.role !== 'STUDENT') {
      router.replace('/auth');
      return;
    }
    if (user.onboardingCompleted) {
      router.replace('/feed');
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const existing = await api.get('/ai-recommendations/guide').catch(() => null);
        if (!cancelled && existing?.data) {
          setGuide(existing.data);
          setLoading(false);
          return;
        }
        const { data } = await api.post('/ai-recommendations/guide', {});
        if (!cancelled) setGuide(data);
      } catch (e) {
        const msg = (e as { response?: { data?: { message?: string } } }).response?.data?.message;
        if (!cancelled) setError(msg ?? 'Rehber oluşturulamadı.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, isLoading, router]);

  const finish = async () => {
    setFinishing(true);
    try {
      await api.patch('/users/me', { onboardingCompleted: true });
    } catch {}
    await refreshUser();
    router.replace('/feed');
  };

  if (isLoading || (!user && !error)) {
    return (
      <div style={{ display: 'grid', placeItems: 'center', minHeight: '100vh', color: 'var(--text-tertiary)' }}>
        Yükleniyor…
      </div>
    );
  }

  if (loading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          background: 'var(--bg)',
          padding: 24,
        }}
      >
        <div style={{ textAlign: 'center', maxWidth: 420 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 16,
              background: 'linear-gradient(135deg, var(--accent-lavender), var(--accent-pink))',
              display: 'grid',
              placeItems: 'center',
              margin: '0 auto 18px',
              color: 'white',
            }}
          >
            <Sparkles />
          </div>
          <h1 style={{ font: '800 24px/1.2 var(--font-display)', letterSpacing: '-0.02em', margin: '0 0 8px' }}>
            AI rehberin hazırlanıyor…
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, margin: 0, lineHeight: 1.5 }}>
            İlgi alanlarına göre kişisel önerilerin üretiliyor. Bu birkaç saniye sürebilir.
          </p>
          <div
            style={{
              marginTop: 24,
              width: 36,
              height: 36,
              borderRadius: '50%',
              border: '3px solid var(--bg-muted)',
              borderTopColor: 'var(--accent-lavender)',
              animation: 'spin 1s linear infinite',
              margin: '24px auto 0',
            }}
          />
          <style jsx>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      </div>
    );
  }

  if (error || !guide) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          background: 'var(--bg)',
          padding: 24,
        }}
      >
        <div style={{ textAlign: 'center', maxWidth: 420 }}>
          <h1 style={{ font: '800 22px/1.2 var(--font-display)', margin: '0 0 8px' }}>Rehber oluşturulamadı</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, margin: '0 0 20px' }}>
            {error || 'Bilinmeyen bir hata oluştu.'}
          </p>
          <button onClick={finish} className="wbtn primary" style={{ padding: '12px 20px', borderRadius: 12, fontWeight: 700 }}>
            Yine de devam et
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ background: 'var(--bg)', minHeight: '100vh' }}>
      <div style={{ maxWidth: 760, margin: '0 auto', padding: '32px 20px 60px' }}>
        {/* Hero */}
        <div
          style={{
            background: 'linear-gradient(135deg, var(--accent-lavender) 0%, var(--accent-pink) 100%)',
            borderRadius: 24,
            padding: 32,
            color: 'white',
            position: 'relative',
            overflow: 'hidden',
            marginBottom: 28,
          }}
        >
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 16,
              background: 'rgba(255,255,255,0.25)',
              display: 'grid',
              placeItems: 'center',
              marginBottom: 18,
            }}
          >
            <Sparkles />
          </div>
          <h1 style={{ font: '800 30px/1.15 var(--font-display)', letterSpacing: '-0.03em', margin: 0 }}>
            Kampüs rehberin hazır
          </h1>
          <p style={{ fontSize: 15, opacity: 0.95, margin: '10px 0 0', lineHeight: 1.6 }}>{guide.summary}</p>
          {guide.primaryFocus.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 18 }}>
              {guide.primaryFocus.map((f) => (
                <span
                  key={f}
                  style={{
                    background: 'rgba(255,255,255,0.25)',
                    color: 'white',
                    padding: '6px 12px',
                    borderRadius: 999,
                    font: '700 12px/1 var(--font-body)',
                  }}
                >
                  {f}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Suggested Clubs */}
        {guide.suggestedClubs.length > 0 && (
          <section style={{ marginBottom: 28 }}>
            <h2 style={{ font: '800 20px/1.2 var(--font-display)', letterSpacing: '-0.02em', margin: '0 0 4px' }}>
              Sana uygun kulüpler
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: 13, margin: '0 0 14px' }}>
              İlgi alanlarına en yakın eşleşmeler
            </p>
            <div style={{ display: 'grid', gap: 10 }}>
              {guide.suggestedClubs.map((c, i) => (
                <div
                  key={c.id}
                  style={{
                    display: 'flex',
                    gap: 14,
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 18,
                    padding: 16,
                  }}
                >
                  <Avatar
                    src={c.logoUrl ?? c.logoPhoto}
                    name={c.name}
                    size={52}
                    shape="rounded"
                    cornerRadius={14}
                    bg={CLUB_COLORS[i % CLUB_COLORS.length]}
                    color="white"
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ font: '800 15px/1.2 var(--font-display)', letterSpacing: '-0.01em' }}>{c.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-tertiary)', fontWeight: 600, marginTop: 2 }}>
                      {c.category}
                    </div>
                    <div
                      style={{
                        marginTop: 10,
                        padding: '10px 12px',
                        background: 'color-mix(in oklab, var(--accent-lavender) 10%, transparent)',
                        borderRadius: 10,
                        borderLeft: '3px solid var(--accent-lavender)',
                      }}
                    >
                      <div style={{ color: 'var(--accent-lavender)', fontSize: 10, fontWeight: 800, letterSpacing: '0.05em' }}>
                        ✨ NEDEN
                      </div>
                      <div style={{ fontSize: 13, color: 'var(--text)', marginTop: 4, lineHeight: 1.5 }}>{c.reason}</div>
                    </div>
                  </div>
                  <div
                    style={{
                      alignSelf: 'center',
                      padding: '8px 12px',
                      background: 'color-mix(in oklab, var(--accent-lavender) 15%, transparent)',
                      borderRadius: 12,
                      textAlign: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <div style={{ font: '800 16px/1 var(--font-display)', color: 'var(--accent-lavender)' }}>
                      {Math.round(c.matchScore * 100)}%
                    </div>
                    <div style={{ fontSize: 9, fontWeight: 800, color: 'var(--accent-lavender)', letterSpacing: '0.05em', marginTop: 3 }}>
                      UYUM
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Action Plan */}
        {guide.actionPlan.length > 0 && (
          <section style={{ marginBottom: 28 }}>
            <h2 style={{ font: '800 20px/1.2 var(--font-display)', letterSpacing: '-0.02em', margin: '0 0 4px' }}>
              İlk adımların
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: 13, margin: '0 0 14px' }}>
              Kampüste hızlıca aktif olmak için sıralı plan
            </p>
            <div style={{ display: 'grid', gap: 10 }}>
              {guide.actionPlan.map((a) => (
                <div
                  key={a.step}
                  style={{
                    display: 'flex',
                    gap: 14,
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 18,
                    padding: 16,
                    alignItems: 'flex-start',
                  }}
                >
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      background: 'var(--yeditepe-blue)',
                      color: 'white',
                      display: 'grid',
                      placeItems: 'center',
                      fontWeight: 800,
                      fontSize: 14,
                      flexShrink: 0,
                      boxShadow: 'var(--shadow-brand)',
                    }}
                  >
                    {a.step}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ font: '800 15px/1.3 var(--font-display)', letterSpacing: '-0.01em' }}>{a.title}</div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 4, lineHeight: 1.5 }}>
                      {a.description}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Events */}
        {guide.events.length > 0 && (
          <section style={{ marginBottom: 28 }}>
            <h2 style={{ font: '800 20px/1.2 var(--font-display)', letterSpacing: '-0.02em', margin: '0 0 4px' }}>
              Yaklaşan etkinlikler
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: 13, margin: '0 0 14px' }}>
              Sana göre olabilecek etkinlikler
            </p>
            <div style={{ display: 'grid', gap: 10 }}>
              {guide.events.map((e) => (
                <div
                  key={e.id}
                  style={{
                    display: 'flex',
                    gap: 14,
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 18,
                    padding: 16,
                  }}
                >
                  <div
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: 12,
                      background: 'color-mix(in oklab, var(--yeditepe-blue) 10%, transparent)',
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <div style={{ textAlign: 'center', color: 'var(--yeditepe-blue)' }}>
                      <div style={{ font: '800 18px/1 var(--font-display)' }}>{format(new Date(e.date), 'd', { locale: tr })}</div>
                      <div style={{ font: '700 10px/1 var(--font-body)', marginTop: 4 }}>
                        {format(new Date(e.date), 'MMM', { locale: tr }).toUpperCase()}
                      </div>
                    </div>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ font: '800 15px/1.2 var(--font-display)', letterSpacing: '-0.01em' }}>{e.title}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 2 }}>{e.clubName}</div>
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 6, lineHeight: 1.5 }}>{e.reason}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Tips */}
        {guide.tips.length > 0 && (
          <section style={{ marginBottom: 28 }}>
            <h2 style={{ font: '800 20px/1.2 var(--font-display)', letterSpacing: '-0.02em', margin: '0 0 14px' }}>
              İpuçları
            </h2>
            <div
              style={{
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border)',
                borderRadius: 18,
                padding: 18,
              }}
            >
              {guide.tips.map((t, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    gap: 10,
                    alignItems: 'flex-start',
                    paddingBottom: i === guide.tips.length - 1 ? 0 : 10,
                    marginBottom: i === guide.tips.length - 1 ? 0 : 10,
                    borderBottom: i === guide.tips.length - 1 ? 'none' : '1px solid var(--border)',
                  }}
                >
                  <span style={{ color: 'var(--yeditepe-blue)', fontWeight: 800, fontSize: 16, lineHeight: 1.3 }}>•</span>
                  <span style={{ color: 'var(--text)', fontSize: 13, lineHeight: 1.5 }}>{t}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        <button
          onClick={finish}
          disabled={finishing}
          className="wbtn primary"
          style={{
            width: '100%',
            padding: '16px 24px',
            borderRadius: 14,
            fontSize: 15,
            fontWeight: 800,
            justifyContent: 'center',
            boxShadow: 'var(--shadow-brand)',
          }}
        >
          {finishing ? 'Yönlendiriliyor…' : 'Keşfetmeye başla'}
        </button>
        <p style={{ textAlign: 'center', color: 'var(--text-tertiary)', fontSize: 12, marginTop: 12 }}>
          Bu rehbere profil ekranından her zaman tekrar erişebilirsin.
        </p>
      </div>
    </div>
  );
}
