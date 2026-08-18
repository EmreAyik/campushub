'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { Eye, EyeOff } from '@/components/shell/icons';

type Tab = 'super' | 'student' | 'club';
type Mode = Tab | 'register';

const TABS: { id: Tab; label: string }[] = [
  { id: 'super', label: 'Süper Admin' },
  { id: 'student', label: 'Öğrenci Girişi' },
  { id: 'club', label: 'Kulüp Admin' },
];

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

export default function AuthPage() {
  const [tab, setTab] = useState<Tab>('super');
  const [mode, setMode] = useState<Mode>('super');
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [detail, setDetail] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { user, club, login, register, clubLogin, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;
    if (user?.role === 'SUPER_ADMIN') router.replace('/admin');
    else if (user?.role === 'CLUB_ADMIN' && club) router.replace(`/clubs/${club.id}/overview`);
    else if (user?.role === 'STUDENT') {
      if (user.onboardingCompleted === false) router.replace('/onboarding-guide');
      else router.replace('/feed');
    }
  }, [user, club, isLoading, router]);

  const selectTab = (t: Tab) => {
    setTab(t);
    setMode(t);
    setStep(1);
    setError('');
  };

  const enterRegister = () => {
    setMode('register');
    setStep(1);
    setError('');
    setPicked([]);
    setDetail('');
  };

  const exitRegister = () => {
    setMode(tab);
    setStep(1);
    setError('');
  };

  const togglePick = (t: string) =>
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'register') {
        await register(email, password, fullName, {
          interests: picked,
          interestsDetail: detail.trim() || undefined,
        });
      } else if (mode === 'club') {
        await clubLogin(email, password);
      } else {
        await login(email, password);
      }
    } catch (err) {
      const response = (err as { response?: { status?: number; data?: { message?: string } } }).response;
      const msg = response?.data?.message;
      if (mode === 'register' && response?.status === 409) {
        setError('Bu e-posta zaten kayıtlı. "Öğrenci Girişi" sekmesinden giriş yap.');
      } else if (response?.status === 401) {
        setError('E-posta veya şifre hatalı.');
      } else {
        setError(msg || 'İşlem başarısız oldu');
      }
    } finally {
      setLoading(false);
    }
  };

  const isRegister = mode === 'register';
  const emailLabel =
    mode === 'club' ? 'KULÜP ADMIN E-POSTA' : mode === 'super' ? 'SÜPER ADMIN E-POSTA' : 'E-POSTA';
  const emailPlaceholder =
    mode === 'club'
      ? 'kulup@club.yeditepe.edu.tr'
      : mode === 'super'
      ? 'admin@yeditepe.edu.tr'
      : 'isim@std.yeditepe.edu.tr';
  const submitLabel = loading
    ? 'Yükleniyor…'
    : mode === 'club'
    ? 'Kulüp Paneline Giriş'
    : isRegister
    ? 'Hesabı oluştur ve AI rehberi al'
    : 'Giriş Yap';

  const labelStyle: React.CSSProperties = {
    font: '700 12px/1 var(--font-body)',
    letterSpacing: '0.06em',
    color: 'var(--text-secondary)',
    display: 'block',
    marginBottom: 8,
  };

  return (
    <div className="auth-bg">
      <div className="auth-card" style={{ maxWidth: isRegister && step === 2 ? 640 : undefined }}>
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 16,
              background: 'var(--yeditepe-blue)',
              display: 'grid',
              placeItems: 'center',
              color: 'white',
              fontWeight: 800,
              fontSize: 24,
              letterSpacing: '-0.04em',
              margin: '0 auto 16px',
              boxShadow: 'var(--shadow-brand)',
            }}
          >
            cH
          </div>
          <h1 style={{ font: '800 28px/1.1 var(--font-display)', letterSpacing: '-0.025em', margin: '0 0 6px' }}>
            CampusHub
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, margin: 0 }}>
            Yeditepe Üniversitesi yönetici paneli
          </p>
        </div>

        {!isRegister && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 1fr',
              gap: 6,
              background: 'var(--bg-subtle)',
              padding: 4,
              borderRadius: 12,
              marginBottom: 24,
            }}
          >
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => selectTab(t.id)}
                style={{
                  padding: '10px 8px',
                  border: 'none',
                  borderRadius: 8,
                  font: '700 12px/1 var(--font-body)',
                  cursor: 'pointer',
                  background: tab === t.id ? 'var(--yeditepe-blue)' : 'transparent',
                  color: tab === t.id ? 'white' : 'var(--text-secondary)',
                  transition: 'background .12s',
                }}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        {isRegister && (
          <div style={{ marginBottom: 20 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 8,
              }}
            >
              <span style={{ font: '800 12px/1 var(--font-body)', letterSpacing: '0.06em', color: 'var(--text-tertiary)' }}>
                ADIM {step} / 3
              </span>
              <button
                type="button"
                onClick={exitRegister}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  fontSize: 13,
                  fontWeight: 700,
                }}
              >
                ← Girişe dön
              </button>
            </div>
            <div style={{ height: 4, background: 'var(--bg-muted)', borderRadius: 999 }}>
              <div
                style={{
                  height: 4,
                  width: `${(step / 3) * 100}%`,
                  background: 'var(--yeditepe-blue)',
                  borderRadius: 999,
                  transition: 'width .2s',
                }}
              />
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* LOGIN */}
          {!isRegister && (
            <>
              <div>
                <label style={labelStyle}>{emailLabel}</label>
                <input
                  className="input"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={emailPlaceholder}
                  required
                />
              </div>
              <div>
                <label style={labelStyle}>ŞİFRE</label>
                <div style={{ position: 'relative' }}>
                  <input
                    className="input"
                    type={showPw ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    minLength={6}
                    style={{ paddingRight: 44 }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    style={{
                      position: 'absolute',
                      right: 10,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: 'var(--text-tertiary)',
                      padding: 6,
                      display: 'flex',
                    }}
                  >
                    {showPw ? <EyeOff /> : <Eye />}
                  </button>
                </div>
              </div>
            </>
          )}

          {/* REGISTER STEP 1 */}
          {isRegister && step === 1 && (
            <>
              <div>
                <label style={labelStyle}>AD SOYAD</label>
                <input
                  className="input"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Zeynep Aydın"
                />
              </div>
              <div>
                <label style={labelStyle}>{emailLabel}</label>
                <input
                  className="input"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={emailPlaceholder}
                />
              </div>
              <div>
                <label style={labelStyle}>ŞİFRE</label>
                <div style={{ position: 'relative' }}>
                  <input
                    className="input"
                    type={showPw ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="En az 6 karakter"
                    minLength={6}
                    style={{ paddingRight: 44 }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    style={{
                      position: 'absolute',
                      right: 10,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: 'var(--text-tertiary)',
                      padding: 6,
                      display: 'flex',
                    }}
                  >
                    {showPw ? <EyeOff /> : <Eye />}
                  </button>
                </div>
              </div>
            </>
          )}

          {/* REGISTER STEP 2 */}
          {isRegister && step === 2 && (
            <div>
              <h2 style={{ font: '800 22px/1.2 var(--font-display)', letterSpacing: '-0.02em', margin: '0 0 4px' }}>
                İlgi alanların?
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: 13, margin: '0 0 16px' }}>
                AI sana özel kulüp ve etkinlik önerileri için en az 3 etiket seç.
              </p>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  fontSize: 12,
                  fontWeight: 700,
                  color: 'var(--text-secondary)',
                  marginBottom: 12,
                }}
              >
                {picked.length} seçildi {picked.length < 3 ? '(en az 3)' : '✓'}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxHeight: 360, overflowY: 'auto', paddingRight: 4 }}>
                {INTEREST_CATEGORIES.map((cat) => (
                  <div key={cat.title}>
                    <div
                      style={{
                        font: '800 11px/1 var(--font-body)',
                        letterSpacing: '0.05em',
                        color: 'var(--text-secondary)',
                        marginBottom: 8,
                      }}
                    >
                      {cat.title.toUpperCase()}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {cat.tags.map((t) => {
                        const active = picked.includes(t);
                        return (
                          <button
                            key={t}
                            type="button"
                            onClick={() => togglePick(t)}
                            style={{
                              padding: '8px 12px',
                              borderRadius: 999,
                              border: `1.5px solid ${active ? 'var(--yeditepe-blue)' : 'var(--border)'}`,
                              background: active ? 'var(--yeditepe-blue)' : 'var(--bg-subtle)',
                              color: active ? 'white' : 'var(--text)',
                              font: '700 12px/1 var(--font-body)',
                              cursor: 'pointer',
                              transition: 'background .12s',
                            }}
                          >
                            {active ? '✓ ' : ''}
                            {t}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* REGISTER STEP 3 */}
          {isRegister && step === 3 && (
            <>
              <div>
                <h2 style={{ font: '800 22px/1.2 var(--font-display)', letterSpacing: '-0.02em', margin: '0 0 4px' }}>
                  Biraz da kendini anlat
                </h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: 13, margin: '0 0 16px' }}>
                  Hangi diller, projeler, hobiler veya hedeflerin var? AI rehberini kişiselleştirmek için kullanılacak (opsiyonel).
                </p>
              </div>
              <div>
                <label style={labelStyle}>KENDİNDEN BAHSET (OPSİYONEL)</label>
                <textarea
                  className="input"
                  value={detail}
                  onChange={(e) => setDetail(e.target.value)}
                  placeholder={'Örn: 2. sınıf bilgisayar mühendisliği öğrencisiyim, React ve Python ile projeler yapıyorum, vakit buldukça basketbol oynuyorum, kısa film çekmeye merak duyuyorum...'}
                  maxLength={2000}
                  style={{
                    minHeight: 140,
                    resize: 'vertical',
                    paddingTop: 12,
                    paddingBottom: 12,
                    lineHeight: 1.5,
                  }}
                />
                <div style={{ textAlign: 'right', fontSize: 11, color: 'var(--text-tertiary)', marginTop: 4 }}>
                  {detail.length} / 2000
                </div>
              </div>

              <div
                style={{
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--border)',
                  borderRadius: 14,
                  padding: 14,
                }}
              >
                <div style={{ font: '800 11px/1 var(--font-body)', letterSpacing: '0.05em', color: 'var(--text-secondary)', marginBottom: 10 }}>
                  SEÇTİĞİN İLGİ ALANLARI
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {picked.map((t) => (
                    <span
                      key={t}
                      style={{
                        padding: '6px 10px',
                        borderRadius: 999,
                        background: 'var(--bg-muted)',
                        font: '700 12px/1 var(--font-body)',
                        color: 'var(--text)',
                      }}
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </>
          )}

          {error && (
            <div
              style={{
                background: 'color-mix(in oklab, var(--danger) 10%, transparent)',
                color: 'var(--danger)',
                padding: '10px 12px',
                borderRadius: 10,
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              {error}
            </div>
          )}

          {/* Step navigation */}
          {isRegister && step === 1 && (
            <button
              type="button"
              onClick={goNextFromBasics}
              className="wbtn primary"
              style={{
                padding: '14px 20px',
                borderRadius: 12,
                fontSize: 14,
                fontWeight: 700,
                justifyContent: 'center',
                marginTop: 4,
                boxShadow: 'var(--shadow-brand)',
              }}
            >
              Devam
            </button>
          )}

          {isRegister && step === 2 && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 4 }}>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="wbtn"
                style={{
                  padding: '14px 20px',
                  borderRadius: 12,
                  fontSize: 14,
                  fontWeight: 700,
                  justifyContent: 'center',
                  background: 'var(--bg-muted)',
                  color: 'var(--text)',
                  border: '1px solid var(--border)',
                }}
              >
                Geri
              </button>
              <button
                type="button"
                onClick={goNextFromInterests}
                className="wbtn primary"
                style={{
                  padding: '14px 20px',
                  borderRadius: 12,
                  fontSize: 14,
                  fontWeight: 700,
                  justifyContent: 'center',
                  boxShadow: 'var(--shadow-brand)',
                }}
              >
                Devam
              </button>
            </div>
          )}

          {isRegister && step === 3 && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 8, marginTop: 4 }}>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="wbtn"
                style={{
                  padding: '14px 20px',
                  borderRadius: 12,
                  fontSize: 14,
                  fontWeight: 700,
                  justifyContent: 'center',
                  background: 'var(--bg-muted)',
                  color: 'var(--text)',
                  border: '1px solid var(--border)',
                }}
              >
                Geri
              </button>
              <button
                type="submit"
                disabled={loading}
                className="wbtn primary"
                style={{
                  padding: '14px 20px',
                  borderRadius: 12,
                  fontSize: 14,
                  fontWeight: 700,
                  justifyContent: 'center',
                  boxShadow: 'var(--shadow-brand)',
                }}
              >
                {submitLabel}
              </button>
            </div>
          )}

          {!isRegister && (
            <>
              <button
                type="submit"
                disabled={loading}
                className="wbtn primary"
                style={{
                  padding: '14px 20px',
                  borderRadius: 12,
                  fontSize: 14,
                  fontWeight: 700,
                  justifyContent: 'center',
                  marginTop: 4,
                  boxShadow: 'var(--shadow-brand)',
                }}
              >
                {submitLabel}
              </button>

              <button
                type="button"
                onClick={enterRegister}
                className="wbtn"
                style={{
                  padding: '14px 20px',
                  borderRadius: 12,
                  fontSize: 14,
                  fontWeight: 700,
                  justifyContent: 'center',
                  background: '#0F1729',
                  color: 'white',
                  border: '1px solid #0F1729',
                  boxShadow: '0 4px 14px rgba(15, 23, 41, 0.18)',
                }}
              >
                Kayıt Ol
              </button>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
