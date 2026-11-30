import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../users/user.entity.js';

export type ActivityAction =
  | 'REGISTER'
  | 'LOGIN'
  | 'PROFILE_UPDATED'
  | 'GARMENT_CREATED'
  | 'GARMENT_UPDATED'
  | 'GARMENT_DELETED'
  | 'OUTFIT_CREATED'
  | 'OUTFIT_DELETED'
  | 'OUTFIT_WORN'
  | 'USER_CREATED'
  | 'USER_UPDATED'
  | 'USER_DELETED'
  | 'TREND_CHANGED';

@Entity('activity_logs')
export class ActivityLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  userId: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  user: User | null;

  /** Name/email kept so the log stays readable after the user is deleted. */
  @Column({ type: 'varchar', length: 200 })
  userLabel: string;

  @Column({ type: 'varchar', length: 40 })
  action: ActivityAction;

  @Column({ type: 'varchar', length: 500, nullable: true })
  details: string | null;

  @Index()
  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
