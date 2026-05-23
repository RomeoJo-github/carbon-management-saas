-- CreateTable
CREATE TABLE "ActivityData" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "date" DATETIME NOT NULL,
    "activityType" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "quantity" REAL NOT NULL,
    "unit" TEXT NOT NULL,
    "ghgScope" TEXT NOT NULL,
    "productId" TEXT NOT NULL DEFAULT 'CT-045',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "EmissionFactor" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "item" TEXT NOT NULL,
    "activityType" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "factor" REAL NOT NULL,
    "unit" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "source" TEXT NOT NULL DEFAULT '',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "effectiveFrom" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "effectiveTo" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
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
