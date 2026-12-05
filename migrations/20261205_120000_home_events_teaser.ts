import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  // Additive only: text for the small events box under the home page service cards.
  await db.execute(sql`
  ALTER TABLE "home_page" ADD COLUMN IF NOT EXISTS "events_section_teaser_text" varchar;
  UPDATE "home_page" SET "events_section_teaser_text" = COALESCE("events_section_teaser_text", 'I also run regular workshops & events, in person and online. Take a look at what''s coming up, or get in touch to find out more.');`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "home_page" DROP COLUMN IF EXISTS "events_section_teaser_text";`)
}
