-- CreateTable
CREATE TABLE "list_months" (
    "id" SERIAL NOT NULL,
    "month" TEXT NOT NULL,
    "sample" BOOLEAN NOT NULL DEFAULT false,
    "loaded_on" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "list_months_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "list_entries" (
    "id" SERIAL NOT NULL,
    "month_id" INTEGER NOT NULL,
    "entry_key" TEXT NOT NULL,
    "name" TEXT,
    "brand" TEXT,
    "maker" TEXT,
    "batch" TEXT,
    "made" TEXT,
    "expiry" TEXT,
    "reason" TEXT,
    "source" TEXT,
    "lab" TEXT,
    "removed_on" TIMESTAMPTZ,

    CONSTRAINT "list_entries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "list_months_month_sample_key" ON "list_months"("month", "sample");

-- CreateIndex
CREATE UNIQUE INDEX "list_entries_month_id_entry_key_key" ON "list_entries"("month_id", "entry_key");

-- AddForeignKey
ALTER TABLE "list_entries" ADD CONSTRAINT "list_entries_month_id_fkey" FOREIGN KEY ("month_id") REFERENCES "list_months"("id") ON DELETE CASCADE ON UPDATE CASCADE;
