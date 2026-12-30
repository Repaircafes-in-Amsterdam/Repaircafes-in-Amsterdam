import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_cafes_approval" AS ENUM('submitted', 'sent-back');
  CREATE TYPE "public"."enum__cafes_v_version_approval" AS ENUM('submitted', 'sent-back');
  CREATE TYPE "public"."enum_festivals_approval" AS ENUM('submitted', 'sent-back');
  CREATE TYPE "public"."enum__festivals_v_version_approval" AS ENUM('submitted', 'sent-back');
  ALTER TABLE "cafes" ADD COLUMN "approval" "enum_cafes_approval";
  ALTER TABLE "cafes" ADD COLUMN "approval_message" varchar;
  ALTER TABLE "_cafes_v" ADD COLUMN "version_approval" "enum__cafes_v_version_approval";
  ALTER TABLE "_cafes_v" ADD COLUMN "version_approval_message" varchar;
  ALTER TABLE "festivals" ADD COLUMN "approval" "enum_festivals_approval";
  ALTER TABLE "festivals" ADD COLUMN "approval_message" varchar;
  ALTER TABLE "_festivals_v" ADD COLUMN "version_approval" "enum__festivals_v_version_approval";
  ALTER TABLE "_festivals_v" ADD COLUMN "version_approval_message" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cafes" DROP COLUMN "approval";
  ALTER TABLE "cafes" DROP COLUMN "approval_message";
  ALTER TABLE "_cafes_v" DROP COLUMN "version_approval";
  ALTER TABLE "_cafes_v" DROP COLUMN "version_approval_message";
  ALTER TABLE "festivals" DROP COLUMN "approval";
  ALTER TABLE "festivals" DROP COLUMN "approval_message";
  ALTER TABLE "_festivals_v" DROP COLUMN "version_approval";
  ALTER TABLE "_festivals_v" DROP COLUMN "version_approval_message";
  DROP TYPE "public"."enum_cafes_approval";
  DROP TYPE "public"."enum__cafes_v_version_approval";
  DROP TYPE "public"."enum_festivals_approval";
  DROP TYPE "public"."enum__festivals_v_version_approval";`)
}
