CREATE TABLE "receipts" (
	"payment_id" text PRIMARY KEY NOT NULL,
	"number" integer GENERATED ALWAYS AS IDENTITY (sequence name "receipts_number_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 100001 CACHE 1),
	"issued_at" timestamp with time zone DEFAULT now() NOT NULL
);
