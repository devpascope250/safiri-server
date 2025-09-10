-- DropForeignKey
ALTER TABLE `vehicle` DROP FOREIGN KEY `Vehicle_partnerId_fkey`;

-- AlterTable
ALTER TABLE `vehicle` MODIFY `partnerId` VARCHAR(191) NULL,
    MODIFY `vehicleType` ENUM('BIKE', 'TAXI', 'MOTORBIKE', 'CAR', 'TRUCK', 'VAN', 'OTHER') NOT NULL;

-- AddForeignKey
ALTER TABLE `Vehicle` ADD CONSTRAINT `Vehicle_partnerId_fkey` FOREIGN KEY (`partnerId`) REFERENCES `Partner`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
