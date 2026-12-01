import pool from '../config/db.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const initializeDatabase = async () => {
  try {
    const schemaPath = path.resolve(__dirname, '../../database/schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');

    // Split schema statements (handling semicolons)
    const statements = schemaSql
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0);

    const connection = await pool.getConnection();
    try {
      for (const statement of statements) {
        await connection.query(statement);
      }
      try {
        await connection.query('ALTER TABLE user_profiles MODIFY COLUMN avatar_url MEDIUMTEXT NULL');
      } catch (e) {
        // Already modified
      }
      console.log('✅ Database tables initialized successfully.');
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('❌ Database initialization error:', error.message);
  }
};
