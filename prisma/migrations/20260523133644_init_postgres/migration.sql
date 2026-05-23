-- CreateTable
CREATE TABLE "ActivityData" (
    "id" SERIAL NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "activityType" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "quantity" DOUBLE PRECISION NOT NULL,
    "unit" TEXT NOT NULL,
    "ghgScope" TEXT NOT NULL,
    "productId" TEXT NOT NULL DEFAULT 'CT-045',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ActivityData_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EmissionFactor" (
    "id" SERIAL NOT NULL,
    "item" TEXT NOT NULL,
    "activityType" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "factor" DOUBLE PRECISION NOT NULL,
    "unit" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "source" TEXT NOT NULL DEFAULT '',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "effectiveFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "effectiveTo" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EmissionFactor_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ActivityData_date_idx" ON "ActivityData"("date");

-- CreateIndex
CREATE INDEX "ActivityData_activityType_idx" ON "ActivityData"("activityType");

-- CreateIndex
CREATE INDEX "ActivityData_productId_idx" ON "ActivityData"("productId");

-- CreateIndex
CREATE INDEX "EmissionFactor_item_isActive_idx" ON "EmissionFactor"("item", "isActive");

-- CreateIndex
CREATE INDEX "EmissionFactor_activityType_idx" ON "EmissionFactor"("activityType");

-- CreateIndex
CREATE UNIQUE INDEX "EmissionFactor_item_version_key" ON "EmissionFactor"("item", "version");
