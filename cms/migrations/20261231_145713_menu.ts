import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_menu_links_type" AS ENUM('page', 'url');
  CREATE TYPE "public"."enum_menu_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__menu_v_version_links_type" AS ENUM('page', 'url');
  CREATE TYPE "public"."enum__menu_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__menu_v_published_locale" AS ENUM('nl', 'en');
  CREATE TABLE "menu_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"type" "enum_menu_links_type" DEFAULT 'page',
  	"page_id" integer,
  	"url" varchar,
  	"on_phones" boolean DEFAULT false
  );
  
  CREATE TABLE "menu_links_locales" (
  	"text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "menu" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"_status" "enum_menu_status" DEFAULT 'draft',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_menu_v_version_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"type" "enum__menu_v_version_links_type" DEFAULT 'page',
  	"page_id" integer,
  	"url" varchar,
  	"on_phones" boolean DEFAULT false,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_menu_v_version_links_locales" (
  	"text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_menu_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version__status" "enum__menu_v_version_status" DEFAULT 'draft',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__menu_v_published_locale",
  	"latest" boolean
  );
  
  ALTER TABLE "menu_links" ADD CONSTRAINT "menu_links_page_id_pages_id_fk" FOREIGN KEY ("page_id") REFERENCES "public"."pages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "menu_links" ADD CONSTRAINT "menu_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."menu"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "menu_links_locales" ADD CONSTRAINT "menu_links_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."menu_links"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_menu_v_version_links" ADD CONSTRAINT "_menu_v_version_links_page_id_pages_id_fk" FOREIGN KEY ("page_id") REFERENCES "public"."pages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_menu_v_version_links" ADD CONSTRAINT "_menu_v_version_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_menu_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_menu_v_version_links_locales" ADD CONSTRAINT "_menu_v_version_links_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_menu_v_version_links"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "menu_links_order_idx" ON "menu_links" USING btree ("_order");
  CREATE INDEX "menu_links_parent_id_idx" ON "menu_links" USING btree ("_parent_id");
  CREATE INDEX "menu_links_page_idx" ON "menu_links" USING btree ("page_id");
  CREATE UNIQUE INDEX "menu_links_locales_locale_parent_id_unique" ON "menu_links_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "menu_links_locales_parent_id_idx" ON "menu_links_locales" USING btree ("_parent_id");
  CREATE INDEX "menu__status_idx" ON "menu" USING btree ("_status");
  CREATE INDEX "_menu_v_version_links_order_idx" ON "_menu_v_version_links" USING btree ("_order");
  CREATE INDEX "_menu_v_version_links_parent_id_idx" ON "_menu_v_version_links" USING btree ("_parent_id");
  CREATE INDEX "_menu_v_version_links_page_idx" ON "_menu_v_version_links" USING btree ("page_id");
  CREATE UNIQUE INDEX "_menu_v_version_links_locales_locale_parent_id_unique" ON "_menu_v_version_links_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_menu_v_version_links_locales_parent_id_idx" ON "_menu_v_version_links_locales" USING btree ("_parent_id");
  CREATE INDEX "_menu_v_version_version__status_idx" ON "_menu_v" USING btree ("version__status");
  CREATE INDEX "_menu_v_created_at_idx" ON "_menu_v" USING btree ("created_at");
  CREATE INDEX "_menu_v_updated_at_idx" ON "_menu_v" USING btree ("updated_at");
  CREATE INDEX "_menu_v_snapshot_idx" ON "_menu_v" USING btree ("snapshot");
  CREATE INDEX "_menu_v_published_locale_idx" ON "_menu_v" USING btree ("published_locale");
  CREATE INDEX "_menu_v_latest_idx" ON "_menu_v" USING btree ("latest");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "menu_links" CASCADE;
  DROP TABLE "menu_links_locales" CASCADE;
  DROP TABLE "menu" CASCADE;
  DROP TABLE "_menu_v_version_links" CASCADE;
  DROP TABLE "_menu_v_version_links_locales" CASCADE;
  DROP TABLE "_menu_v" CASCADE;
  DROP TYPE "public"."enum_menu_links_type";
  DROP TYPE "public"."enum_menu_status";
  DROP TYPE "public"."enum__menu_v_version_links_type";
  DROP TYPE "public"."enum__menu_v_version_status";
  DROP TYPE "public"."enum__menu_v_published_locale";`)
}
