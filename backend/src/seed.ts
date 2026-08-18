import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User, UserRole } from './entities/user.entity';
import { Club, MembershipType } from './entities/club.entity';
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

async function seed() {
  await AppDataSource.initialize();
  console.log('Database connected. Seeding...');

  await AppDataSource.query(`
    TRUNCATE TABLE
      user_badges, comments, event_registrations, club_messages,
      club_roles, moderation_logs, ai_recommendations, photos,
      announcements, events, club_memberships, clubs, users
    RESTART IDENTITY CASCADE
  `);
  console.log('Database cleared.');

  const hash = await bcrypt.hash('password123', 10);

  const userRepo = AppDataSource.getRepository(User);
  const clubRepo = AppDataSource.getRepository(Club);

  const superAdmin = userRepo.create({
    email: 'admin@yeditepe.edu.tr',
    passwordHash: hash,
    fullName: 'Süper Admin',
    role: UserRole.SUPER_ADMIN,
  });
  await userRepo.save(superAdmin);
  console.log('Super admin: admin@yeditepe.edu.tr / password123');

  const student = userRepo.create({
    email: 'ogrenci@std.yeditepe.edu.tr',
    passwordHash: hash,
    fullName: 'Örnek Öğrenci',
    role: UserRole.STUDENT,
    points: 0,
  });
  await userRepo.save(student);
  console.log('Student: ogrenci@std.yeditepe.edu.tr / password123');

  const robotik = clubRepo.create({
    name: 'Robotik Kulübü',
    category: 'Teknoloji',
    description:
      'Yeditepe Üniversitesi Robotik Kulübü; robotik, otomasyon ve gömülü sistemler üzerine projeler üreten bir öğrenci topluluğudur.',
    membershipType: MembershipType.OPEN,
    foundedYear: 2018,
    adminEmail: 'robotik@club.yeditepe.edu.tr',
    adminPasswordHash: hash,
    isActive: true,
  });
  await clubRepo.save(robotik);
  console.log('Club admin: robotik@club.yeditepe.edu.tr / password123 (Robotik Kulübü)');

  console.log('\nSeed completed successfully!');
  await AppDataSource.destroy();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
