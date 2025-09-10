/*
  Warnings:

  - Added the required column `receiverName` to the `CourierOrderAddress` table without a default value. This is not possible if the table is not empty.
  - Added the required column `receiverPhone` to the `CourierOrderAddress` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `courierorderaddress` ADD COLUMN `receiverName` VARCHAR(191) NOT NULL,
    ADD COLUMN `receiverPhone` VARCHAR(191) NOT NULL;
