import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../users/user.entity.js';

/**
 * Garment photos, stored in the database so the app runs on hosts whose disk
 * is wiped on each deploy. Images are already resized to WebP (~100-200 KB).
 */
@Entity('photos')
export class Photo {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column('uuid')
  ownerId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  owner: User;

  @Column({ type: 'bytea', select: false })
  data: Buffer;

  @Column({ type: 'bytea', select: false })
  thumb: Buffer;

  /** The garment with the background removed (transparent WebP), when it could be found. */
  @Column({ type: 'bytea', nullable: true, select: false })
  cutout: Buffer | null;

  @Column({ type: 'bytea', nullable: true, select: false })
  cutoutThumb: Buffer | null;

  /** Background removal already attempted (successfully or not). */
  @Column({ type: 'boolean', default: false })
  cutoutProcessed: boolean;

  @Column({ type: 'boolean', default: false })
  hasCutout: boolean;

  @Column({ type: 'varchar', length: 40, default: 'image/webp' })
  mimeType: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
