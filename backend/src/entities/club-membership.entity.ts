import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';
import { Club } from './club.entity';

export enum MembershipStatus {
  PENDING = 'PENDING',
  ACTIVE = 'ACTIVE',
  REJECTED = 'REJECTED',
}

export enum MembershipRole {
  MEMBER = 'MEMBER',
  ADMIN = 'ADMIN',
}

@Entity('club_memberships')
export class ClubMembership {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @Column()
  clubId: string;

  @Column({
    type: 'enum',
    enum: MembershipStatus,
    default: MembershipStatus.PENDING,
  })
  status: MembershipStatus;

  @Column({
    type: 'enum',
    enum: MembershipRole,
    default: MembershipRole.MEMBER,
  })
  role: MembershipRole;

  @Column({ type: 'uuid', nullable: true })
  customRoleId: string | null;

  @Column({ type: 'timestamp', nullable: true })
  chatBannedAt: Date | null;

  @CreateDateColumn()
  joinedAt: Date;

  @ManyToOne(() => User, (u) => u.memberships)
  @JoinColumn({ name: 'userId' })
  user: User;

  @ManyToOne(() => Club, (c) => c.memberships)
  @JoinColumn({ name: 'clubId' })
  club: Club;
}
