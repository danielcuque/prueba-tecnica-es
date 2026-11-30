CREATE TYPE "public"."user_role" AS ENUM('admin', 'manager');--> statement-breakpoint
CREATE TABLE "categories" (
	"code" varchar(20) PRIMARY KEY NOT NULL,
	"name" varchar(100) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "import_rows" (
	"id" serial PRIMARY KEY NOT NULL,
	"line_number" integer NOT NULL,
	"source_id" varchar(50),
	"upc_code" varchar(50),
	"status" varchar(20) NOT NULL,
	"reason_code" varchar(50),
	"reason" text,
	"raw" text NOT NULL,
	"imported_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" serial PRIMARY KEY NOT NULL,
	"source_id" integer,
	"upc_code" varchar(12) NOT NULL,
	"upc_description" varchar(255) DEFAULT '' NOT NULL,
	"sub_category_code" varchar(20) NOT NULL,
	"date_added" timestamp with time zone NOT NULL,
	"updated_date" timestamp with time zone NOT NULL,
	"added_by" varchar(255) NOT NULL,
	"modified_by" varchar(255) NOT NULL,
	CONSTRAINT "products_upc_code_key" UNIQUE("upc_code"),
	CONSTRAINT "products_upc_code_format_chk" CHECK ("products"."upc_code" ~ '^[0-9]{12}$'),
	CONSTRAINT "products_dates_chk" CHECK ("products"."updated_date" >= "products"."date_added")
);
--> statement-breakpoint
CREATE TABLE "sub_categories" (
	"code" varchar(20) PRIMARY KEY NOT NULL,
	"name" varchar(100) NOT NULL,
	"category_code" varchar(20) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"username" varchar(255) NOT NULL,
	"password_hash" text NOT NULL,
	"role" "user_role" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_username_key" UNIQUE("username")
);
--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_sub_category_code_sub_categories_code_fk" FOREIGN KEY ("sub_category_code") REFERENCES "public"."sub_categories"("code") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sub_categories" ADD CONSTRAINT "sub_categories_category_code_categories_code_fk" FOREIGN KEY ("category_code") REFERENCES "public"."categories"("code") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "products_sub_category_code_idx" ON "products" USING btree ("sub_category_code");--> statement-breakpoint
CREATE INDEX "sub_categories_category_code_idx" ON "sub_categories" USING btree ("category_code");