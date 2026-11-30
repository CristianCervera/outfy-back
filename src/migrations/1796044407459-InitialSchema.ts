import type { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1796044407459 implements MigrationInterface {
  name = 'InitialSchema1796044407459';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
    await queryRunner.query(
      `CREATE TYPE "public"."users_role_enum" AS ENUM('ADMIN', 'USER')`,
    );
    await queryRunner.query(
      `CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(120) NOT NULL, "email" character varying(200) NOT NULL, "passwordHash" character varying NOT NULL, "role" "public"."users_role_enum" NOT NULL DEFAULT 'USER', "active" boolean NOT NULL DEFAULT true, "city" character varying(120), "latitude" double precision, "longitude" double precision, "preferredStyles" text array NOT NULL DEFAULT '{}', "lastLoginAt" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_97672ac88f789774dd47f7c8be" ON "users"  ("email") `,
    );
    await queryRunner.query(
      `CREATE TABLE "activity_logs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid, "userLabel" character varying(200) NOT NULL, "action" character varying(40) NOT NULL, "details" character varying(500), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_f25287b6140c5ba18d38776a796" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_597e6df96098895bf19d4b5ea4" ON "activity_logs"  ("userId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_95355d75c728050aae956cf016" ON "activity_logs"  ("createdAt") `,
    );
    await queryRunner.query(
      `CREATE TABLE "garments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "ownerId" uuid NOT NULL, "name" character varying(120) NOT NULL, "category" character varying(40) NOT NULL, "colorHex" character varying(7) NOT NULL, "colorName" character varying(40) NOT NULL, "secondaryColorHex" character varying(7), "palette" text array NOT NULL DEFAULT '{}', "pattern" character varying(20) NOT NULL DEFAULT 'solid', "styles" text array NOT NULL DEFAULT '{}', "seasons" text array NOT NULL DEFAULT '{}', "warmth" smallint NOT NULL DEFAULT '2', "formality" smallint NOT NULL DEFAULT '3', "waterproof" boolean NOT NULL DEFAULT false, "brand" character varying(80), "notes" character varying(500), "imageUrl" character varying(200), "thumbUrl" character varying(200), "favorite" boolean NOT NULL DEFAULT false, "timesWorn" integer NOT NULL DEFAULT '0', "lastWornAt" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_d2c461b69b3fd4e8408983fb2b6" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_f8a6c52377d6c4d35569f3d93b" ON "garments"  ("ownerId") `,
    );
    await queryRunner.query(
      `CREATE TABLE "outfits" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "ownerId" uuid NOT NULL, "name" character varying(120) NOT NULL, "style" character varying(30), "occasion" character varying(120), "source" character varying(20) NOT NULL DEFAULT 'manual', "notes" character varying(500), "score" real, "reasons" text array NOT NULL DEFAULT '{}', "context" jsonb, "favorite" boolean NOT NULL DEFAULT false, "timesWorn" integer NOT NULL DEFAULT '0', "lastWornAt" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_f356b7c0267c3b970e469f0401a" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_679cb064befa9e705edc5e1f07" ON "outfits"  ("ownerId") `,
    );
    await queryRunner.query(
      `CREATE TABLE "trends" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(80) NOT NULL, "description" character varying(400), "season" character varying(10) NOT NULL DEFAULT 'all', "colors" text array NOT NULL DEFAULT '{}', "styles" text array NOT NULL DEFAULT '{}', "categories" text array NOT NULL DEFAULT '{}', "active" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_4de18eea43d948e5ea66520e0e8" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "outfit_garments" ("outfitsId" uuid NOT NULL, "garmentsId" uuid NOT NULL, CONSTRAINT "PK_7d296fcbdf7988bdde873c0e30f" PRIMARY KEY ("outfitsId", "garmentsId"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_81081403aa354d775e384d1d5d" ON "outfit_garments"  ("outfitsId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_622c7fa6d4068ddb63af2e89ee" ON "outfit_garments"  ("garmentsId") `,
    );
    await queryRunner.query(
      `ALTER TABLE "activity_logs" ADD CONSTRAINT "FK_597e6df96098895bf19d4b5ea45" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "garments" ADD CONSTRAINT "FK_f8a6c52377d6c4d35569f3d93b0" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "outfits" ADD CONSTRAINT "FK_679cb064befa9e705edc5e1f071" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "outfit_garments" ADD CONSTRAINT "FK_81081403aa354d775e384d1d5d5" FOREIGN KEY ("outfitsId") REFERENCES "outfits"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "outfit_garments" ADD CONSTRAINT "FK_622c7fa6d4068ddb63af2e89ee8" FOREIGN KEY ("garmentsId") REFERENCES "garments"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "outfit_garments" DROP CONSTRAINT "FK_622c7fa6d4068ddb63af2e89ee8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "outfit_garments" DROP CONSTRAINT "FK_81081403aa354d775e384d1d5d5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "outfits" DROP CONSTRAINT "FK_679cb064befa9e705edc5e1f071"`,
    );
    await queryRunner.query(
      `ALTER TABLE "garments" DROP CONSTRAINT "FK_f8a6c52377d6c4d35569f3d93b0"`,
    );
    await queryRunner.query(
      `ALTER TABLE "activity_logs" DROP CONSTRAINT "FK_597e6df96098895bf19d4b5ea45"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_622c7fa6d4068ddb63af2e89ee"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_81081403aa354d775e384d1d5d"`,
    );
    await queryRunner.query(`DROP TABLE "outfit_garments"`);
    await queryRunner.query(`DROP TABLE "trends"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_679cb064befa9e705edc5e1f07"`,
    );
    await queryRunner.query(`DROP TABLE "outfits"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_f8a6c52377d6c4d35569f3d93b"`,
    );
    await queryRunner.query(`DROP TABLE "garments"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_95355d75c728050aae956cf016"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_597e6df96098895bf19d4b5ea4"`,
    );
    await queryRunner.query(`DROP TABLE "activity_logs"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_97672ac88f789774dd47f7c8be"`,
    );
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`DROP TYPE "public"."users_role_enum"`);
  }
}
