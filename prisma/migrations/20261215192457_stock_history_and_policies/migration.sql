-- The free-text returns policy moves from StoreSettings to its own PolicyPage
-- row (copied below before the column is dropped), so nothing is lost.
-- CreateEnum
CREATE TYPE "StockReason" AS ENUM ('ORDER', 'ORDER_CANCELLED', 'ADJUSTMENT', 'EDIT');

-- CreateEnum
CREATE TYPE "PolicySlug" AS ENUM ('RETURNS', 'SHIPPING', 'TERMS', 'PRIVACY');


-- CreateTable
CREATE TABLE "StockMovement" (
    "id" TEXT NOT NULL,
    "variantId" TEXT NOT NULL,
    "change" INTEGER NOT NULL,
    "stockAfter" INTEGER NOT NULL,
    "reason" "StockReason" NOT NULL,
    "orderId" TEXT,
    "orderNumber" TEXT,
    "note" TEXT,
    "actor" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StockMovement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PolicyPage" (
    "slug" "PolicySlug" NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "isDraft" BOOLEAN NOT NULL DEFAULT true,
    "updatedBy" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PolicyPage_pkey" PRIMARY KEY ("slug")
);

-- CreateIndex
CREATE INDEX "StockMovement_variantId_createdAt_idx" ON "StockMovement"("variantId", "createdAt");

-- CreateIndex
CREATE INDEX "StockMovement_createdAt_idx" ON "StockMovement"("createdAt");

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ItemVariant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Keep any returns policy already written in Store settings, as a draft page.
INSERT INTO "PolicyPage" ("slug", "title", "body", "isDraft", "updatedAt")
SELECT 'RETURNS', 'Returns and exchanges', "returnsPolicy", true, CURRENT_TIMESTAMP
FROM "StoreSettings"
WHERE "returnsPolicy" IS NOT NULL AND btrim("returnsPolicy") <> ''
ON CONFLICT ("slug") DO NOTHING;

-- AlterTable
ALTER TABLE "StoreSettings" DROP COLUMN "returnsPolicy",
ADD COLUMN     "lowStockThreshold" INTEGER NOT NULL DEFAULT 3;
