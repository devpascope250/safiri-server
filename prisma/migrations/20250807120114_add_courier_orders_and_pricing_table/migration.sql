/*
  Warnings:

  - A unique constraint covering the columns `[courierId]` on the table `Vehicle` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE `vehicle` ADD COLUMN `courierId` VARCHAR(191) NULL;

-- CreateTable
CREATE TABLE `CourierPricingTable` (
    `id` VARCHAR(191) NOT NULL,
    `courierId` VARCHAR(191) NOT NULL,
    `orderCode` VARCHAR(191) NOT NULL,
    `serviceType` ENUM('DELIVERY', 'PASSENGER', 'BOTH') NOT NULL DEFAULT 'BOTH',
    `baseFare` DECIMAL(10, 2) NOT NULL,
    `perKmRate` DECIMAL(10, 2) NOT NULL,
    `perMinuteRate` DECIMAL(10, 2) NOT NULL,
    `minimumFare` DECIMAL(10, 2) NULL,
    `minimumKg` DECIMAL(10, 2) NULL,
    `maximumKg` DECIMAL(10, 2) NULL,
    `perPassengerRate` DECIMAL(10, 2) NULL,
    `maximumPassengers` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `CourierPricingTable_courierId_key`(`courierId`),
    UNIQUE INDEX `CourierPricingTable_orderCode_key`(`orderCode`),
    INDEX `CourierPricingTable_serviceType_idx`(`serviceType`),
    INDEX `CourierPricingTable_courierId_idx`(`courierId`),
    INDEX `CourierPricingTable_orderCode_idx`(`orderCode`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CourierOrders` (
    `id` VARCHAR(191) NOT NULL,
    `courierPricingId` VARCHAR(191) NOT NULL,
    `courierOrderAddressId` VARCHAR(191) NOT NULL,
    `orderType` ENUM('DELIVERY', 'PASSENGER') NOT NULL DEFAULT 'PASSENGER',
    `totalAmount` DECIMAL(10, 2) NOT NULL,
    `totalKm` DECIMAL(10, 2) NOT NULL,
    `totalMinutes` INTEGER NOT NULL,
    `customerId` VARCHAR(191) NOT NULL,
    `packageWeight` DECIMAL(10, 2) NULL,
    `passengerCount` INTEGER NULL,
    `paymentStatus` ENUM('UNPAID', 'PENDING', 'PAID', 'FAILED', 'REFUNDED') NOT NULL DEFAULT 'PENDING',
    `status` ENUM('DRAFT', 'PENDING', 'PROCESSING', 'READY_FOR_DISPATCH', 'DISPATCHED', 'IN_TRANSIT', 'AT_WAREHOUSE', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED', 'RETURNED') NOT NULL DEFAULT 'PENDING',
    `pickupTime` DATETIME(3) NULL,
    `deliveredTime` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `CourierOrders_courierOrderAddressId_key`(`courierOrderAddressId`),
    INDEX `CourierOrders_courierPricingId_idx`(`courierPricingId`),
    INDEX `CourierOrders_customerId_idx`(`customerId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CourierOrderAddress` (
    `id` VARCHAR(191) NOT NULL,
    `originName` VARCHAR(191) NOT NULL,
    `originLat` DOUBLE NOT NULL,
    `originLng` DOUBLE NOT NULL,
    `destinationName` VARCHAR(191) NOT NULL,
    `destinationLat` DOUBLE NOT NULL,
    `destinationLng` DOUBLE NOT NULL,
    `courierOrderId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `Vehicle_courierId_key` ON `Vehicle`(`courierId`);

-- AddForeignKey
ALTER TABLE `CourierPricingTable` ADD CONSTRAINT `CourierPricingTable_courierId_fkey` FOREIGN KEY (`courierId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CourierOrders` ADD CONSTRAINT `CourierOrders_courierPricingId_fkey` FOREIGN KEY (`courierPricingId`) REFERENCES `CourierPricingTable`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CourierOrders` ADD CONSTRAINT `CourierOrders_customerId_fkey` FOREIGN KEY (`customerId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CourierOrders` ADD CONSTRAINT `CourierOrders_courierOrderAddressId_fkey` FOREIGN KEY (`courierOrderAddressId`) REFERENCES `CourierOrderAddress`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Vehicle` ADD CONSTRAINT `Vehicle_courierId_fkey` FOREIGN KEY (`courierId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
