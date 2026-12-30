ALTER TABLE "AgreementDraft" ADD COLUMN "pdf_bytes" BYTEA, ADD COLUMN "pdf_sha256" TEXT;
CREATE TABLE "CostReview" (
  "deal_id" UUID PRIMARY KEY REFERENCES "DealRoom"("deal_id") ON DELETE CASCADE ON UPDATE CASCADE,
  "quantity" DOUBLE PRECISION NOT NULL,
  "unit_price" INTEGER NOT NULL,
  "material_value" INTEGER NOT NULL,
  "logistics_cost" INTEGER NOT NULL,
  "processing_cost" INTEGER NOT NULL,
  "buyer_landed_cost" INTEGER NOT NULL,
  "comparable_alternative_cost" INTEGER,
  "buyer_estimated_savings" INTEGER,
  "producer_net_benefit" INTEGER NOT NULL
);
