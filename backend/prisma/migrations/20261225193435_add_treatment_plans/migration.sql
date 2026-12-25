/*
  Warnings:

  - Added the required column `doctor_id` to the `treatment_plans` table without a default value. This is not possible if the table is not empty.
  - Added the required column `final_cost` to the `treatment_plans` table without a default value. This is not possible if the table is not empty.
  - Added the required column `full_cost` to the `treatment_plans` table without a default value. This is not possible if the table is not empty.
  - Added the required column `treatment_id` to the `treatment_plans` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "TreatmentPlanStatus" AS ENUM ('Active', 'Completed', 'Cancelled');

-- AlterTable
ALTER TABLE "treatment_plans" ADD COLUMN     "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "description" TEXT,
ADD COLUMN     "discount_percent" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "doctor_id" INTEGER NOT NULL,
ADD COLUMN     "final_cost" DECIMAL NOT NULL,
ADD COLUMN     "full_cost" DECIMAL NOT NULL,
ADD COLUMN     "status" "TreatmentPlanStatus" NOT NULL DEFAULT 'Active',
ADD COLUMN     "treatment_id" INTEGER NOT NULL;

-- CreateIndex
CREATE INDEX "treatment_plans_clinic_id_created_at_idx" ON "treatment_plans"("clinic_id", "created_at");

-- CreateIndex
CREATE INDEX "treatment_plans_doctor_id_idx" ON "treatment_plans"("doctor_id");

-- CreateIndex
CREATE INDEX "treatment_plans_treatment_id_idx" ON "treatment_plans"("treatment_id");

-- AddForeignKey
ALTER TABLE "treatment_plans" ADD CONSTRAINT "treatment_plans_doctor_id_fkey" FOREIGN KEY ("doctor_id") REFERENCES "doctors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "treatment_plans" ADD CONSTRAINT "treatment_plans_treatment_id_fkey" FOREIGN KEY ("treatment_id") REFERENCES "predefined_treatments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
