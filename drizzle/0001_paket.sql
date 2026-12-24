ALTER TABLE "attempts" ADD COLUMN "paket" integer;--> statement-breakpoint
-- Simulasi lama diberi nomor paket menurut urutannya, supaya kemajuan pengguna tidak hilang.
UPDATE "attempts" SET "paket" = n.urut
FROM (
  SELECT "id", row_number() OVER (PARTITION BY "user_id" ORDER BY "started_at") AS urut
  FROM "attempts" WHERE "mode" = 'simulation'
) n
WHERE "attempts"."id" = n."id" AND n.urut <= 6;
