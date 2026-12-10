ALTER TABLE "news_settings" ADD COLUMN IF NOT EXISTS "promos_enabled" boolean DEFAULT true NOT NULL;
ALTER TABLE "news_settings" ADD COLUMN IF NOT EXISTS "recaps_enabled" boolean DEFAULT true NOT NULL;
ALTER TABLE "news_settings" ADD COLUMN IF NOT EXISTS "live_bets_enabled" boolean DEFAULT true NOT NULL;
ALTER TABLE "news_settings" ADD COLUMN IF NOT EXISTS "last_genshin_reminder" text;

CREATE TABLE IF NOT EXISTS "genshin_promo_sent" (
	"guild_id" text NOT NULL,
	"code" text NOT NULL,
	"rewards" text DEFAULT '' NOT NULL,
	"sent_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "genshin_promo_sent_guild_id_code_pk" PRIMARY KEY("guild_id","code")
);

CREATE TABLE IF NOT EXISTS "deadlock_snapshots" (
	"id" serial PRIMARY KEY NOT NULL,
	"guild_id" text NOT NULL,
	"account_id" integer NOT NULL,
	"day_key" text NOT NULL,
	"rank_badge" integer,
	"rank_label" text DEFAULT '' NOT NULL,
	"rank_score" integer DEFAULT 0 NOT NULL,
	"matches" integer DEFAULT 0 NOT NULL,
	"winrate" real DEFAULT 0 NOT NULL,
	"kda" real DEFAULT 0 NOT NULL,
	"spm" integer DEFAULT 0 NOT NULL,
	"top_hero" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "deadlock_snapshots_day_uq" UNIQUE("guild_id","account_id","day_key")
);
CREATE INDEX IF NOT EXISTS "deadlock_snapshots_lookup_idx" ON "deadlock_snapshots" ("guild_id","account_id","day_key");

CREATE TABLE IF NOT EXISTS "deadlock_recap_state" (
	"guild_id" text NOT NULL,
	"account_id" integer NOT NULL,
	"last_match_id" bigint DEFAULT 0 NOT NULL,
	"last_rank_badge" integer,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "deadlock_recap_state_guild_id_account_id_pk" PRIMARY KEY("guild_id","account_id")
);

CREATE TABLE IF NOT EXISTS "deadlock_player_notes" (
	"guild_id" text NOT NULL,
	"target_account_id" integer NOT NULL,
	"target_name" text DEFAULT '' NOT NULL,
	"tag" text DEFAULT 'note' NOT NULL,
	"note" text NOT NULL,
	"author_name" text DEFAULT '' NOT NULL,
	"wins_with" integer DEFAULT 0 NOT NULL,
	"losses_with" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "deadlock_player_notes_guild_id_target_account_id_pk" PRIMARY KEY("guild_id","target_account_id")
);

CREATE TABLE IF NOT EXISTS "deadlock_live_bets" (
	"guild_id" text NOT NULL,
	"match_id" bigint NOT NULL,
	"account_id" integer NOT NULL,
	"player_user_id" text,
	"player_name" text NOT NULL,
	"hero_name" text DEFAULT '' NOT NULL,
	"side" text DEFAULT 'amber' NOT NULL,
	"channel_id" text NOT NULL,
	"message_id" text NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"won" boolean,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"settled_at" timestamp with time zone,
	CONSTRAINT "deadlock_live_bets_guild_id_match_id_account_id_pk" PRIMARY KEY("guild_id","match_id","account_id")
);
CREATE INDEX IF NOT EXISTS "deadlock_live_bets_status_idx" ON "deadlock_live_bets" ("status","created_at");

CREATE TABLE IF NOT EXISTS "deadlock_live_bet_picks" (
	"guild_id" text NOT NULL,
	"match_id" bigint NOT NULL,
	"account_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"pick" text NOT NULL,
	"coins_awarded" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "deadlock_live_bet_picks_guild_id_match_id_account_id_user_id_pk" PRIMARY KEY("guild_id","match_id","account_id","user_id")
);
