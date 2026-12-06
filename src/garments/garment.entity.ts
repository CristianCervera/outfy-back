import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../users/user.entity.js';

@Entity('garments')
export class Garment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column('uuid')
  ownerId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  owner: User;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 40 })
  category: string;

  @Column({ type: 'varchar', length: 7 })
  colorHex: string;

  @Column({ type: 'varchar', length: 40 })
  colorName: string;

  @Column({ type: 'varchar', length: 7, nullable: true })
  secondaryColorHex: string | null;

  /** Main colours detected in the photo, most dominant first. */
  @Column('text', { array: true, default: '{}' })
  palette: string[];

  @Column({ type: 'varchar', length: 20, default: 'solid' })
  pattern: string;

  @Column('text', { array: true, default: '{}' })
  styles: string[];

  @Column('text', { array: true, default: '{}' })
  seasons: string[];

  @Column({ type: 'smallint', default: 2 })
  warmth: number;

  @Column({ type: 'smallint', default: 3 })
  formality: number;

  @Column({ type: 'boolean', default: false })
  waterproof: boolean;

  @Column({ type: 'varchar', length: 80, nullable: true })
  brand: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  notes: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  imageUrl: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  thumbUrl: string | null;

  /** Photo with the background removed; null when there is none or the user prefers the photo. */
  @Column({ type: 'varchar', length: 200, nullable: true })
  cutoutUrl: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  cutoutThumbUrl: string | null;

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
