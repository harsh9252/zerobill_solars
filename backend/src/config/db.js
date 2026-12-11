import mysql from 'mysql2/promise';
import { env } from './env.js';

export const pool = mysql.createPool({
  ...env.db,
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4',
  decimalNumbers: true, // DECIMAL columns come back as numbers, not strings
  timezone: 'Z',
  ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true },
});

/** Parameterised query. Always pass values via `params` - never build SQL strings. */
export async function query(sql, params = []) {
  const [rows] = await pool.query(sql, params);
  return rows;
}

export async function queryOne(sql, params = []) {
  const rows = await query(sql, params);
  return rows[0] || null;
}

/**
 * Run `fn(conn)` inside one DB transaction. Commits on success, rolls back on throw.
 * Use for finalize, payments, settlements (anything touching money or multiple tables).
 */
export async function withTransaction(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function pingDb() {
  await pool.query('SELECT 1');
  return true;
}
