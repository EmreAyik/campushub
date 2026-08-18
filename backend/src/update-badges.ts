/**
 * Bu script mevcut veritabanındaki eski rozetleri siler ve
 * yeni etkinlik tabanlı 3 rozeti ekler. Diğer veriler (kullanıcılar,
 * etkinlikler, kulüpler vb.) etkilenmez.
 *
 * Çalıştırmak için:
 *   npx ts-node src/update-badges.ts
 */

import { DataSource } from 'typeorm';
import { Badge } from './entities/badge.entity';
import { UserBadge } from './entities/user-badge.entity';
import 'dotenv/config';

const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME || 'campushub',
  entities: [__dirname + '/entities/*.entity{.ts,.js}'],
  synchronize: true,
});

async function updateBadges() {
  await AppDataSource.initialize();
  console.log('Veritabanına bağlanıldı.');

  const badgeRepo = AppDataSource.getRepository(Badge);
  const ubRepo = AppDataSource.getRepository(UserBadge);

  // Önce mevcut user_badges ve badges temizle
  await ubRepo.delete({});
  console.log('Eski kullanıcı rozetleri silindi.');

  await badgeRepo.delete({});
  console.log('Eski rozetler silindi.');

  // Yeni etkinlik tabanlı rozetleri ekle
  const newBadges = await badgeRepo.save([
    badgeRepo.create({
      name: 'İlk Adım',
      description: 'İlk etkinliğine katıldın!',
      iconUrl: '/rozet1.jpg',
      requiredPoints: 0,
      requiredEventCount: 1,
    }),
    badgeRepo.create({
      name: 'Etkinlik Sever',
      description: '5 etkinliğe katıldın!',
      iconUrl: '/rozet5.jpg',
      requiredPoints: 0,
      requiredEventCount: 5,
    }),
    badgeRepo.create({
      name: 'Kampüs Yıldızı',
      description: '10 etkinliğe katıldın!',
      iconUrl: '/rozet10.jpg',
      requiredPoints: 0,
      requiredEventCount: 10,
    }),
  ]);

  console.log(`✅ ${newBadges.length} yeni rozet eklendi:`);
  newBadges.forEach((b) =>
    console.log(`   - ${b.name} (${b.requiredEventCount} etkinlik) → ${b.iconUrl}`)
  );

  await AppDataSource.destroy();
  console.log('\nTamamlandı! Artık etkinliklere katılarak rozet kazanabilirsin.');
}

updateBadges().catch((err) => {
  console.error('Hata:', err);
  process.exit(1);
});
