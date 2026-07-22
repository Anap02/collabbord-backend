/*
  Warnings:

  - A unique constraint covering the columns `[externalRef]` on the table `Card` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE `card` ADD COLUMN `externalRef` VARCHAR(191) NULL;

-- CreateIndex
CREATE UNIQUE INDEX `Card_externalRef_key` ON `Card`(`externalRef`);
