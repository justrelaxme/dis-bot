CREATE TABLE IF NOT EXISTS "krillion_runs" (
	"id" serial PRIMARY KEY NOT NULL,
	"guild_id" text NOT NULL,
	"day_key" text NOT NULL,
	"mode" text DEFAULT 'daily' NOT NULL,
	"player_id" text NOT NULL,
	"player_name" text NOT NULL,
	"total_points" integer NOT NULL,
	"total_depth" integer NOT NULL,
	"rounds" integer DEFAULT 7 NOT NULL,
	"bracket_id" text NOT NULL,
	"streak" integer DEFAULT 1 NOT NULL,
	"answers_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"duration_ms" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "krillion_runs_daily_idx" ON "krillion_runs" USING btree ("guild_id","day_key","mode","total_depth");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "krillion_runs_player_idx" ON "krillion_runs" USING btree ("guild_id","player_id","created_at");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "krillion_answer_stats" (
	"guild_id" text NOT NULL,
	"prompt_id" text NOT NULL,
	"normalized_answer" text NOT NULL,
	"canonical_answer" text NOT NULL,
	"hit_count" integer DEFAULT 1 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "krillion_answer_stats_guild_id_prompt_id_normalized_answer_pk" PRIMARY KEY("guild_id","prompt_id","normalized_answer")
);
