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
import { EventRegistration } from './event-registration.entity';
import { Photo } from './photo.entity';

@Entity('events')
export class Event {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  clubId: string;

  @Column()
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'timestamp' })
  date: Date;

  @Column({ nullable: true })
  location: string;

  @Column({ default: false })
  requiresMembership: boolean;

  @Column({ nullable: true })
  maxParticipants: number;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => Club, (c) => c.events)
  @JoinColumn({ name: 'clubId' })
  club: Club;

  @OneToMany(() => EventRegistration, (r) => r.event)
  registrations: EventRegistration[];

  @OneToMany(() => Photo, (p) => p.event)
  photos: Photo[];
}
