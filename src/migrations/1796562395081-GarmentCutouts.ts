import type { MigrationInterface, QueryRunner } from 'typeorm';

export class GarmentCutouts1796562395081 implements MigrationInterface {
  name = 'GarmentCutouts1796562395081';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "garments" ADD "cutoutUrl" character varying(200)`,
    );
    await queryRunner.query(
      `ALTER TABLE "garments" ADD "cutoutThumbUrl" character varying(200)`,
    );
    await queryRunner.query(`ALTER TABLE "photos" ADD "cutout" bytea`);
    await queryRunner.query(`ALTER TABLE "photos" ADD "cutoutThumb" bytea`);
    await queryRunner.query(
      `ALTER TABLE "photos" ADD "cutoutProcessed" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `ALTER TABLE "photos" ADD "hasCutout" boolean NOT NULL DEFAULT false`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "photos" DROP COLUMN "hasCutout"`);
    await queryRunner.query(
      `ALTER TABLE "photos" DROP COLUMN "cutoutProcessed"`,
    );
    await queryRunner.query(`ALTER TABLE "photos" DROP COLUMN "cutoutThumb"`);
    await queryRunner.query(`ALTER TABLE "photos" DROP COLUMN "cutout"`);
    await queryRunner.query(
      `ALTER TABLE "garments" DROP COLUMN "cutoutThumbUrl"`,
    );
    await queryRunner.query(`ALTER TABLE "garments" DROP COLUMN "cutoutUrl"`);
  }
}
