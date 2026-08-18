import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToMany,
} from 'typeorm';
import { ClubMembership } from './club-membership.entity';
import { EventRegistration } from './event-registration.entity';
import { UserBadge } from './user-badge.entity';
import { Comment } from './comment.entity';

export enum UserRole {
  STUDENT = 'STUDENT',
  CLUB_ADMIN = 'CLUB_ADMIN',
  SUPER_ADMIN = 'SUPER_ADMIN',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column({ select: false })
  passwordHash: string;

  @Column()
  fullName: string;

  @Column({ type: 'enum', enum: UserRole, default: UserRole.STUDENT })
  role: UserRole;

  @Column({ nullable: true })
  profilePhoto: string;

  @Column({ default: 0 })
  points: number;

  @Column({ type: 'simple-array', nullable: true })
  interests: string[];

  @Column({ type: 'text', nullable: true })
  interestsDetail: string;

  @Column({ type: 'jsonb', nullable: true })
  aiGuide: any;

  @Column({ type: 'timestamp', nullable: true })
  aiGuideGeneratedAt: Date;

  @Column({ default: false })
  onboardingCompleted: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @OneToMany(() => ClubMembership, (m) => m.user)
  memberships: ClubMembership[];

  @OneToMany(() => EventRegistration, (r) => r.user)
  eventRegistrations: EventRegistration[];

  @OneToMany(() => UserBadge, (ub) => ub.user)
  userBadges: UserBadge[];

  @OneToMany(() => Comment, (c) => c.user)
  comments: Comment[];
}
