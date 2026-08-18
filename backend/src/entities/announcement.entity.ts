import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { Club } from './club.entity';
import { Comment } from './comment.entity';

export enum AnnouncementCategory {
  GENERAL = 'GENERAL',
  EVENT = 'EVENT',
  URGENT = 'URGENT',
}

@Entity('announcements')
export class Announcement {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  clubId: string;

  @Column()
  title: string;

  @Column({ type: 'text' })
  body: string;

  @Column({
    type: 'enum',
    enum: AnnouncementCategory,
    default: AnnouncementCategory.GENERAL,
  })
  category: AnnouncementCategory;

  @Column({ nullable: true })
  photoUrl: string;

  @CreateDateColumn()
  publishedAt: Date;

  @Column({ default: false })
  isHidden: boolean;

  @ManyToOne(() => Club, (c) => c.announcements)
  @JoinColumn({ name: 'clubId' })
  club: Club;

  @OneToMany(() => Comment, (c) => c.announcement)
  comments: Comment[];
}
