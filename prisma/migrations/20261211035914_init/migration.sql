/*
  Warnings:

  - The values [OTHER] on the enum `sites_type` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterTable
ALTER TABLE `sites` MODIFY `type` ENUM('POP', 'ODC', 'ODP', 'BUILDING', 'CUSTOMER') NOT NULL DEFAULT 'BUILDING';
