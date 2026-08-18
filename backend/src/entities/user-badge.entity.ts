import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';
import { Badge } from './badge.entity';

@Entity('user_badges')
export class UserBadge {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @Column()
  badgeId: string;

  @CreateDateColumn()
  awardedAt: Date;

  @ManyToOne(() => User, (u) => u.userBadges)
  @JoinColumn({ name: 'userId' })
  user: User;

  @ManyToOne(() => Badge, (b) => b.userBadges)
  @JoinColumn({ name: 'badgeId' })
  badge: Badge;
}
