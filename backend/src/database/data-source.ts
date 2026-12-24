import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { loadEnv } from '../config/load-env.js';
import { createDataSourceOptions } from './data-source-options.js';

/** 只供 TypeORM 指令使用（migration:run 等）。應用程式的連線由 DatabaseModule 建立。 */
export default new DataSource(createDataSourceOptions(loadEnv()));
