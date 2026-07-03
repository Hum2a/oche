CREATE TABLE "api_keys" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid NOT NULL,
	"label" text NOT NULL,
	"key_hash" text NOT NULL,
	"key_prefix" text NOT NULL,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "api_keys_key_hash_unique" UNIQUE("key_hash")
);
--> statement-breakpoint
ALTER TABLE "api_keys" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE INDEX "api_keys_owner_idx" ON "api_keys" USING btree ("owner_id");--> statement-breakpoint
CREATE POLICY "api_keys_select" ON "api_keys" AS PERMISSIVE FOR SELECT TO "oche_app" USING ("api_keys"."owner_id" = current_setting('app.current_owner', true)::uuid OR (api_keys.key_hash = current_setting('app.api_key_hash', true) AND "api_keys"."revoked_at" IS NULL));--> statement-breakpoint
CREATE POLICY "api_keys_insert" ON "api_keys" AS PERMISSIVE FOR INSERT TO "oche_app" WITH CHECK ("api_keys"."owner_id" = current_setting('app.current_owner', true)::uuid);--> statement-breakpoint
CREATE POLICY "api_keys_update" ON "api_keys" AS PERMISSIVE FOR UPDATE TO "oche_app" USING ("api_keys"."owner_id" = current_setting('app.current_owner', true)::uuid) WITH CHECK ("api_keys"."owner_id" = current_setting('app.current_owner', true)::uuid);--> statement-breakpoint
CREATE POLICY "api_keys_delete" ON "api_keys" AS PERMISSIVE FOR DELETE TO "oche_app" USING ("api_keys"."owner_id" = current_setting('app.current_owner', true)::uuid);
