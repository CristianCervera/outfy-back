import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinTable,
  ManyToMany,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Garment } from '../garments/garment.entity.js';
import { User } from '../users/user.entity.js';

export type OutfitSource = 'manual' | 'generated' | 'today';

@Entity('outfits')
export class Outfit {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column('uuid')
  ownerId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  owner: User;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 30, nullable: true })
  style: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  occasion: string | null;

  @Column({ type: 'varchar', length: 20, default: 'manual' })
  source: OutfitSource;

  @ManyToMany(() => Garment, { onDelete: 'CASCADE' })
  @JoinTable({ name: 'outfit_garments' })
  garments: Garment[];

  @Column({ type: 'varchar', length: 500, nullable: true })
  notes: string | null;

  @Column({ type: 'real', nullable: true })
  score: number | null;

  @Column('text', { array: true, default: '{}' })
  reasons: string[];

  /** Weather/season the outfit was suggested for, if any. */
  @Column({ type: 'jsonb', nullable: true })
  context: Record<string, unknown> | null;

  @Column({ type: 'boolean', default: false })
  favorite: boolean;

  @Column({ type: 'int', default: 0 })
  timesWorn: number;

  @Column({ type: 'timestamptz', nullable: true })
  lastWornAt: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
