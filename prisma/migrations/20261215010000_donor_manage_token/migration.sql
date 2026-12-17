-- Private link token so a donor can view or remove their own registration.
ALTER TABLE "donors" ADD COLUMN "manage_token" TEXT;
UPDATE "donors" SET "manage_token" = replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '') WHERE "manage_token" IS NULL;
ALTER TABLE "donors" ALTER COLUMN "manage_token" SET NOT NULL;
CREATE UNIQUE INDEX "donors_manage_token_key" ON "donors"("manage_token");
