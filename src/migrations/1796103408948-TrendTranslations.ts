import type { MigrationInterface, QueryRunner } from 'typeorm';

export class TrendTranslations1796103408948 implements MigrationInterface {
  name = 'TrendTranslations1796103408948';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "trends" ADD "nameEn" character varying(80)`,
    );
    await queryRunner.query(
      `ALTER TABLE "trends" ADD "descriptionEn" character varying(400)`,
    );
    // English texts for the trends created by default in existing databases.
    await queryRunner.query(
      `UPDATE "trends" SET "nameEn" = $1, "descriptionEn" = $2 WHERE "name" = $3 AND "nameEn" IS NULL`,
      [
        'Burgundy and wine tones',
        'Burgundy is still the star colour of autumn-winter: in sweaters, coats and bags.',
        'Burdeos y tonos vino',
      ],
    );
    await queryRunner.query(
      `UPDATE "trends" SET "nameEn" = $1, "descriptionEn" = $2 WHERE "name" = $3 AND "nameEn" IS NULL`,
      [
        'Chocolate brown',
        'Brown replaces black as the go-to neutral: pair it with ecru, sky blue or pink.',
        'Marr\u00f3n chocolate',
      ],
    );
    await queryRunner.query(
      `UPDATE "trends" SET "nameEn" = $1, "descriptionEn" = $2 WHERE "name" = $3 AND "nameEn" IS NULL`,
      [
        'Quiet luxury',
        'Quality basics in neutral tones (camel, grey, ecru) and clean silhouettes.',
        'Quiet luxury',
      ],
    );
    await queryRunner.query(
      `UPDATE "trends" SET "nameEn" = $1, "descriptionEn" = $2 WHERE "name" = $3 AND "nameEn" IS NULL`,
      [
        'Olive and military green',
        'Muted greens work almost like a neutral in jackets and trousers.',
        'Verde oliva y militar',
      ],
    );
    await queryRunner.query(
      `UPDATE "trends" SET "nameEn" = $1, "descriptionEn" = $2 WHERE "name" = $3 AND "nameEn" IS NULL`,
      [
        'Butter pastels',
        'Butter yellow, mint green and dusty pink for spring.',
        'Pastel mantequilla',
      ],
    );
    await queryRunner.query(
      `UPDATE "trends" SET "nameEn" = $1, "descriptionEn" = $2 WHERE "name" = $3 AND "nameEn" IS NULL`,
      [
        'All white and linen',
        'White and ecru head to toe, with cool fabrics for the heat.',
        'Total white y lino',
      ],
    );
    await queryRunner.query(
      `UPDATE "trends" SET "nameEn" = $1, "descriptionEn" = $2 WHERE "name" = $3 AND "nameEn" IS NULL`,
      [
        'Double denim',
        'Denim on denim, in similar tones or playing with different washes.',
        'Denim total',
      ],
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "trends" DROP COLUMN "descriptionEn"`);
    await queryRunner.query(`ALTER TABLE "trends" DROP COLUMN "nameEn"`);
  }
}
