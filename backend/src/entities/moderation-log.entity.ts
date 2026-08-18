import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Club } from './club.entity';
import { User } from './user.entity';

export enum ModerationTargetType {
  ANNOUNCEMENT = 'ANNOUNCEMENT',
  COMMENT = 'COMMENT',
  CLUB_MESSAGE = 'CLUB_MESSAGE',
}

export enum ModerationAction {
  HIDE = 'HIDE',
  DELETE = 'DELETE',
}

@Entity('moderation_logs')
export class ModerationLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  clubId: string;

  @Column({ type: 'uuid', nullable: true })
  adminId: string | null;

  @Column({ type: 'enum', enum: ModerationTargetType })
  targetType: ModerationTargetType;

  @Column()
  targetId: string;

  @Column({ type: 'enum', enum: ModerationAction })
  action: ModerationAction;

  @CreateDateColumn()
  timestamp: Date;

  @ManyToOne(() => Club)
  @JoinColumn({ name: 'clubId' })
  club: Club;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'adminId' })
  admin: User | null;
}
