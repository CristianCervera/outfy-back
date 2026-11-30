import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('trends')
export class Trend {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 80 })
  name: string;

  @Column({ type: 'varchar', length: 400, nullable: true })
  description: string | null;

  /** spring | summer | autumn | winter | all */
  @Column({ type: 'varchar', length: 10, default: 'all' })
  season: string;

  @Column('text', { array: true, default: '{}' })
  colors: string[];

  @Column('text', { array: true, default: '{}' })
  styles: string[];

  @Column('text', { array: true, default: '{}' })
  categories: string[];

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
