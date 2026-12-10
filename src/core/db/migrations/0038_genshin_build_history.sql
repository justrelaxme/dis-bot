CREATE TABLE IF NOT EXISTS "genshin_build_history" (
  "uid" text NOT NULL,
  "avatar_id" integer NOT NULL,
  "build_hash" text NOT NULL,
  "level" integer DEFAULT 90 NOT NULL,
  "cons" integer DEFAULT 0 NOT NULL,
  "weapon_name" text DEFAULT '' NOT NULL,
  "sets_label" text DEFAULT '' NOT NULL,
  "total_cv" real DEFAULT 0 NOT NULL,
  "total_cv_full" real DEFAULT 0 NOT NULL,
  "avg_rv_pct" integer DEFAULT 0 NOT NULL,
  "fair_c0_dps" integer DEFAULT 0 NOT NULL,
  "account_dps" integer DEFAULT 0 NOT NULL,
  "recorded_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "genshin_build_history_uid_avatar_id_build_hash_pk" PRIMARY KEY("uid","avatar_id","build_hash")
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "genshin_build_history_lookup_idx" ON "genshin_build_history" USING btree ("uid","avatar_id","recorded_at");
