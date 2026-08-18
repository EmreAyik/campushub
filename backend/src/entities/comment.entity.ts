import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';
import { Announcement } from './announcement.entity';

@Entity('comments')
export class Comment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @Column()
  announcementId: string;

  @Column({ type: 'text' })
  body: string;

  @Column({ default: false })
  isHidden: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => User, (u) => u.comments)
  @JoinColumn({ name: 'userId' })
  user: User;

  @ManyToOne(() => Announcement, (a) => a.comments)
  @JoinColumn({ name: 'announcementId' })
  announcement: Announcement;
}
