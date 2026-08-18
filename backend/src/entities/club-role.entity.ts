import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Club } from './club.entity';

@Entity('club_roles')
export class ClubRole {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  clubId: string;

  @Column()
  name: string;

  @Column({ default: '#4F46E5' })
  color: string;

  @Column({ type: 'simple-array', default: '' })
  permissions: string[];

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => Club)
  @JoinColumn({ name: 'clubId' })
  club: Club;
}
