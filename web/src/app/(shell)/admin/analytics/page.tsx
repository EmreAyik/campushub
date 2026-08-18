'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import Topbar from '@/components/shell/Topbar';
import { Panel, PanelHeader } from '@/components/ui/Panel';
import { Stat } from '@/components/ui/Stat';
import { Wbtn } from '@/components/ui/Wbtn';
import { Download, Sparkles } from '@/components/shell/icons';
import { format } from 'date-fns';

type Overview = { totalClubs: number; totalStudents: number; totalEvents: number; totalMemberships: number };
type ClubRow = { id: string; name: string; category: string; memberCount: number; eventCount: number };
type CategoryRow = { category: string; clubCount: string };

export default function AdminAnalyticsPage() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [clubs, setClubs] = useState<ClubRow[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);

  useEffect(() => {
    Promise.all([
      api.get('/dashboard/overview').then((r) => r.data),
      api.get('/dashboard/clubs').then((r) => r.data),
      api.get('/dashboard/categories').then((r) => r.data),
    ]).then(([o, c, cat]) => {
      setOverview(o);
      setClubs(c);
      setCategories(cat);
    });
  }, []);

  const topClubs = [...clubs].sort((a, b) => b.memberCount - a.memberCount).slice(0, 8);
  const topMembers = topClubs[0]?.memberCount ?? 1;
  const totalMembers = clubs.reduce((n, c) => n + c.memberCount, 0);

  const catColors = ['#0B3D91', '#A78BFA', '#2DD4BF', '#FF7AB6', '#FFCB3D', '#C6F24E', '#FF5B5B', '#1E5FD6'];
  const maxCat = Math.max(...categories.map((c) => Number(c.clubCount)), 1);

  const downloadReport = () => {
    const sections: string[][] = [];
    sections.push(['CampusHub Üniversite Raporu']);
    sections.push([`Tarih: ${new Date().toLocaleDateString('tr-TR')}`]);
    sections.push([]);
    sections.push(['GENEL METRİKLER']);
    sections.push(['Toplam öğrenci', String(overview?.totalStudents ?? 0)]);
    sections.push(['Toplam kulüp', String(overview?.totalClubs ?? 0)]);
    sections.push(['Toplam etkinlik', String(overview?.totalEvents ?? 0)]);
    sections.push(['Toplam üyelik', String(totalMembers)]);
    sections.push(['Ort. üye/kulüp', String(clubs.length ? Math.round(totalMembers / clubs.length) : 0)]);
    sections.push([]);
    sections.push(['KATEGORİ DAĞILIMI']);
    sections.push(['Kategori', 'Kulüp sayısı']);
    categories.forEach((c) => sections.push([c.category, String(c.clubCount)]));
    sections.push([]);
    sections.push(['KULÜP PERFORMANSI']);
    sections.push(['Kulüp', 'Kategori', 'Üye', 'Etkinlik']);
    clubs.forEach((c) => sections.push([c.name, c.category, String(c.memberCount), String(c.eventCount)]));

    const csv = sections.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `universite-raporu-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <Topbar
        title="Üniversite Raporu"
        actions={
          <Wbtn size="sm" onClick={downloadReport}>
            <Download /> Raporu indir
          </Wbtn>
        }
      />
      <div className="content">
        {/* AI insight banner */}
        <div
          style={{
            background: 'linear-gradient(135deg, #A78BFA 0%, #FF7AB6 100%)',
            borderRadius: 20,
            padding: 24,
            color: 'white',
            marginBottom: 24,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: 'rgba(255,255,255,0.2)',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <Sparkles />
            </div>
            <div style={{ font: '700 12px/1 var(--font-body)', letterSpacing: '0.08em', textTransform: 'uppercase', opacity: 0.85 }}>
              AI öngörü · Bahar 2026
            </div>
          </div>
          <h2 style={{ font: '800 22px/1.3 var(--font-display)', letterSpacing: '-0.02em', margin: 0 }}>
            {totalMembers} toplam üyelik, {categories.length} farklı kategoride dağılmış durumda. En büyük kategori {categories[0]?.category ?? '—'} ile öne çıkıyor.
          </h2>
        </div>

        <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: 24 }}>
          <Stat primary label="Toplam öğrenci" value={overview?.totalStudents ?? 0} delta="Aktif" />
          <Stat label="Toplam üyelik" value={totalMembers} delta="Kulüp katılımları" />
          <Stat label="Toplam etkinlik" value={overview?.totalEvents ?? 0} delta="Bu dönem" />
          <Stat
            label="Ort. üye/kulüp"
            value={clubs.length ? Math.round(totalMembers / clubs.length) : 0}
            delta="Büyüklük"
          />
        </div>

        <div className="grid gap-4" style={{ gridTemplateColumns: '1fr 1fr', marginBottom: 16 }}>
          <Panel>
            <PanelHeader title="En büyük kulüpler" subtitle="Üye sayısı sıralaması" />
            {topClubs.length === 0 ? (
              <div style={{ color: 'var(--text-tertiary)', fontSize: 13, padding: '12px 0' }}>Kayıt yok.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {topClubs.map((c, i) => {
                  const pct = (c.memberCount / topMembers) * 100;
                  return (
                    <div key={c.id}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div
                            style={{
                              width: 18,
                              height: 18,
                              borderRadius: 4,
                              background: catColors[i % catColors.length],
                            }}
                          />
                          <div style={{ fontSize: 13, fontWeight: 700 }}>{c.name}</div>
                        </div>
                        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>
                          {c.memberCount} üye
                        </div>
                      </div>
                      <div style={{ height: 8, background: 'var(--bg-muted)', borderRadius: 999, overflow: 'hidden' }}>
                        <div
                          style={{
                            width: `${pct}%`,
                            height: '100%',
                            background: catColors[i % catColors.length],
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Panel>

          <Panel>
            <PanelHeader title="Kategori dağılımı" subtitle="Kulüp adedine göre" />
            {categories.length === 0 ? (
              <div style={{ color: 'var(--text-tertiary)', fontSize: 13, padding: '12px 0' }}>Kayıt yok.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {categories.map((c, i) => {
                  const v = Number(c.clubCount);
                  const pct = (v / maxCat) * 100;
                  return (
                    <div key={c.category}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 700 }}>
                          <div
                            style={{
                              width: 12,
                              height: 12,
                              borderRadius: 4,
                              background: catColors[i % catColors.length],
                            }}
                          />
                          {c.category}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-tertiary)', fontWeight: 700 }}>{v} kulüp</div>
                      </div>
                      <div style={{ height: 8, background: 'var(--bg-muted)', borderRadius: 999, overflow: 'hidden' }}>
                        <div
                          style={{
                            width: `${pct}%`,
                            height: '100%',
                            background: catColors[i % catColors.length],
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Panel>
        </div>

        <Panel>
          <PanelHeader title="Kulüp performans tablosu" subtitle="Üye & etkinlik metrikleri" />
          <table className="table">
            <thead>
              <tr>
                <th>Kulüp</th>
                <th>Kategori</th>
                <th style={{ textAlign: 'right' }}>Üye</th>
                <th style={{ textAlign: 'right' }}>Etkinlik</th>
              </tr>
            </thead>
            <tbody>
              {clubs.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', padding: 32, color: 'var(--text-tertiary)' }}>
                    Kulüp yok.
                  </td>
                </tr>
              ) : (
                clubs.map((c) => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 700 }}>{c.name}</td>
                    <td style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>{c.category}</td>
                    <td style={{ textAlign: 'right', fontWeight: 700 }}>{c.memberCount}</td>
                    <td style={{ textAlign: 'right', fontWeight: 700 }}>{c.eventCount}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </Panel>
      </div>
    </>
  );
}
