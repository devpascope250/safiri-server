/*
  Warnings:

  - You are about to drop the column `orderCode` on the `courierpricingtable` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[orderCode]` on the table `CourierOrders` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `orderCode` to the `CourierOrders` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX `CourierPricingTable_orderCode_idx` ON `courierpricingtable`;

-- DropIndex
DROP INDEX `CourierPricingTable_orderCode_key` ON `courierpricingtable`;

-- AlterTable
ALTER TABLE `courierorders` ADD COLUMN `orderCode` VARCHAR(191) NOT NULL;

-- AlterTable
ALTER TABLE `courierpricingtable` DROP COLUMN `orderCode`;

-- CreateIndex
CREATE UNIQUE INDEX `CourierOrders_orderCode_key` ON `CourierOrders`(`orderCode`);

-- CreateIndex
CREATE INDEX `CourierOrders_orderCode_idx` ON `CourierOrders`(`orderCode`);
