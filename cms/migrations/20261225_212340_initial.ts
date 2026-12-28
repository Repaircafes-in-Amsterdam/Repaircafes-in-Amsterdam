import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."_locales" AS ENUM('nl', 'en');
  CREATE TYPE "public"."enum_cafes_district" AS ENUM('Centrum', 'Nieuw-West', 'Noord', 'Oost', 'West', 'Zuid', 'Zuidoost', 'Diemen', 'Weesp');
  CREATE TYPE "public"."enum_cafes_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__cafes_v_version_district" AS ENUM('Centrum', 'Nieuw-West', 'Noord', 'Oost', 'West', 'Zuid', 'Zuidoost', 'Diemen', 'Weesp');
  CREATE TYPE "public"."enum__cafes_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__cafes_v_published_locale" AS ENUM('nl', 'en');
  CREATE TYPE "public"."enum_festivals_district" AS ENUM('Centrum', 'Nieuw-West', 'Noord', 'Oost', 'West', 'Zuid', 'Zuidoost', 'Diemen', 'Weesp');
  CREATE TYPE "public"."enum_festivals_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__festivals_v_version_district" AS ENUM('Centrum', 'Nieuw-West', 'Noord', 'Oost', 'West', 'Zuid', 'Zuidoost', 'Diemen', 'Weesp');
  CREATE TYPE "public"."enum__festivals_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__festivals_v_published_locale" AS ENUM('nl', 'en');
  CREATE TYPE "public"."enum_users_role" AS ENUM('admin', 'community-manager');
  CREATE TABLE "cafes_opening_times" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"rrule" varchar,
  	"start_time" varchar,
  	"end_time" varchar
  );
  
  CREATE TABLE "cafes_closed_periods" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"from" timestamp(3) with time zone,
  	"until" timestamp(3) with time zone,
  	"yearly" boolean DEFAULT false
  );
  
  CREATE TABLE "cafes_extra_dates" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"date" timestamp(3) with time zone
  );
  
  CREATE TABLE "cafes" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"org_page" varchar,
  	"address" varchar,
  	"postcode" varchar,
  	"city" varchar DEFAULT 'Amsterdam',
  	"district" "enum_cafes_district",
  	"latitude" numeric,
  	"longitude" numeric,
  	"email" varchar,
  	"website" varchar,
  	"instagram" varchar,
  	"facebook" varchar,
  	"closed_during_autumn_holidays" boolean DEFAULT false,
  	"closed_during_christmas_holidays" boolean DEFAULT false,
  	"closed_during_spring_holidays" boolean DEFAULT false,
  	"closed_during_may_holidays" boolean DEFAULT false,
  	"closed_during_summer_holidays" boolean DEFAULT false,
  	"closed_during_ramadan" boolean DEFAULT false,
  	"internal_requests" varchar,
  	"internal_notes" varchar,
  	"internal_contact" varchar,
  	"generate_slug" boolean DEFAULT true,
  	"slug" varchar,
  	"verified" boolean DEFAULT false,
  	"start_date" timestamp(3) with time zone,
  	"end_date" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_cafes_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "cafes_locales" (
  	"do_repair" varchar,
  	"dont_repair" varchar,
  	"more_info" varchar,
  	"closed_text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_cafes_v_version_opening_times" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"rrule" varchar,
  	"start_time" varchar,
  	"end_time" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_cafes_v_version_closed_periods" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"from" timestamp(3) with time zone,
  	"until" timestamp(3) with time zone,
  	"yearly" boolean DEFAULT false,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_cafes_v_version_extra_dates" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"date" timestamp(3) with time zone,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_cafes_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_name" varchar,
  	"version_org_page" varchar,
  	"version_address" varchar,
  	"version_postcode" varchar,
  	"version_city" varchar DEFAULT 'Amsterdam',
  	"version_district" "enum__cafes_v_version_district",
  	"version_latitude" numeric,
  	"version_longitude" numeric,
  	"version_email" varchar,
  	"version_website" varchar,
  	"version_instagram" varchar,
  	"version_facebook" varchar,
  	"version_closed_during_autumn_holidays" boolean DEFAULT false,
  	"version_closed_during_christmas_holidays" boolean DEFAULT false,
  	"version_closed_during_spring_holidays" boolean DEFAULT false,
  	"version_closed_during_may_holidays" boolean DEFAULT false,
  	"version_closed_during_summer_holidays" boolean DEFAULT false,
  	"version_closed_during_ramadan" boolean DEFAULT false,
  	"version_internal_requests" varchar,
  	"version_internal_notes" varchar,
  	"version_internal_contact" varchar,
  	"version_generate_slug" boolean DEFAULT true,
  	"version_slug" varchar,
  	"version_verified" boolean DEFAULT false,
  	"version_start_date" timestamp(3) with time zone,
  	"version_end_date" timestamp(3) with time zone,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__cafes_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__cafes_v_published_locale",
  	"latest" boolean
  );
  
  CREATE TABLE "_cafes_v_locales" (
  	"version_do_repair" varchar,
  	"version_dont_repair" varchar,
  	"version_more_info" varchar,
  	"version_closed_text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "festivals_dates" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"date" timestamp(3) with time zone
  );
  
  CREATE TABLE "festivals" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"start_time" varchar,
  	"end_time" varchar,
  	"location" varchar,
  	"address" varchar,
  	"postcode" varchar,
  	"city" varchar DEFAULT 'Amsterdam',
  	"district" "enum_festivals_district",
  	"link" varchar,
  	"generate_slug" boolean DEFAULT true,
  	"slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_festivals_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "festivals_locales" (
  	"description" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_festivals_v_version_dates" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"date" timestamp(3) with time zone,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_festivals_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_name" varchar,
  	"version_start_time" varchar,
  	"version_end_time" varchar,
  	"version_location" varchar,
  	"version_address" varchar,
  	"version_postcode" varchar,
  	"version_city" varchar DEFAULT 'Amsterdam',
  	"version_district" "enum__festivals_v_version_district",
  	"version_link" varchar,
  	"version_generate_slug" boolean DEFAULT true,
  	"version_slug" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__festivals_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__festivals_v_published_locale",
  	"latest" boolean
  );
  
  CREATE TABLE "_festivals_v_locales" (
  	"version_description" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "redirects" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"from" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "redirects_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"cafes_id" integer,
  	"festivals_id" integer
  );
  
  CREATE TABLE "users_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "users" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"role" "enum_users_role" DEFAULT 'community-manager' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"cafes_id" integer,
  	"festivals_id" integer,
  	"redirects_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "cafes_opening_times" ADD CONSTRAINT "cafes_opening_times_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."cafes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cafes_closed_periods" ADD CONSTRAINT "cafes_closed_periods_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."cafes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cafes_extra_dates" ADD CONSTRAINT "cafes_extra_dates_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."cafes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cafes_locales" ADD CONSTRAINT "cafes_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."cafes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_cafes_v_version_opening_times" ADD CONSTRAINT "_cafes_v_version_opening_times_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_cafes_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_cafes_v_version_closed_periods" ADD CONSTRAINT "_cafes_v_version_closed_periods_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_cafes_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_cafes_v_version_extra_dates" ADD CONSTRAINT "_cafes_v_version_extra_dates_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_cafes_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_cafes_v" ADD CONSTRAINT "_cafes_v_parent_id_cafes_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."cafes"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_cafes_v_locales" ADD CONSTRAINT "_cafes_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_cafes_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "festivals_dates" ADD CONSTRAINT "festivals_dates_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."festivals"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "festivals_locales" ADD CONSTRAINT "festivals_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."festivals"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_festivals_v_version_dates" ADD CONSTRAINT "_festivals_v_version_dates_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_festivals_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_festivals_v" ADD CONSTRAINT "_festivals_v_parent_id_festivals_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."festivals"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_festivals_v_locales" ADD CONSTRAINT "_festivals_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_festivals_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "redirects_rels" ADD CONSTRAINT "redirects_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."redirects"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "redirects_rels" ADD CONSTRAINT "redirects_rels_cafes_fk" FOREIGN KEY ("cafes_id") REFERENCES "public"."cafes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "redirects_rels" ADD CONSTRAINT "redirects_rels_festivals_fk" FOREIGN KEY ("festivals_id") REFERENCES "public"."festivals"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "users_sessions" ADD CONSTRAINT "users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_cafes_fk" FOREIGN KEY ("cafes_id") REFERENCES "public"."cafes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_festivals_fk" FOREIGN KEY ("festivals_id") REFERENCES "public"."festivals"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_redirects_fk" FOREIGN KEY ("redirects_id") REFERENCES "public"."redirects"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "cafes_opening_times_order_idx" ON "cafes_opening_times" USING btree ("_order");
  CREATE INDEX "cafes_opening_times_parent_id_idx" ON "cafes_opening_times" USING btree ("_parent_id");
  CREATE INDEX "cafes_closed_periods_order_idx" ON "cafes_closed_periods" USING btree ("_order");
  CREATE INDEX "cafes_closed_periods_parent_id_idx" ON "cafes_closed_periods" USING btree ("_parent_id");
  CREATE INDEX "cafes_extra_dates_order_idx" ON "cafes_extra_dates" USING btree ("_order");
  CREATE INDEX "cafes_extra_dates_parent_id_idx" ON "cafes_extra_dates" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "cafes_slug_idx" ON "cafes" USING btree ("slug");
  CREATE INDEX "cafes_updated_at_idx" ON "cafes" USING btree ("updated_at");
  CREATE INDEX "cafes_created_at_idx" ON "cafes" USING btree ("created_at");
  CREATE INDEX "cafes__status_idx" ON "cafes" USING btree ("_status");
  CREATE UNIQUE INDEX "cafes_locales_locale_parent_id_unique" ON "cafes_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "cafes_locales_parent_id_idx" ON "cafes_locales" USING btree ("_parent_id");
  CREATE INDEX "_cafes_v_version_opening_times_order_idx" ON "_cafes_v_version_opening_times" USING btree ("_order");
  CREATE INDEX "_cafes_v_version_opening_times_parent_id_idx" ON "_cafes_v_version_opening_times" USING btree ("_parent_id");
  CREATE INDEX "_cafes_v_version_closed_periods_order_idx" ON "_cafes_v_version_closed_periods" USING btree ("_order");
  CREATE INDEX "_cafes_v_version_closed_periods_parent_id_idx" ON "_cafes_v_version_closed_periods" USING btree ("_parent_id");
  CREATE INDEX "_cafes_v_version_extra_dates_order_idx" ON "_cafes_v_version_extra_dates" USING btree ("_order");
  CREATE INDEX "_cafes_v_version_extra_dates_parent_id_idx" ON "_cafes_v_version_extra_dates" USING btree ("_parent_id");
  CREATE INDEX "_cafes_v_parent_idx" ON "_cafes_v" USING btree ("parent_id");
  CREATE INDEX "_cafes_v_version_version_slug_idx" ON "_cafes_v" USING btree ("version_slug");
  CREATE INDEX "_cafes_v_version_version_updated_at_idx" ON "_cafes_v" USING btree ("version_updated_at");
  CREATE INDEX "_cafes_v_version_version_created_at_idx" ON "_cafes_v" USING btree ("version_created_at");
  CREATE INDEX "_cafes_v_version_version__status_idx" ON "_cafes_v" USING btree ("version__status");
  CREATE INDEX "_cafes_v_created_at_idx" ON "_cafes_v" USING btree ("created_at");
  CREATE INDEX "_cafes_v_updated_at_idx" ON "_cafes_v" USING btree ("updated_at");
  CREATE INDEX "_cafes_v_snapshot_idx" ON "_cafes_v" USING btree ("snapshot");
  CREATE INDEX "_cafes_v_published_locale_idx" ON "_cafes_v" USING btree ("published_locale");
  CREATE INDEX "_cafes_v_latest_idx" ON "_cafes_v" USING btree ("latest");
  CREATE UNIQUE INDEX "_cafes_v_locales_locale_parent_id_unique" ON "_cafes_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_cafes_v_locales_parent_id_idx" ON "_cafes_v_locales" USING btree ("_parent_id");
  CREATE INDEX "festivals_dates_order_idx" ON "festivals_dates" USING btree ("_order");
  CREATE INDEX "festivals_dates_parent_id_idx" ON "festivals_dates" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "festivals_slug_idx" ON "festivals" USING btree ("slug");
  CREATE INDEX "festivals_updated_at_idx" ON "festivals" USING btree ("updated_at");
  CREATE INDEX "festivals_created_at_idx" ON "festivals" USING btree ("created_at");
  CREATE INDEX "festivals__status_idx" ON "festivals" USING btree ("_status");
  CREATE UNIQUE INDEX "festivals_locales_locale_parent_id_unique" ON "festivals_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "festivals_locales_parent_id_idx" ON "festivals_locales" USING btree ("_parent_id");
  CREATE INDEX "_festivals_v_version_dates_order_idx" ON "_festivals_v_version_dates" USING btree ("_order");
  CREATE INDEX "_festivals_v_version_dates_parent_id_idx" ON "_festivals_v_version_dates" USING btree ("_parent_id");
  CREATE INDEX "_festivals_v_parent_idx" ON "_festivals_v" USING btree ("parent_id");
  CREATE INDEX "_festivals_v_version_version_slug_idx" ON "_festivals_v" USING btree ("version_slug");
  CREATE INDEX "_festivals_v_version_version_updated_at_idx" ON "_festivals_v" USING btree ("version_updated_at");
  CREATE INDEX "_festivals_v_version_version_created_at_idx" ON "_festivals_v" USING btree ("version_created_at");
  CREATE INDEX "_festivals_v_version_version__status_idx" ON "_festivals_v" USING btree ("version__status");
  CREATE INDEX "_festivals_v_created_at_idx" ON "_festivals_v" USING btree ("created_at");
  CREATE INDEX "_festivals_v_updated_at_idx" ON "_festivals_v" USING btree ("updated_at");
  CREATE INDEX "_festivals_v_snapshot_idx" ON "_festivals_v" USING btree ("snapshot");
  CREATE INDEX "_festivals_v_published_locale_idx" ON "_festivals_v" USING btree ("published_locale");
  CREATE INDEX "_festivals_v_latest_idx" ON "_festivals_v" USING btree ("latest");
  CREATE UNIQUE INDEX "_festivals_v_locales_locale_parent_id_unique" ON "_festivals_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_festivals_v_locales_parent_id_idx" ON "_festivals_v_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "redirects_from_idx" ON "redirects" USING btree ("from");
  CREATE INDEX "redirects_updated_at_idx" ON "redirects" USING btree ("updated_at");
  CREATE INDEX "redirects_created_at_idx" ON "redirects" USING btree ("created_at");
  CREATE INDEX "redirects_rels_order_idx" ON "redirects_rels" USING btree ("order");
  CREATE INDEX "redirects_rels_parent_idx" ON "redirects_rels" USING btree ("parent_id");
  CREATE INDEX "redirects_rels_path_idx" ON "redirects_rels" USING btree ("path");
  CREATE INDEX "redirects_rels_cafes_id_idx" ON "redirects_rels" USING btree ("cafes_id");
  CREATE INDEX "redirects_rels_festivals_id_idx" ON "redirects_rels" USING btree ("festivals_id");
  CREATE INDEX "users_sessions_order_idx" ON "users_sessions" USING btree ("_order");
  CREATE INDEX "users_sessions_parent_id_idx" ON "users_sessions" USING btree ("_parent_id");
  CREATE INDEX "users_updated_at_idx" ON "users" USING btree ("updated_at");
  CREATE INDEX "users_created_at_idx" ON "users" USING btree ("created_at");
  CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_cafes_id_idx" ON "payload_locked_documents_rels" USING btree ("cafes_id");
  CREATE INDEX "payload_locked_documents_rels_festivals_id_idx" ON "payload_locked_documents_rels" USING btree ("festivals_id");
  CREATE INDEX "payload_locked_documents_rels_redirects_id_idx" ON "payload_locked_documents_rels" USING btree ("redirects_id");
  CREATE INDEX "payload_locked_documents_rels_users_id_idx" ON "payload_locked_documents_rels" USING btree ("users_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_users_id_idx" ON "payload_preferences_rels" USING btree ("users_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "cafes_opening_times" CASCADE;
  DROP TABLE "cafes_closed_periods" CASCADE;
  DROP TABLE "cafes_extra_dates" CASCADE;
  DROP TABLE "cafes" CASCADE;
  DROP TABLE "cafes_locales" CASCADE;
  DROP TABLE "_cafes_v_version_opening_times" CASCADE;
  DROP TABLE "_cafes_v_version_closed_periods" CASCADE;
  DROP TABLE "_cafes_v_version_extra_dates" CASCADE;
  DROP TABLE "_cafes_v" CASCADE;
  DROP TABLE "_cafes_v_locales" CASCADE;
  DROP TABLE "festivals_dates" CASCADE;
  DROP TABLE "festivals" CASCADE;
  DROP TABLE "festivals_locales" CASCADE;
  DROP TABLE "_festivals_v_version_dates" CASCADE;
  DROP TABLE "_festivals_v" CASCADE;
  DROP TABLE "_festivals_v_locales" CASCADE;
  DROP TABLE "redirects" CASCADE;
  DROP TABLE "redirects_rels" CASCADE;
  DROP TABLE "users_sessions" CASCADE;
  DROP TABLE "users" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TYPE "public"."_locales";
  DROP TYPE "public"."enum_cafes_district";
  DROP TYPE "public"."enum_cafes_status";
  DROP TYPE "public"."enum__cafes_v_version_district";
  DROP TYPE "public"."enum__cafes_v_version_status";
  DROP TYPE "public"."enum__cafes_v_published_locale";
  DROP TYPE "public"."enum_festivals_district";
  DROP TYPE "public"."enum_festivals_status";
  DROP TYPE "public"."enum__festivals_v_version_district";
  DROP TYPE "public"."enum__festivals_v_version_status";
  DROP TYPE "public"."enum__festivals_v_published_locale";
  DROP TYPE "public"."enum_users_role";`)
}
