ALTER TABLE "news_settings" ADD COLUMN IF NOT EXISTS "meta_enabled" boolean DEFAULT true NOT NULL;
ALTER TABLE "news_settings" ADD COLUMN IF NOT EXISTS "wrapped_enabled" boolean DEFAULT true NOT NULL;
ALTER TABLE "news_settings" ADD COLUMN IF NOT EXISTS "last_patch_gids" jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE "news_settings" ADD COLUMN IF NOT EXISTS "last_meta_snapshot" jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE "news_settings" ADD COLUMN IF NOT EXISTS "last_wrapped_week" text;
