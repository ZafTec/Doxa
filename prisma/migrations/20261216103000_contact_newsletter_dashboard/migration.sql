-- CreateEnum
CREATE TYPE "MessageStatus" AS ENUM ('NEW', 'READ', 'REPLIED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "SubscriberStatus" AS ENUM ('PENDING', 'SUBSCRIBED', 'UNSUBSCRIBED');

-- CreateEnum
CREATE TYPE "SubscriberSource" AS ENUM ('FOOTER', 'NEWSLETTER_PAGE', 'CONTACT_PAGE', 'CONTACT_FORM', 'CHECKOUT', 'ADMIN');

-- DropIndex
DROP INDEX "ContactMessage_handled_createdAt_idx";

-- AlterTable
ALTER TABLE "ContactMessage" ADD COLUMN     "newsletterOptIn" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "orderNumber" TEXT,
ADD COLUMN     "readAt" TIMESTAMP(3),
ADD COLUMN     "repliedAt" TIMESTAMP(3),
ADD COLUMN     "repliedBy" TEXT,
ADD COLUMN     "status" "MessageStatus" NOT NULL DEFAULT 'NEW',
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Carry the old handled flag over, then drop it.
UPDATE "ContactMessage" SET "status" = CASE WHEN "handled" THEN 'REPLIED'::"MessageStatus" ELSE 'NEW'::"MessageStatus" END;
ALTER TABLE "ContactMessage" DROP COLUMN "handled";

-- AlterTable
ALTER TABLE "NewsletterSubscriber" ADD COLUMN     "confirmToken" TEXT,
ADD COLUMN     "confirmedAt" TIMESTAMP(3),
ADD COLUMN     "consentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "consentText" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "source" "SubscriberSource" NOT NULL DEFAULT 'NEWSLETTER_PAGE',
ADD COLUMN     "status" "SubscriberStatus" NOT NULL DEFAULT 'SUBSCRIBED',
ADD COLUMN     "unsubscribeToken" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
ADD COLUMN     "unsubscribedAt" TIMESTAMP(3),
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Earlier sign-ups came from the plain Join form: they agreed when they signed up.
UPDATE "NewsletterSubscriber" SET "consentAt" = "createdAt", "confirmedAt" = "createdAt", "consentText" = 'Joined from the newsletter form (before consent wording was recorded)';
ALTER TABLE "NewsletterSubscriber" ALTER COLUMN "unsubscribeToken" DROP DEFAULT;

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "marketingOptIn" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "RateLimitHit" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RateLimitHit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RateLimitHit_key_createdAt_idx" ON "RateLimitHit"("key", "createdAt");

-- CreateIndex
CREATE INDEX "RateLimitHit_createdAt_idx" ON "RateLimitHit"("createdAt");

-- CreateIndex
CREATE INDEX "ContactMessage_status_createdAt_idx" ON "ContactMessage"("status", "createdAt");

-- CreateIndex
CREATE INDEX "ContactMessage_createdAt_idx" ON "ContactMessage"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "NewsletterSubscriber_unsubscribeToken_key" ON "NewsletterSubscriber"("unsubscribeToken");

-- CreateIndex
CREATE UNIQUE INDEX "NewsletterSubscriber_confirmToken_key" ON "NewsletterSubscriber"("confirmToken");

-- CreateIndex
CREATE INDEX "NewsletterSubscriber_status_createdAt_idx" ON "NewsletterSubscriber"("status", "createdAt");

-- CreateIndex
CREATE INDEX "NewsletterSubscriber_confirmedAt_idx" ON "NewsletterSubscriber"("confirmedAt");

-- CreateIndex
CREATE INDEX "Order_createdAt_idx" ON "Order"("createdAt");


