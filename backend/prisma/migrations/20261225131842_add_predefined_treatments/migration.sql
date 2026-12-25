-- CreateTable
CREATE TABLE "predefined_treatments" (
    "id" SERIAL NOT NULL,
    "clinic_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "normalized_name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "price" DECIMAL NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "predefined_treatments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "predefined_treatments_clinic_id_normalized_name_idx" ON "predefined_treatments"("clinic_id", "normalized_name");

-- CreateIndex
CREATE UNIQUE INDEX "predefined_treatments_clinic_id_normalized_name_key" ON "predefined_treatments"("clinic_id", "normalized_name");

-- AddForeignKey
ALTER TABLE "predefined_treatments" ADD CONSTRAINT "predefined_treatments_clinic_id_fkey" FOREIGN KEY ("clinic_id") REFERENCES "clinics"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
