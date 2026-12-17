-- Admin accounts sign in with email + password (stored as a scrypt hash).
ALTER TABLE "coordinators" ADD COLUMN "password_hash" TEXT;
