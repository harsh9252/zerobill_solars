// Runs seeds/*.sql (and seeds/*.js, which export default async (conn) => {}) in filename order.
// Every seed is idempotent (INSERT ... ON DUPLICATE KEY UPDATE), so it is safe to re-run.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { connect } from './_conn.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'seeds');
const only = process.argv[2]; // e.g. `npm run seed -- 001` runs only files starting with 001
const conn = await connect();

const files = fs.readdirSync(dir).filter((f) => /\.(sql|js)$/.test(f) && (!only || f.startsWith(only))).sort();
for (const file of files) {
  process.stdout.write(`> ${file} ... `);
  try {
    if (file.endsWith('.sql')) {
      await conn.query(fs.readFileSync(path.join(dir, file), 'utf8'));
    } else {
      const mod = await import(pathToFileURL(path.join(dir, file)).href);
      await mod.default(conn);
    }
    console.log('ok');
  } catch (err) {
    console.log('FAILED');
    console.error(`  ${err.code || ''}: ${err.sqlMessage || err.message}`);
    await conn.end();
    process.exit(1);
  }
}
await conn.end();
console.log('Seed complete.');
