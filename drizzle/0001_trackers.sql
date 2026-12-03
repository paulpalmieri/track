CREATE TABLE "events" (
	"id" serial PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"date" date NOT NULL,
	"at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "limits" (
	"kind" text PRIMARY KEY NOT NULL,
	"period" text NOT NULL,
	"max" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "moods" (
	"date" date PRIMARY KEY NOT NULL,
	"mood" integer,
	"energy" integer,
	"note" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "moods_mood_range" CHECK ("moods"."mood" between 1 and 5),
	CONSTRAINT "moods_energy_range" CHECK ("moods"."energy" between 1 and 5)
);
--> statement-breakpoint
CREATE TABLE "waists" (
	"date" date PRIMARY KEY NOT NULL,
	"cm" double precision NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "events_kind_date_idx" ON "events" USING btree ("kind","date");