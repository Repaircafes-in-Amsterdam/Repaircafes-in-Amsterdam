import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cafes_extra_dates" ADD COLUMN "start_time" varchar;
  ALTER TABLE "cafes_extra_dates" ADD COLUMN "end_time" varchar;
  ALTER TABLE "_cafes_v_version_extra_dates" ADD COLUMN "start_time" varchar;
  ALTER TABLE "_cafes_v_version_extra_dates" ADD COLUMN "end_time" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cafes_extra_dates" DROP COLUMN "start_time";
  ALTER TABLE "cafes_extra_dates" DROP COLUMN "end_time";
  ALTER TABLE "_cafes_v_version_extra_dates" DROP COLUMN "start_time";
  ALTER TABLE "_cafes_v_version_extra_dates" DROP COLUMN "end_time";`)
}
