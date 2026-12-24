import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { createDataSourceOptions } from '../../src/database/data-source-options.js';
import { loadTestEnv } from './test-env.js';

/** 每次執行測試前清空測試資料庫，並用真正的 migration 重建資料表。 */
export default async function setup(): Promise<void> {
  const dataSource = new DataSource(createDataSourceOptions(loadTestEnv()));
  await dataSource.initialize();
  try {
    await dataSource.dropDatabase();
    await dataSource.runMigrations();
  } finally {
    await dataSource.destroy();
  }
}
