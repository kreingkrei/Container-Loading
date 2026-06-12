-- AlterTable
ALTER TABLE "items" ADD COLUMN     "fragile" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "heavy" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "keep_upright" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "priority" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "stack_limit" INTEGER;

-- AlterTable
ALTER TABLE "loading_plan_items" ADD COLUMN     "loading_order" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "loading_plans" ADD COLUMN     "center_x" DOUBLE PRECISION,
ADD COLUMN     "center_y" DOUBLE PRECISION,
ADD COLUMN     "center_z" DOUBLE PRECISION,
ADD COLUMN     "container_id" TEXT,
ADD COLUMN     "container_index" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "weight_front" DOUBLE PRECISION,
ADD COLUMN     "weight_left" DOUBLE PRECISION,
ADD COLUMN     "weight_rear" DOUBLE PRECISION,
ADD COLUMN     "weight_right" DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "shipment_items" ADD COLUMN     "delivery_order" INTEGER;

-- AlterTable
ALTER TABLE "shipments" ADD COLUMN     "notes" TEXT;

-- CreateTable
CREATE TABLE "shipment_containers" (
    "id" TEXT NOT NULL,
    "shipment_id" TEXT NOT NULL,
    "container_id" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shipment_containers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "shipment_containers_shipment_id_container_id_key" ON "shipment_containers"("shipment_id", "container_id");

-- AddForeignKey
ALTER TABLE "shipment_containers" ADD CONSTRAINT "shipment_containers_shipment_id_fkey" FOREIGN KEY ("shipment_id") REFERENCES "shipments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipment_containers" ADD CONSTRAINT "shipment_containers_container_id_fkey" FOREIGN KEY ("container_id") REFERENCES "containers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
