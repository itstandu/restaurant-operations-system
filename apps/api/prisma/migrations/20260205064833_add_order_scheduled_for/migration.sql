-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "scheduledFor" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "orders_tenantId_scheduledFor_idx" ON "orders"("tenantId", "scheduledFor");
