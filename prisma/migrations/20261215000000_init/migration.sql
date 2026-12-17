-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "BloodGroup" AS ENUM ('A_POS', 'A_NEG', 'B_POS', 'B_NEG', 'AB_POS', 'AB_NEG', 'O_POS', 'O_NEG');

-- CreateEnum
CREATE TYPE "CoordinatorRole" AS ENUM ('ADMIN', 'COORDINATOR');

-- CreateEnum
CREATE TYPE "Urgency" AS ENUM ('NORMAL', 'URGENT', 'CRITICAL');

-- CreateEnum
CREATE TYPE "RequestStatus" AS ENUM ('OPEN', 'FULFILLED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "Channel" AS ENUM ('WHATSAPP', 'SMS', 'EMAIL');

-- CreateEnum
CREATE TYPE "ResponseStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED', 'NO_ANSWER');

-- CreateTable
CREATE TABLE "areas" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "areas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "coordinators" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "role" "CoordinatorRole" NOT NULL DEFAULT 'COORDINATOR',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "coordinators_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "donors" (
    "id" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "blood_group" "BloodGroup" NOT NULL,
    "area_id" INTEGER NOT NULL,
    "date_of_birth" DATE NOT NULL,
    "last_donation_date" DATE,
    "eligible_from" DATE,
    "is_available" BOOLEAN NOT NULL DEFAULT true,
    "consent_given_at" TIMESTAMP(3) NOT NULL,
    "consent_version" TEXT NOT NULL,
    "health_declared_at" TIMESTAMP(3) NOT NULL,
    "phone_verified_at" TIMESTAMP(3),
    "donation_verified" BOOLEAN NOT NULL DEFAULT false,
    "withdrawn_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "donors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "donation_logs" (
    "id" TEXT NOT NULL,
    "donor_id" TEXT NOT NULL,
    "donated_on" DATE NOT NULL,
    "cooldown_until" DATE NOT NULL,
    "notes" TEXT,
    "recorded_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "donation_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "blood_requests" (
    "id" TEXT NOT NULL,
    "blood_group" "BloodGroup" NOT NULL,
    "units_needed" INTEGER NOT NULL,
    "hospital_or_location" TEXT NOT NULL,
    "urgency" "Urgency" NOT NULL DEFAULT 'NORMAL',
    "status" "RequestStatus" NOT NULL DEFAULT 'OPEN',
    "needed_by" TIMESTAMP(3),
    "contact_name" TEXT,
    "contact_phone" TEXT,
    "created_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "blood_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "outreach_logs" (
    "id" TEXT NOT NULL,
    "request_id" TEXT NOT NULL,
    "donor_id" TEXT NOT NULL,
    "channel" "Channel" NOT NULL,
    "sent_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "response_status" "ResponseStatus" NOT NULL DEFAULT 'PENDING',
    "responded_at" TIMESTAMP(3),
    "response_token" TEXT NOT NULL,

    CONSTRAINT "outreach_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "coordinator_id" TEXT,
    "action" TEXT NOT NULL,
    "details" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "areas_name_key" ON "areas"("name");

-- CreateIndex
CREATE UNIQUE INDEX "coordinators_email_key" ON "coordinators"("email");

-- CreateIndex
CREATE UNIQUE INDEX "donors_phone_key" ON "donors"("phone");

-- CreateIndex
CREATE INDEX "donors_blood_group_is_available_eligible_from_idx" ON "donors"("blood_group", "is_available", "eligible_from");

-- CreateIndex
CREATE INDEX "donors_area_id_idx" ON "donors"("area_id");

-- CreateIndex
CREATE INDEX "donation_logs_donor_id_donated_on_idx" ON "donation_logs"("donor_id", "donated_on");

-- CreateIndex
CREATE INDEX "blood_requests_status_blood_group_idx" ON "blood_requests"("status", "blood_group");

-- CreateIndex
CREATE UNIQUE INDEX "outreach_logs_response_token_key" ON "outreach_logs"("response_token");

-- CreateIndex
CREATE INDEX "outreach_logs_donor_id_sent_at_idx" ON "outreach_logs"("donor_id", "sent_at");

-- CreateIndex
CREATE UNIQUE INDEX "outreach_logs_request_id_donor_id_key" ON "outreach_logs"("request_id", "donor_id");

-- CreateIndex
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at");

-- AddForeignKey
ALTER TABLE "donors" ADD CONSTRAINT "donors_area_id_fkey" FOREIGN KEY ("area_id") REFERENCES "areas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "donation_logs" ADD CONSTRAINT "donation_logs_donor_id_fkey" FOREIGN KEY ("donor_id") REFERENCES "donors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "donation_logs" ADD CONSTRAINT "donation_logs_recorded_by_id_fkey" FOREIGN KEY ("recorded_by_id") REFERENCES "coordinators"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blood_requests" ADD CONSTRAINT "blood_requests_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "coordinators"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outreach_logs" ADD CONSTRAINT "outreach_logs_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "blood_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outreach_logs" ADD CONSTRAINT "outreach_logs_donor_id_fkey" FOREIGN KEY ("donor_id") REFERENCES "donors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_coordinator_id_fkey" FOREIGN KEY ("coordinator_id") REFERENCES "coordinators"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Extra constraints Prisma cannot express in schema.prisma

-- Sri Lankan numbers only, stored in E.164: +94 followed by 9 digits.
ALTER TABLE "donors" ADD CONSTRAINT "donors_phone_e164_chk"
  CHECK ("phone" ~ '^\+94[0-9]{9}$');

-- A donor's next eligible day can never be before their last donation.
ALTER TABLE "donors" ADD CONSTRAINT "donors_eligible_after_donation_chk"
  CHECK ("eligible_from" IS NULL OR "last_donation_date" IS NULL OR "eligible_from" > "last_donation_date");

ALTER TABLE "donation_logs" ADD CONSTRAINT "donation_logs_cooldown_after_donation_chk"
  CHECK ("cooldown_until" > "donated_on");

ALTER TABLE "blood_requests" ADD CONSTRAINT "blood_requests_units_positive_chk"
  CHECK ("units_needed" > 0);
