import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateInitialTables1798110381421 implements MigrationInterface {
  name = 'CreateInitialTables1798110381421';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`users\` (\`id\` int UNSIGNED NOT NULL AUTO_INCREMENT, \`email\` varchar(254) CHARACTER SET "utf8mb4" COLLATE "utf8mb4_0900_as_cs" NOT NULL, \`username\` varchar(50) NOT NULL, \`password_hash\` varchar(255) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX \`uq_users_email\` (\`email\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci`,
    );
    await queryRunner.query(
      `CREATE TABLE \`collections\` (\`id\` int UNSIGNED NOT NULL AUTO_INCREMENT, \`user_id\` int UNSIGNED NOT NULL, \`name\` varchar(50) NOT NULL, \`description\` varchar(500) NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX \`uq_collections_user_name\` (\`user_id\`, \`name\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci`,
    );
    await queryRunner.query(
      `CREATE TABLE \`wishlist_items\` (\`id\` int UNSIGNED NOT NULL AUTO_INCREMENT, \`user_id\` int UNSIGNED NOT NULL, \`collection_id\` int UNSIGNED NULL, \`type\` enum ('COUNTRY', 'CITY', 'ATTRACTION', 'RESTAURANT') NOT NULL, \`name\` varchar(100) NOT NULL, \`country_code\` char(2) NOT NULL, \`city\` varchar(100) NULL, \`address\` varchar(255) NULL, \`description\` varchar(2000) NULL, \`note\` varchar(2000) NULL, \`image_url\` varchar(2048) NULL, \`budget\` int UNSIGNED NULL, \`planned_date\` date NULL, \`status\` enum ('WANT_TO_GO', 'PLANNED', 'VISITED') NOT NULL DEFAULT 'WANT_TO_GO', \`priority\` tinyint UNSIGNED NOT NULL DEFAULT '2', \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX \`idx_items_collection\` (\`collection_id\`), INDEX \`idx_items_user_created\` (\`user_id\`, \`created_at\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci`,
    );
    await queryRunner.query(
      `ALTER TABLE \`collections\` ADD CONSTRAINT \`fk_collections_user\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`wishlist_items\` ADD CONSTRAINT \`fk_items_user\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`wishlist_items\` ADD CONSTRAINT \`fk_items_collection\` FOREIGN KEY (\`collection_id\`) REFERENCES \`collections\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`wishlist_items\` DROP FOREIGN KEY \`fk_items_collection\``,
    );
    await queryRunner.query(`ALTER TABLE \`wishlist_items\` DROP FOREIGN KEY \`fk_items_user\``);
    await queryRunner.query(`ALTER TABLE \`collections\` DROP FOREIGN KEY \`fk_collections_user\``);
    await queryRunner.query(`DROP INDEX \`idx_items_user_created\` ON \`wishlist_items\``);
    await queryRunner.query(`DROP INDEX \`idx_items_collection\` ON \`wishlist_items\``);
    await queryRunner.query(`DROP TABLE \`wishlist_items\``);
    await queryRunner.query(`DROP INDEX \`uq_collections_user_name\` ON \`collections\``);
    await queryRunner.query(`DROP TABLE \`collections\``);
    await queryRunner.query(`DROP INDEX \`uq_users_email\` ON \`users\``);
    await queryRunner.query(`DROP TABLE \`users\``);
  }
}
