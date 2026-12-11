import mysql from 'mysql2/promise';
import { env } from '../src/config/env.js';

export async function connect({ withDb = true } = {}) {
  const { database, ...rest } = env.db;
  return mysql.createConnection({ 
    ...rest, 
    ...(withDb ? { database } : {}), 
    multipleStatements: true, 
    charset: 'utf8mb4',
    ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true }
  });
}
