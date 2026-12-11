import { env } from '../src/config/env.js';
import { connect } from './_conn.js';

const conn = await connect({ withDb: false });
await conn.query(`CREATE DATABASE IF NOT EXISTS \`${env.db.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
console.log(`Database "${env.db.database}" is ready.`);
await conn.end();
