-- AlterTable
ALTER TABLE "Template" ADD COLUMN     "priceFrom" INTEGER;

-- CreateIndex
CREATE INDEX "Template_status_priceFrom_idx" ON "Template"("status", "priceFrom");
