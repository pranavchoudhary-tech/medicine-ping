-- CreateTable
CREATE TABLE "alerts" (
    "id" SERIAL NOT NULL,
    "medicine_id" INTEGER NOT NULL,
    "kind" TEXT NOT NULL,
    "month" TEXT NOT NULL,
    "made_on" TIMESTAMPTZ NOT NULL,
    "sent_on" TIMESTAMPTZ,

    CONSTRAINT "alerts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "devices" (
    "id" SERIAL NOT NULL,
    "home_id" INTEGER NOT NULL,
    "address" TEXT NOT NULL,
    "public_key" TEXT NOT NULL,
    "secret" TEXT NOT NULL,
    "added_on" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "devices_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "alerts_medicine_id_kind_month_key" ON "alerts"("medicine_id", "kind", "month");

-- CreateIndex
CREATE UNIQUE INDEX "devices_address_key" ON "devices"("address");

-- CreateIndex
CREATE INDEX "devices_home_id_idx" ON "devices"("home_id");

-- AddForeignKey
ALTER TABLE "alerts" ADD CONSTRAINT "alerts_medicine_id_fkey" FOREIGN KEY ("medicine_id") REFERENCES "medicines"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "devices" ADD CONSTRAINT "devices_home_id_fkey" FOREIGN KEY ("home_id") REFERENCES "homes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
