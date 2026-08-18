import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Club } from './club.entity';
import { Event } from './event.entity';

export enum PhotoContext {
  PROFILE = 'PROFILE',
  ANNOUNCEMENT = 'ANNOUNCEMENT',
  GALLERY = 'GALLERY',
}

@Entity('photos')
export class Photo {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  clubId: string;

  @Column()
  uploadedBy: string;

  @Column()
  url: string;

  @Column({ type: 'enum', enum: PhotoContext })
  context: PhotoContext;

  @Column({ nullable: true })
  eventId: string | null;

  @CreateDateColumn()
  uploadedAt: Date;

  @ManyToOne(() => Club, (c) => c.photos)
  @JoinColumn({ name: 'clubId' })
  club: Club;

  @ManyToOne(() => Event, (e) => e.photos, { nullable: true })
  @JoinColumn({ name: 'eventId' })
  event: Event;
}
