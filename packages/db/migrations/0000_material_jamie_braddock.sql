CREATE ROLE "oche_app";--> statement-breakpoint
CREATE TABLE "players" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"name" text NOT NULL,
	"score" integer DEFAULT 0 NOT NULL,
	"photo_url" text,
	"position" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "players" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "score_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"player_id" uuid NOT NULL,
	"delta" integer NOT NULL,
	"new_score" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "score_events" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"title" text NOT NULL,
	"video_url" text,
	"video_poster" text,
	"hls_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "sessions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "players" ADD CONSTRAINT "players_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "score_events" ADD CONSTRAINT "score_events_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "players_session_idx" ON "players" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "score_events_player_idx" ON "score_events" USING btree ("player_id");--> statement-breakpoint
CREATE INDEX "sessions_owner_idx" ON "sessions" USING btree ("owner_id");--> statement-breakpoint
CREATE POLICY "players_select" ON "players" AS PERMISSIVE FOR SELECT TO "oche_app" USING (exists (select 1 from sessions s where s.id = "players"."session_id" and s.owner_id = current_setting('app.current_owner', true)::uuid));--> statement-breakpoint
CREATE POLICY "players_insert" ON "players" AS PERMISSIVE FOR INSERT TO "oche_app" WITH CHECK (exists (select 1 from sessions s where s.id = "players"."session_id" and s.owner_id = current_setting('app.current_owner', true)::uuid));--> statement-breakpoint
CREATE POLICY "players_update" ON "players" AS PERMISSIVE FOR UPDATE TO "oche_app" USING (exists (select 1 from sessions s where s.id = "players"."session_id" and s.owner_id = current_setting('app.current_owner', true)::uuid)) WITH CHECK (exists (select 1 from sessions s where s.id = "players"."session_id" and s.owner_id = current_setting('app.current_owner', true)::uuid));--> statement-breakpoint
CREATE POLICY "players_delete" ON "players" AS PERMISSIVE FOR DELETE TO "oche_app" USING (exists (select 1 from sessions s where s.id = "players"."session_id" and s.owner_id = current_setting('app.current_owner', true)::uuid));--> statement-breakpoint
CREATE POLICY "score_events_select" ON "score_events" AS PERMISSIVE FOR SELECT TO "oche_app" USING (exists (
      select 1 from players p join sessions s on s.id = p.session_id
      where p.id = "score_events"."player_id" and s.owner_id = current_setting('app.current_owner', true)::uuid));--> statement-breakpoint
CREATE POLICY "score_events_insert" ON "score_events" AS PERMISSIVE FOR INSERT TO "oche_app" WITH CHECK (exists (
      select 1 from players p join sessions s on s.id = p.session_id
      where p.id = "score_events"."player_id" and s.owner_id = current_setting('app.current_owner', true)::uuid));--> statement-breakpoint
CREATE POLICY "sessions_select" ON "sessions" AS PERMISSIVE FOR SELECT TO "oche_app" USING ("sessions"."owner_id" = current_setting('app.current_owner', true)::uuid);--> statement-breakpoint
CREATE POLICY "sessions_insert" ON "sessions" AS PERMISSIVE FOR INSERT TO "oche_app" WITH CHECK ("sessions"."owner_id" = current_setting('app.current_owner', true)::uuid);--> statement-breakpoint
CREATE POLICY "sessions_update" ON "sessions" AS PERMISSIVE FOR UPDATE TO "oche_app" USING ("sessions"."owner_id" = current_setting('app.current_owner', true)::uuid) WITH CHECK ("sessions"."owner_id" = current_setting('app.current_owner', true)::uuid);--> statement-breakpoint
CREATE POLICY "sessions_delete" ON "sessions" AS PERMISSIVE FOR DELETE TO "oche_app" USING ("sessions"."owner_id" = current_setting('app.current_owner', true)::uuid);