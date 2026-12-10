CREATE TABLE IF NOT EXISTS "genshin_roster_snapshots" (
  "uid" text NOT NULL,
  "avatar_id" integer NOT NULL,
  "nickname" text DEFAULT '' NOT NULL,
  "ar" integer DEFAULT 0 NOT NULL,
  "build_json" jsonb NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "genshin_roster_snapshots_uid_avatar_id_pk" PRIMARY KEY("uid","avatar_id")
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "genshin_roster_snapshots_uid_idx" ON "genshin_roster_snapshots" USING btree ("uid");
