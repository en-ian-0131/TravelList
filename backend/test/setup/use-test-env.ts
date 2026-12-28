import 'reflect-metadata';
import { loadTestEnv } from './test-env.js';

// 在載入 AppModule 之前設定；環境變數優先於 .env
const env = loadTestEnv();
process.env.NODE_ENV = env.NODE_ENV;
process.env.DB_NAME = env.DB_NAME;
process.env.REGISTRATION_ENABLED = 'true';
