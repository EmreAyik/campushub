import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { AIRecommendation } from '../entities/ai-recommendation.entity';
import { ClubMembership, MembershipStatus } from '../entities/club-membership.entity';
import { Club } from '../entities/club.entity';
import { User } from '../entities/user.entity';
import { Event } from '../entities/event.entity';

type GuideClub = { id: string; name: string; category: string; reason: string; matchScore: number };
type GuideAction = { step: number; title: string; description: string; clubId?: string };
type GuideEvent = { id: string; title: string; clubName: string; date: string; reason: string };

export type AIGuide = {
  summary: string;
  primaryFocus: string[];
  suggestedClubs: GuideClub[];
  actionPlan: GuideAction[];
  events: GuideEvent[];
  tips: string[];
  generatedAt: string;
};

@Injectable()
export class AIRecommendationService {
  constructor(
    @InjectRepository(AIRecommendation) private recRepo: Repository<AIRecommendation>,
    @InjectRepository(ClubMembership) private memRepo: Repository<ClubMembership>,
    @InjectRepository(Club) private clubRepo: Repository<Club>,
    @InjectRepository(User) private userRepo: Repository<User>,
    @InjectRepository(Event) private eventRepo: Repository<Event>,
    private config: ConfigService,
  ) {}

  async getRecommendations(userId: string) {
    const memberships = await this.memRepo.find({
      where: { userId, status: MembershipStatus.ACTIVE },
      relations: ['club'],
    });
    const memberClubIds = memberships.map((m) => m.clubId);
    const memberClubNames = memberships.map((m) => m.club.name);

    const allClubs = await this.clubRepo.find({ where: { isActive: true } });
    const availableClubs = allClubs.filter((c) => !memberClubIds.includes(c.id));

    if (!availableClubs.length) return { recommendations: [], message: 'Already member of all clubs' };

    const user = await this.userRepo.findOne({ where: { id: userId } });
    const interests = user?.interests ?? [];

    const apiKey = this.config.get<string>('GEMINI_API_KEY');
    if (!apiKey || apiKey === 'your-gemini-api-key-here') {
      return this.fallbackRecommendation(userId, memberships, availableClubs, interests);
    }

    try {
      const prompt = `Bir üniversite öğrencisinin ilgi alanları: ${interests.join(', ') || 'belirtilmedi'}.
Şu an üye olduğu kulüpler: ${memberClubNames.join(', ') || 'henüz yok'}.
Aşağıdaki kulüplerden hangilerine katılması gerektiğini ve neden olduğunu (1-2 cümle) öner:
${availableClubs.map((c) => `- ${c.name} (${c.category}): ${c.description ?? ''}`).join('\n')}
Yanıtı şu JSON formatında ver: [{"clubId": "...", "reason": "..."}]`;

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        },
      );

      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const jsonMatch = text.match(/\[[\s\S]*\]/);
      let recommendations: any[] = [];
      if (jsonMatch) recommendations = JSON.parse(jsonMatch[0]);

      const result = recommendations
        .map((r: any) => {
          const club = availableClubs.find((c) => c.id === r.clubId || c.name === r.clubName);
          return club ? { club, reason: r.reason, score: 0.9 } : null;
        })
        .filter(Boolean) as { club: Club; reason: string; score: number }[];

      try {
        await this.recRepo.save(this.recRepo.create({
          userId,
          recommendedClubIds: result.map((r) => r.club.id),
          apiProvider: 'gemini',
        }));
      } catch {}

      return { recommendations: result };
    } catch {
      return this.fallbackRecommendation(userId, memberships, availableClubs, interests);
    }
  }

  private async fallbackRecommendation(
    userId: string,
    memberships: ClubMembership[],
    availableClubs: Club[],
    interests: string[] = [],
  ) {
    const memberCategories = new Set(memberships.map((m) => m.club.category));
    const lowerInterests = interests.map((i) => i.toLocaleLowerCase('tr-TR'));

    const scored = availableClubs.map((club) => {
      const blob = `${club.name} ${club.category} ${club.description ?? ''}`.toLocaleLowerCase('tr-TR');
      const matchedInterests = lowerInterests.filter((i) => i && blob.includes(i));
      const interestScore = matchedInterests.length * 2;
      const categoryScore = memberCategories.has(club.category) ? 2 : 0;
      const score = interestScore + categoryScore + 1;

      let reason: string;
      if (matchedInterests.length > 0) {
        reason = `İlgi alanlarınla (${matchedInterests.slice(0, 2).join(', ')}) örtüşüyor.`;
      } else if (memberCategories.has(club.category)) {
        reason = `${club.category} kategorisindeki kulüplerine benzer.`;
      } else {
        reason = 'Yeni bir alan keşfetmek için harika bir fırsat!';
      }

      return { club, reason, score: Math.min(score / 8, 1) };
    });

    scored.sort((a, b) => b.score - a.score);
    const top = scored.slice(0, 5);

    try {
      await this.recRepo.save(this.recRepo.create({
        userId,
        recommendedClubIds: top.map((t) => t.club.id),
        apiProvider: 'fallback',
      }));
    } catch {}

    return { recommendations: top };
  }

  async generateGuide(userId: string, opts?: { interests?: string[]; interestsDetail?: string }): Promise<AIGuide> {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    if (opts?.interests) user.interests = opts.interests;
    if (opts?.interestsDetail !== undefined) user.interestsDetail = opts.interestsDetail;
    if (opts?.interests || opts?.interestsDetail !== undefined) {
      await this.userRepo.save(user);
    }

    const interests = user.interests ?? [];
    const interestsDetail = user.interestsDetail ?? '';

    const allClubs = await this.clubRepo.find({ where: { isActive: true } });
    const upcoming = await this.eventRepo.find({
      where: { date: MoreThan(new Date()) },
      relations: ['club'],
      order: { date: 'ASC' },
      take: 30,
    });

    const apiKey = this.config.get<string>('GEMINI_API_KEY');
    let guide: AIGuide;

    if (apiKey && apiKey !== 'your-gemini-api-key-here' && allClubs.length > 0) {
      try {
        guide = await this.callGeminiGuide({ user, interests, interestsDetail, allClubs, upcoming, apiKey });
      } catch {
        guide = this.fallbackGuide({ user, interests, interestsDetail, allClubs, upcoming });
      }
    } else {
      guide = this.fallbackGuide({ user, interests, interestsDetail, allClubs, upcoming });
    }

    user.aiGuide = guide;
    user.aiGuideGeneratedAt = new Date();
    await this.userRepo.save(user);

    return guide;
  }

  async getGuide(userId: string): Promise<AIGuide | null> {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    return user?.aiGuide ?? null;
  }

  private async callGeminiGuide(args: {
    user: User;
    interests: string[];
    interestsDetail: string;
    allClubs: Club[];
    upcoming: Event[];
    apiKey: string;
  }): Promise<AIGuide> {
    const { user, interests, interestsDetail, allClubs, upcoming, apiKey } = args;

    const clubList = allClubs
      .map((c) => `id:${c.id} | ${c.name} (${c.category}) — ${c.description ?? ''}`)
      .join('\n');

    const eventList = upcoming
      .slice(0, 15)
      .map((e) => `id:${e.id} | ${e.title} (${e.club?.name ?? ''}) — ${e.date.toISOString()}`)
      .join('\n');

    const prompt = `Sen bir üniversite kampüs yaşam koçusun. Yeditepe Üniversitesi öğrencisi için kişiselleştirilmiş bir kulüp & etkinlik rehberi hazırla.

ÖĞRENCİ:
- Ad: ${user.fullName}
- İlgi alanları: ${interests.join(', ') || 'belirtilmedi'}
- Kendi anlatımı: ${interestsDetail || 'yok'}

MEVCUT KULÜPLER:
${clubList}

YAKLAŞAN ETKİNLİKLER:
${eventList || 'şu an etkinlik yok'}

Bu öğrenci için sadece şu JSON yapısında bir rehber döndür (başka açıklama yapma, sadece JSON):
{
  "summary": "Öğrenciye 2-3 cümlelik kişisel bir karşılama / profil özeti (Türkçe, sıcak, sen dili).",
  "primaryFocus": ["en güçlü 2-4 ilgi temaları"],
  "suggestedClubs": [
    { "clubId": "yukarıdaki listeden id", "reason": "neden bu öğrenciye uygun (1-2 cümle)", "matchScore": 0.0-1.0 arası }
  ],
  "actionPlan": [
    { "step": 1, "title": "kısa eylem başlığı", "description": "1 cümle açıklama", "clubId": "opsiyonel" }
  ],
  "events": [
    { "eventId": "id", "reason": "neden gitmeli (1 cümle)" }
  ],
  "tips": ["öğrenciye 3-5 pratik ipucu, kampüs yaşamı, networking, kişisel gelişim"]
}

Önemli: suggestedClubs en fazla 5, actionPlan 3-5 adım, events en fazla 3, tips 3-5 madde olsun. Sadece yukarıdaki listede olan id'leri kullan.`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.7, responseMimeType: 'application/json' },
        }),
      },
    );

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) throw new Error('No JSON in response');
    const parsed = JSON.parse(match[0]);

    const suggestedClubs: GuideClub[] = (parsed.suggestedClubs ?? [])
      .map((s: any) => {
        const club = allClubs.find((c) => c.id === s.clubId);
        return club
          ? {
              id: club.id,
              name: club.name,
              category: club.category,
              reason: s.reason ?? '',
              matchScore: typeof s.matchScore === 'number' ? Math.max(0, Math.min(1, s.matchScore)) : 0.7,
            }
          : null;
      })
      .filter(Boolean)
      .slice(0, 5);

    const eventsResolved: GuideEvent[] = (parsed.events ?? [])
      .map((e: any) => {
        const ev = upcoming.find((u) => u.id === e.eventId);
        return ev
          ? {
              id: ev.id,
              title: ev.title,
              clubName: ev.club?.name ?? '',
              date: ev.date.toISOString(),
              reason: e.reason ?? '',
            }
          : null;
      })
      .filter(Boolean)
      .slice(0, 3);

    const actionPlan: GuideAction[] = (parsed.actionPlan ?? [])
      .map((a: any, i: number) => ({
        step: typeof a.step === 'number' ? a.step : i + 1,
        title: String(a.title ?? '').slice(0, 80),
        description: String(a.description ?? '').slice(0, 240),
        clubId: a.clubId && allClubs.find((c) => c.id === a.clubId) ? a.clubId : undefined,
      }))
      .slice(0, 5);

    return {
      summary: String(parsed.summary ?? '').slice(0, 400),
      primaryFocus: Array.isArray(parsed.primaryFocus) ? parsed.primaryFocus.slice(0, 4) : [],
      suggestedClubs,
      actionPlan,
      events: eventsResolved,
      tips: Array.isArray(parsed.tips) ? parsed.tips.slice(0, 5) : [],
      generatedAt: new Date().toISOString(),
    };
  }

  private fallbackGuide(args: {
    user: User;
    interests: string[];
    interestsDetail: string;
    allClubs: Club[];
    upcoming: Event[];
  }): AIGuide {
    const { user, interests, allClubs, upcoming } = args;
    const lowerInterests = interests.map((i) => i.toLocaleLowerCase('tr-TR'));

    const scored = allClubs
      .map((club) => {
        const blob = `${club.name} ${club.category} ${club.description ?? ''}`.toLocaleLowerCase('tr-TR');
        const matched = lowerInterests.filter((i) => i && blob.includes(i));
        const score = matched.length * 2 + (matched.length > 0 ? 1 : 0);
        return { club, matched, score };
      })
      .filter((s) => s.score > 0)
      .sort((a, b) => b.score - a.score);

    const topPicks = (scored.length ? scored : allClubs.map((club) => ({ club, matched: [] as string[], score: 1 }))).slice(0, 5);

    const suggestedClubs: GuideClub[] = topPicks.map((s) => ({
      id: s.club.id,
      name: s.club.name,
      category: s.club.category,
      reason:
        s.matched.length > 0
          ? `İlgi alanlarınla (${s.matched.slice(0, 2).join(', ')}) örtüşüyor.`
          : `${s.club.category} alanında yeni şeyler keşfedebilirsin.`,
      matchScore: Math.min(s.score / 6, 1),
    }));

    const focus = interests.slice(0, 4);
    const summary = focus.length
      ? `Merhaba ${user.fullName.split(' ')[0]}! ${focus.slice(0, 2).join(' ve ')} alanlarına meraklı bir profilin var. Sana göre kulüpleri ve ilk adımları derledim.`
      : `Merhaba ${user.fullName.split(' ')[0]}! Henüz ilgi alanı seçmediğin için sana farklı kategorilerden öneriler hazırladım.`;

    const actionPlan: GuideAction[] = [];
    if (suggestedClubs[0]) {
      actionPlan.push({
        step: 1,
        title: `${suggestedClubs[0].name} kulübünü incele`,
        description: 'Detay sayfasından duyurularına ve etkinliklerine göz at, üyelik talebi gönder.',
        clubId: suggestedClubs[0].id,
      });
    }
    actionPlan.push({
      step: actionPlan.length + 1,
      title: 'Yaklaşan etkinliklere bak',
      description: 'Etkinlikler sekmesinden bu hafta katılabileceğin etkinlikleri keşfet.',
    });
    if (suggestedClubs[1]) {
      actionPlan.push({
        step: actionPlan.length + 1,
        title: `${suggestedClubs[1].name} ile ikinci bir alanda da kendini geliştir`,
        description: 'Birden fazla kulüpte aktif olmak hem networking hem rozet kazanmak için harika.',
        clubId: suggestedClubs[1].id,
      });
    }
    actionPlan.push({
      step: actionPlan.length + 1,
      title: 'Profilini tamamla',
      description: 'Profil fotoğrafı ekle, ilk yorumlarını yap; rozet kazanmaya başlarsın.',
    });

    const events: GuideEvent[] = upcoming.slice(0, 3).map((e) => ({
      id: e.id,
      title: e.title,
      clubName: e.club?.name ?? '',
      date: e.date.toISOString(),
      reason: 'Yakın tarihli, üniversite hayatına hızlı dahil olmak için iyi bir başlangıç.',
    }));

    const tips = [
      'İlk hafta 1-2 kulübün açık etkinliğine katıl, kimseyi tanımak için bekleme.',
      'Duyurulara yorum yapmak ve etkinliklere katılmak puan kazandırır, rozet açar.',
      'İlgi alanlarını profilinden istediğin zaman güncelleyebilirsin — AI rehberin de yenilenir.',
    ];

    return {
      summary,
      primaryFocus: focus,
      suggestedClubs,
      actionPlan,
      events,
      tips,
      generatedAt: new Date().toISOString(),
    };
  }
}
