-- CreateTable
CREATE TABLE `sites` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(150) NOT NULL,
    `type` ENUM('POP', 'ODC', 'ODP', 'BUILDING', 'OTHER') NOT NULL DEFAULT 'BUILDING',
    `address` TEXT NULL,
    `latitude` DOUBLE NULL,
    `longitude` DOUBLE NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `clients` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `site_id` INTEGER NOT NULL,
    `name` VARCHAR(150) NOT NULL,
    `status` VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cables` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `code` VARCHAR(50) NOT NULL,
    `name` VARCHAR(150) NOT NULL,
    `cable_type` ENUM('AERIAL', 'UNDERGROUND') NOT NULL DEFAULT 'UNDERGROUND',
    `tube_count` INTEGER NOT NULL,
    `core_count` INTEGER NOT NULL,
    `length_m` INTEGER NULL,
    `installed_at` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `cables_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cable_ends` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `cable_id` INTEGER NOT NULL,
    `end_label` ENUM('A', 'B') NOT NULL,
    `site_id` INTEGER NULL,
    `closure_id` INTEGER NULL,

    UNIQUE INDEX `cable_ends_cable_id_end_label_key`(`cable_id`, `end_label`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tubes` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `cable_id` INTEGER NOT NULL,
    `tube_number` INTEGER NOT NULL,
    `color` VARCHAR(30) NOT NULL,
    `core_capacity` INTEGER NOT NULL,

    UNIQUE INDEX `tubes_cable_id_tube_number_key`(`cable_id`, `tube_number`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cores` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `tube_id` INTEGER NOT NULL,
    `core_number` INTEGER NOT NULL,
    `color` VARCHAR(30) NOT NULL,
    `status` ENUM('FREE', 'USED', 'RESERVED', 'DAMAGED') NOT NULL DEFAULT 'FREE',

    UNIQUE INDEX `cores_tube_id_core_number_key`(`tube_id`, `core_number`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `closures` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `site_id` INTEGER NULL,
    `code` VARCHAR(50) NOT NULL,
    `name` VARCHAR(150) NOT NULL,
    `closure_type` VARCHAR(50) NULL,
    `latitude` DOUBLE NULL,
    `longitude` DOUBLE NULL,
    `location_note` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `closures_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `splices` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `closure_id` INTEGER NOT NULL,
    `core_a_id` INTEGER NOT NULL,
    `core_b_id` INTEGER NOT NULL,
    `splice_type` ENUM('FUSION', 'MECHANICAL') NOT NULL DEFAULT 'FUSION',
    `loss_db` DOUBLE NULL,
    `tray_no` INTEGER NULL,
    `spliced_at` DATETIME(3) NULL,
    `note` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `splices_closure_id_core_a_id_key`(`closure_id`, `core_a_id`),
    UNIQUE INDEX `splices_closure_id_core_b_id_key`(`closure_id`, `core_b_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `circuits` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `client_id` INTEGER NULL,
    `site_a_id` INTEGER NOT NULL,
    `site_b_id` INTEGER NOT NULL,
    `name` VARCHAR(150) NOT NULL,
    `status` VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    `note` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `app_users` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(100) NOT NULL,
    `email` VARCHAR(150) NOT NULL,
    `password_hash` VARCHAR(255) NOT NULL,
    `role` ENUM('ADMIN', 'EDITOR', 'VIEWER') NOT NULL DEFAULT 'VIEWER',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `app_users_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `audit_logs` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `entity_type` VARCHAR(50) NOT NULL,
    `entity_id` INTEGER NOT NULL,
    `action` VARCHAR(20) NOT NULL,
    `old_value` JSON NULL,
    `new_value` JSON NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `clients` ADD CONSTRAINT `clients_site_id_fkey` FOREIGN KEY (`site_id`) REFERENCES `sites`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cable_ends` ADD CONSTRAINT `cable_ends_cable_id_fkey` FOREIGN KEY (`cable_id`) REFERENCES `cables`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cable_ends` ADD CONSTRAINT `cable_ends_site_id_fkey` FOREIGN KEY (`site_id`) REFERENCES `sites`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cable_ends` ADD CONSTRAINT `cable_ends_closure_id_fkey` FOREIGN KEY (`closure_id`) REFERENCES `closures`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tubes` ADD CONSTRAINT `tubes_cable_id_fkey` FOREIGN KEY (`cable_id`) REFERENCES `cables`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cores` ADD CONSTRAINT `cores_tube_id_fkey` FOREIGN KEY (`tube_id`) REFERENCES `tubes`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `closures` ADD CONSTRAINT `closures_site_id_fkey` FOREIGN KEY (`site_id`) REFERENCES `sites`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `splices` ADD CONSTRAINT `splices_closure_id_fkey` FOREIGN KEY (`closure_id`) REFERENCES `closures`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `splices` ADD CONSTRAINT `splices_core_a_id_fkey` FOREIGN KEY (`core_a_id`) REFERENCES `cores`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `splices` ADD CONSTRAINT `splices_core_b_id_fkey` FOREIGN KEY (`core_b_id`) REFERENCES `cores`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `circuits` ADD CONSTRAINT `circuits_client_id_fkey` FOREIGN KEY (`client_id`) REFERENCES `clients`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `circuits` ADD CONSTRAINT `circuits_site_a_id_fkey` FOREIGN KEY (`site_a_id`) REFERENCES `sites`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `circuits` ADD CONSTRAINT `circuits_site_b_id_fkey` FOREIGN KEY (`site_b_id`) REFERENCES `sites`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `audit_logs` ADD CONSTRAINT `audit_logs_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `app_users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
