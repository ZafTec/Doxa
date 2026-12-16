-- CreateEnum
CREATE TYPE "NotificationChannel" AS ENUM ('SMS', 'EMAIL');

-- CreateEnum
CREATE TYPE "NotificationStatus" AS ENUM ('LOGGED', 'SENT', 'FAILED');

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "deliveryWindowEnd" DATE,
ADD COLUMN     "deliveryWindowStart" DATE;

-- AlterTable
ALTER TABLE "OrderEvent" ADD COLUMN     "customerVisible" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "status" "OrderStatus";

-- CreateTable
CREATE TABLE "NotificationLog" (
    "id" TEXT NOT NULL,
    "orderId" TEXT,
    "template" TEXT NOT NULL,
    "channel" "NotificationChannel" NOT NULL,
    "recipient" TEXT NOT NULL,
    "subject" TEXT,
    "body" TEXT NOT NULL,
    "status" "NotificationStatus" NOT NULL,
    "provider" TEXT NOT NULL,
    "providerMessageId" TEXT,
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NotificationLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "NotificationLog_orderId_template_channel_idx" ON "NotificationLog"("orderId", "template", "channel");

-- CreateIndex
CREATE INDEX "NotificationLog_createdAt_idx" ON "NotificationLog"("createdAt");

-- AddForeignKey
ALTER TABLE "NotificationLog" ADD CONSTRAINT "NotificationLog_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Backfill: existing order history becomes a customer timeline.
UPDATE "OrderEvent" SET "status" = 'PENDING', "customerVisible" = true WHERE "type" = 'created';
UPDATE "OrderEvent" SET "customerVisible" = true,
  "status" = (CASE "message"
    WHEN 'Status: Received' THEN 'PENDING'
    WHEN 'Status: Confirmed' THEN 'CONFIRMED'
    WHEN 'Status: Out for delivery' THEN 'OUT_FOR_DELIVERY'
    WHEN 'Status: Delivered' THEN 'DELIVERED'
    WHEN 'Status: Cancelled' THEN 'CANCELLED'
  END)::"OrderStatus"
  WHERE "type" = 'status';
