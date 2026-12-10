CREATE TABLE IF NOT EXISTS "news_settings" (
	"guild_id" text PRIMARY KEY NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"channel_id" text,
	"mention_role_id" text,
	"last_release_id" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
