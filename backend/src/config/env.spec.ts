import { describe, expect, it } from 'vitest';
import { parseEnv } from './env.js';

const valid = {
  DB_HOST: '127.0.0.1',
  DB_NAME: 'app',
  DB_USER: 'app',
  DB_PASSWORD: 'db-password',
  JWT_SECRET: 'x'.repeat(32),
};

describe('parseEnv', () => {
  it('轉換型別並套用預設值', () => {
    expect(parseEnv({ ...valid, DB_PORT: '3307' })).toMatchObject({
      NODE_ENV: 'development',
      PORT: 3000,
      DB_PORT: 3307,
      JWT_EXPIRES_IN_DAYS: 7,
      REGISTRATION_ENABLED: true,
    });
  });

  it('REGISTRATION_ENABLED=false 會關閉註冊', () => {
    expect(parseEnv({ ...valid, REGISTRATION_ENABLED: 'false' }).REGISTRATION_ENABLED).toBe(false);
  });

  it('缺少變數時指出名稱', () => {
    expect(() => parseEnv({ ...valid, DB_USER: undefined })).toThrow(/DB_USER：缺少必填值/);
  });

  it('從範本複製但沒填的空白值視為缺少', () => {
    expect(() => parseEnv({ ...valid, DB_PASSWORD: '' })).toThrow(/DB_PASSWORD：不可空白/);
  });

  it('選填的 DB_SSL_CA_FILE 空白時視為沒有設定', () => {
    expect(parseEnv({ ...valid, DB_SSL_CA_FILE: '' }).DB_SSL_CA_FILE).toBeUndefined();
  });

  it('JWT_SECRET 過短時拒絕，而且訊息不洩漏內容', () => {
    const attempt = () => parseEnv({ ...valid, JWT_SECRET: 'short-secret' });
    expect(attempt).toThrow(/JWT_SECRET：至少需要 32 個字元/);
    expect(attempt).not.toThrow(/short-secret/);
  });
});
