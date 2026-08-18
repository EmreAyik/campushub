import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToMany,
} from 'typeorm';
import { ClubMembership } from './club-membership.entity';
import { Announcement } from './announcement.entity';
import { Event } from './event.entity';
import { Photo } from './photo.entity';

export enum MembershipType {
  OPEN = 'OPEN',
  RESTRICTED = 'RESTRICTED',
}

@Entity('clubs')
export class Club {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column()
  category: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ nullable: true })
  coverPhoto: string;

  @Column({ nullable: true })
  logoPhoto: string;

  @Column({ nullable: true })
  instagram: string;

  @Column({ nullable: true })
  linkedin: string;

  @Column({ nullable: true })
  discord: string;

  @Column({ nullable: true })
  website: string;

  @Column({ nullable: true, type: 'int' })
  foundedYear: number;

  @Column({
    type: 'enum',
    enum: MembershipType,
    default: MembershipType.OPEN,
  })
  membershipType: MembershipType;

  @Column({ nullable: true })
  adminEmail: string;

  @Column({ nullable: true, select: false })
  adminPasswordHash: string;

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @OneToMany(() => ClubMembership, (m) => m.club)
  memberships: ClubMembership[];

  @OneToMany(() => Announcement, (a) => a.club)
  announcements: Announcement[];

  @OneToMany(() => Event, (e) => e.club)
  events: Event[];

  @OneToMany(() => Photo, (p) => p.club)
  photos: Photo[];
}
