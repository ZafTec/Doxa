-- AlterTable
ALTER TABLE "Asset" ADD COLUMN     "sha256" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Asset_itemVariantId_sha256_key" ON "Asset"("itemVariantId", "sha256");
