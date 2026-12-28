-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "CompanyRole" AS ENUM ('PRODUCER', 'BUYER');

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'BUYER_MANAGER', 'PRODUCER_OPS', 'APPROVER');

-- CreateEnum
CREATE TYPE "MaterialCondition" AS ENUM ('GRADE_A_NEW_OFFCUT', 'GRADE_B_MINOR_DEFECT', 'NEEDS_SORTING');

-- CreateEnum
CREATE TYPE "RequirementStatus" AS ENUM ('ACTIVE', 'PAUSED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ListingStatus" AS ENUM ('DRAFT', 'PARSING', 'NEEDS_REVIEW', 'ACTIVE', 'RESERVED', 'CLOSED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "ReviewStatus" AS ENUM ('PENDING', 'CONFIRMED', 'FAILED');

-- CreateEnum
CREATE TYPE "AgentRole" AS ENUM ('PRODUCER_AGENT', 'BUYER_AGENT', 'SYSTEM');

-- CreateEnum
CREATE TYPE "OfferProposerRole" AS ENUM ('PRODUCER_AGENT', 'BUYER_AGENT', 'HUMAN_OVERRIDE');

-- CreateEnum
CREATE TYPE "OfferStatus" AS ENUM ('PROPOSED', 'COUNTERED', 'ACCEPTED', 'REJECTED', 'SUPERSEDED');

-- CreateEnum
CREATE TYPE "DealStatus" AS ENUM ('CREATED', 'MATCHED', 'NEGOTIATING', 'ECONOMIC_REVIEW', 'AGREED', 'PENDING_APPROVAL', 'EXECUTED', 'NO_MATCH', 'NEEDS_INFORMATION', 'NEEDS_HUMAN', 'FAILED', 'REJECTED', 'CANCELLED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "ApprovalDecision" AS ENUM ('APPROVED', 'REJECTED', 'INVALIDATED');

-- CreateEnum
CREATE TYPE "DraftStatus" AS ENUM ('DRAFT', 'READY_FOR_APPROVAL', 'EXECUTED', 'VOID');

-- CreateTable
CREATE TABLE "Company" (
    "company_id" UUID NOT NULL,
    "company_name" TEXT NOT NULL,
    "industry" TEXT NOT NULL,
    "roles" "CompanyRole"[],
    "city" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "is_demo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Company_pkey" PRIMARY KEY ("company_id")
);

-- CreateTable
CREATE TABLE "User" (
    "user_id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "demo_id" TEXT NOT NULL,
    "role" "UserRole" NOT NULL,
    "permissions" TEXT[] DEFAULT ARRAY[]::TEXT[],

    CONSTRAINT "User_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "MaterialRequirement" (
    "requirement_id" UUID NOT NULL,
    "buyer_company_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "target_material" TEXT NOT NULL,
    "accepted_alternatives" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "composition_min_pct" INTEGER NOT NULL,
    "composition_max_pct" INTEGER NOT NULL,
    "acceptable_condition" "MaterialCondition" NOT NULL,
    "min_qty" DOUBLE PRECISION NOT NULL,
    "max_qty" DOUBLE PRECISION NOT NULL,
    "max_price_private" INTEGER NOT NULL,
    "destination_city" TEXT NOT NULL,
    "delivery_radius_km" INTEGER NOT NULL,
    "processing_capability" TEXT NOT NULL,
    "comparable_alternative_unit_cost" INTEGER,
    "status" "RequirementStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MaterialRequirement_pkey" PRIMARY KEY ("requirement_id")
);

-- CreateTable
CREATE TABLE "WasteListing" (
    "listing_id" UUID NOT NULL,
    "producer_company_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "material_type" TEXT NOT NULL,
    "composition" TEXT NOT NULL,
    "primary_fiber_pct" INTEGER,
    "quantity" DOUBLE PRECISION NOT NULL,
    "unit" TEXT NOT NULL DEFAULT 'kg',
    "condition" "MaterialCondition" NOT NULL,
    "dimensions_form" TEXT NOT NULL,
    "contamination" TEXT NOT NULL,
    "availability_date" TIMESTAMP(3) NOT NULL,
    "origin_city" TEXT NOT NULL,
    "asking_price_private" INTEGER NOT NULL,
    "initial_offer_price" INTEGER NOT NULL,
    "preparation_cost" INTEGER NOT NULL DEFAULT 0,
    "disposal_cost_saved" INTEGER NOT NULL DEFAULT 0,
    "status" "ListingStatus" NOT NULL DEFAULT 'DRAFT',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WasteListing_pkey" PRIMARY KEY ("listing_id")
);

-- CreateTable
CREATE TABLE "WasteDocument" (
    "document_id" UUID NOT NULL,
    "listing_id" UUID NOT NULL,
    "file_name" TEXT NOT NULL,
    "file_type" TEXT NOT NULL,
    "parsed_payload" JSONB NOT NULL,
    "field_confidence" JSONB NOT NULL,
    "review_status" "ReviewStatus" NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WasteDocument_pkey" PRIMARY KEY ("document_id")
);

-- CreateTable
CREATE TABLE "LogisticsTariff" (
    "tariff_id" UUID NOT NULL,
    "tariff_version" TEXT NOT NULL,
    "origin_city" TEXT NOT NULL,
    "destination_city" TEXT NOT NULL,
    "distance_km" INTEGER NOT NULL,
    "rate_per_kg" INTEGER NOT NULL,
    "min_charge" INTEGER NOT NULL,
    "est_lead_days" INTEGER NOT NULL,

    CONSTRAINT "LogisticsTariff_pkey" PRIMARY KEY ("tariff_id")
);

-- CreateTable
CREATE TABLE "MatchCandidate" (
    "match_id" UUID NOT NULL,
    "listing_id" UUID NOT NULL,
    "requirement_id" UUID NOT NULL,
    "hard_filter_passed" BOOLEAN NOT NULL,
    "filter_reasons" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "score" DOUBLE PRECISION NOT NULL,
    "score_breakdown" JSONB NOT NULL,
    "gaps" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "repurposing_hypothesis" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MatchCandidate_pkey" PRIMARY KEY ("match_id")
);

-- CreateTable
CREATE TABLE "DealRoom" (
    "deal_id" UUID NOT NULL,
    "listing_id" UUID NOT NULL,
    "requirement_id" UUID NOT NULL,
    "producer_company_id" UUID NOT NULL,
    "buyer_company_id" UUID NOT NULL,
    "status" "DealStatus" NOT NULL DEFAULT 'CREATED',
    "current_terms_version" INTEGER NOT NULL DEFAULT 0,
    "round_count" INTEGER NOT NULL DEFAULT 0,
    "max_rounds" INTEGER NOT NULL DEFAULT 3,
    "close_reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DealRoom_pkey" PRIMARY KEY ("deal_id")
);

-- CreateTable
CREATE TABLE "OfferVersion" (
    "offer_id" UUID NOT NULL,
    "deal_id" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "proposer_role" "OfferProposerRole" NOT NULL,
    "unit_price" INTEGER NOT NULL,
    "quantity" DOUBLE PRECISION NOT NULL,
    "processing_cost" INTEGER NOT NULL,
    "quality_terms" TEXT NOT NULL,
    "delivery_terms" TEXT NOT NULL,
    "rationale" TEXT NOT NULL,
    "status" "OfferStatus" NOT NULL DEFAULT 'PROPOSED',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OfferVersion_pkey" PRIMARY KEY ("offer_id")
);

-- CreateTable
CREATE TABLE "AgentMessage" (
    "message_id" UUID NOT NULL,
    "deal_id" UUID NOT NULL,
    "round_number" INTEGER NOT NULL,
    "agent_role" "AgentRole" NOT NULL,
    "message" TEXT NOT NULL,
    "structured_offer" JSONB,
    "requested_action" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AgentMessage_pkey" PRIMARY KEY ("message_id")
);

-- CreateTable
CREATE TABLE "ToolExecutionLog" (
    "log_id" UUID NOT NULL,
    "deal_id" UUID,
    "listing_id" UUID,
    "agent_role" TEXT NOT NULL,
    "llm_provider" TEXT NOT NULL,
    "tool_name" TEXT NOT NULL,
    "sanitized_input" JSONB NOT NULL,
    "sanitized_output" JSONB NOT NULL,
    "duration_ms" INTEGER NOT NULL,
    "success" BOOLEAN NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ToolExecutionLog_pkey" PRIMARY KEY ("log_id")
);

-- CreateTable
CREATE TABLE "EconomicSnapshot" (
    "snapshot_id" UUID NOT NULL,
    "deal_id" UUID NOT NULL,
    "terms_version" INTEGER NOT NULL,
    "tariff_version" TEXT NOT NULL,
    "quantity" DOUBLE PRECISION NOT NULL,
    "unit_price" INTEGER NOT NULL,
    "material_value" INTEGER NOT NULL,
    "logistics_cost" INTEGER NOT NULL,
    "processing_cost" INTEGER NOT NULL,
    "buyer_landed_cost" INTEGER NOT NULL,
    "comparable_alternative_cost" INTEGER,
    "buyer_estimated_savings" INTEGER,
    "producer_net_benefit" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EconomicSnapshot_pkey" PRIMARY KEY ("snapshot_id")
);

-- CreateTable
CREATE TABLE "Approval" (
    "approval_id" UUID NOT NULL,
    "deal_id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "approver_user_id" UUID NOT NULL,
    "decision" "ApprovalDecision" NOT NULL,
    "terms_version" INTEGER NOT NULL,
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Approval_pkey" PRIMARY KEY ("approval_id")
);

-- CreateTable
CREATE TABLE "AgreementDraft" (
    "agreement_id" UUID NOT NULL,
    "deal_id" UUID NOT NULL,
    "terms_version" INTEGER NOT NULL,
    "document_uri" TEXT NOT NULL,
    "checklist_verified" BOOLEAN NOT NULL DEFAULT false,
    "status" "DraftStatus" NOT NULL DEFAULT 'DRAFT',
    "generated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AgreementDraft_pkey" PRIMARY KEY ("agreement_id")
);

-- CreateIndex
CREATE INDEX "Company_city_idx" ON "Company"("city");

-- CreateIndex
CREATE UNIQUE INDEX "User_demo_id_key" ON "User"("demo_id");

-- CreateIndex
CREATE INDEX "User_company_id_idx" ON "User"("company_id");

-- CreateIndex
CREATE INDEX "MaterialRequirement_buyer_company_id_status_idx" ON "MaterialRequirement"("buyer_company_id", "status");

-- CreateIndex
CREATE INDEX "MaterialRequirement_target_material_destination_city_idx" ON "MaterialRequirement"("target_material", "destination_city");

-- CreateIndex
CREATE INDEX "WasteListing_producer_company_id_status_idx" ON "WasteListing"("producer_company_id", "status");

-- CreateIndex
CREATE INDEX "WasteListing_material_type_origin_city_status_idx" ON "WasteListing"("material_type", "origin_city", "status");

-- CreateIndex
CREATE INDEX "WasteDocument_listing_id_review_status_idx" ON "WasteDocument"("listing_id", "review_status");

-- CreateIndex
CREATE UNIQUE INDEX "LogisticsTariff_tariff_version_origin_city_destination_city_key" ON "LogisticsTariff"("tariff_version", "origin_city", "destination_city");

-- CreateIndex
CREATE INDEX "MatchCandidate_listing_id_score_idx" ON "MatchCandidate"("listing_id", "score");

-- CreateIndex
CREATE INDEX "MatchCandidate_requirement_id_score_idx" ON "MatchCandidate"("requirement_id", "score");

-- CreateIndex
CREATE INDEX "DealRoom_buyer_company_id_status_updated_at_idx" ON "DealRoom"("buyer_company_id", "status", "updated_at");

-- CreateIndex
CREATE INDEX "DealRoom_producer_company_id_status_updated_at_idx" ON "DealRoom"("producer_company_id", "status", "updated_at");

-- CreateIndex
CREATE UNIQUE INDEX "OfferVersion_deal_id_version_key" ON "OfferVersion"("deal_id", "version");

-- CreateIndex
CREATE INDEX "AgentMessage_deal_id_round_number_created_at_idx" ON "AgentMessage"("deal_id", "round_number", "created_at");

-- CreateIndex
CREATE INDEX "ToolExecutionLog_deal_id_created_at_idx" ON "ToolExecutionLog"("deal_id", "created_at");

-- CreateIndex
CREATE INDEX "ToolExecutionLog_listing_id_created_at_idx" ON "ToolExecutionLog"("listing_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "EconomicSnapshot_deal_id_terms_version_key" ON "EconomicSnapshot"("deal_id", "terms_version");

-- CreateIndex
CREATE INDEX "Approval_deal_id_company_id_terms_version_created_at_idx" ON "Approval"("deal_id", "company_id", "terms_version", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "AgreementDraft_deal_id_terms_version_key" ON "AgreementDraft"("deal_id", "terms_version");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "Company"("company_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MaterialRequirement" ADD CONSTRAINT "MaterialRequirement_buyer_company_id_fkey" FOREIGN KEY ("buyer_company_id") REFERENCES "Company"("company_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WasteListing" ADD CONSTRAINT "WasteListing_producer_company_id_fkey" FOREIGN KEY ("producer_company_id") REFERENCES "Company"("company_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WasteDocument" ADD CONSTRAINT "WasteDocument_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "WasteListing"("listing_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchCandidate" ADD CONSTRAINT "MatchCandidate_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "WasteListing"("listing_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchCandidate" ADD CONSTRAINT "MatchCandidate_requirement_id_fkey" FOREIGN KEY ("requirement_id") REFERENCES "MaterialRequirement"("requirement_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DealRoom" ADD CONSTRAINT "DealRoom_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "WasteListing"("listing_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DealRoom" ADD CONSTRAINT "DealRoom_requirement_id_fkey" FOREIGN KEY ("requirement_id") REFERENCES "MaterialRequirement"("requirement_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DealRoom" ADD CONSTRAINT "DealRoom_producer_company_id_fkey" FOREIGN KEY ("producer_company_id") REFERENCES "Company"("company_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DealRoom" ADD CONSTRAINT "DealRoom_buyer_company_id_fkey" FOREIGN KEY ("buyer_company_id") REFERENCES "Company"("company_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OfferVersion" ADD CONSTRAINT "OfferVersion_deal_id_fkey" FOREIGN KEY ("deal_id") REFERENCES "DealRoom"("deal_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgentMessage" ADD CONSTRAINT "AgentMessage_deal_id_fkey" FOREIGN KEY ("deal_id") REFERENCES "DealRoom"("deal_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ToolExecutionLog" ADD CONSTRAINT "ToolExecutionLog_deal_id_fkey" FOREIGN KEY ("deal_id") REFERENCES "DealRoom"("deal_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ToolExecutionLog" ADD CONSTRAINT "ToolExecutionLog_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "WasteListing"("listing_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EconomicSnapshot" ADD CONSTRAINT "EconomicSnapshot_deal_id_fkey" FOREIGN KEY ("deal_id") REFERENCES "DealRoom"("deal_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EconomicSnapshot" ADD CONSTRAINT "EconomicSnapshot_deal_id_terms_version_fkey" FOREIGN KEY ("deal_id", "terms_version") REFERENCES "OfferVersion"("deal_id", "version") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Approval" ADD CONSTRAINT "Approval_deal_id_fkey" FOREIGN KEY ("deal_id") REFERENCES "DealRoom"("deal_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Approval" ADD CONSTRAINT "Approval_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "Company"("company_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Approval" ADD CONSTRAINT "Approval_approver_user_id_fkey" FOREIGN KEY ("approver_user_id") REFERENCES "User"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgreementDraft" ADD CONSTRAINT "AgreementDraft_deal_id_fkey" FOREIGN KEY ("deal_id") REFERENCES "DealRoom"("deal_id") ON DELETE CASCADE ON UPDATE CASCADE;
