CREATE TABLE "accounts" (
	"id" serial PRIMARY KEY,
	"account_name" varchar,
	"number" numeric,
	"owner" serial
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY,
	"username" varchar(80) NOT NULL,
	"password" varchar(80) NOT NULL
);
--> statement-breakpoint
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_owner_users_id_fkey" FOREIGN KEY ("owner") REFERENCES "users"("id");