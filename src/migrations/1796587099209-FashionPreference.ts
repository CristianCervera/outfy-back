import type { MigrationInterface, QueryRunner } from 'typeorm';

export class FashionPreference1796587099209 implements MigrationInterface {
  name = 'FashionPreference1796587099209';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ADD "fashionPreference" character varying(10)`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" DROP COLUMN "fashionPreference"`,
    );
  }
}
