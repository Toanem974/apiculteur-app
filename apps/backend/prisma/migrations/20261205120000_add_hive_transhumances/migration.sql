-- CreateTable
CREATE TABLE "HiveTranshumance" (
    "id" TEXT NOT NULL,
    "hiveId" TEXT NOT NULL,
    "apiaryId" TEXT,
    "locationName" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "arrivedAt" TIMESTAMP(3) NOT NULL,
    "departedAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HiveTranshumance_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "HiveTranshumance_hiveId_arrivedAt_idx" ON "HiveTranshumance"("hiveId", "arrivedAt");

-- AddForeignKey
ALTER TABLE "HiveTranshumance" ADD CONSTRAINT "HiveTranshumance_hiveId_fkey" FOREIGN KEY ("hiveId") REFERENCES "Hive"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HiveTranshumance" ADD CONSTRAINT "HiveTranshumance_apiaryId_fkey" FOREIGN KEY ("apiaryId") REFERENCES "Apiary"("id") ON DELETE SET NULL ON UPDATE CASCADE;
