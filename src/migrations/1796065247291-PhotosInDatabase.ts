import type { MigrationInterface, QueryRunner } from 'typeorm';

export class PhotosInDatabase1796065247291 implements MigrationInterface {
  name = 'PhotosInDatabase1796065247291';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "photos" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "ownerId" uuid NOT NULL, "data" bytea NOT NULL, "thumb" bytea NOT NULL, "mimeType" character varying(40) NOT NULL DEFAULT 'image/webp', "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_5220c45b8e32d49d767b9b3d725" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_556eedea27ffaf50a4ee0c0a05" ON "photos"  ("ownerId") `,
    );
    await queryRunner.query(
      `ALTER TABLE "photos" ADD CONSTRAINT "FK_556eedea27ffaf50a4ee0c0a058" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "photos" DROP CONSTRAINT "FK_556eedea27ffaf50a4ee0c0a058"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_556eedea27ffaf50a4ee0c0a05"`,
    );
    await queryRunner.query(`DROP TABLE "photos"`);
  }
}
