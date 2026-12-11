// Runs migrations/*.sql in filename order, once each, and records them in the `migrations` table.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connect } from './_conn.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'migrations');
const conn = await connect();

await conn.query(`CREATE TABLE IF NOT EXISTS migrations (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  filename VARCHAR(190) NOT NULL UNIQUE,
  executed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

const [done] = await conn.query('SELECT filename FROM migrations');
const executed = new Set(done.map((r) => r.filename));
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();

let ran = 0;
for (const file of files) {
  if (executed.has(file)) continue;
  process.stdout.write(`> ${file} ... `);
  try {
    await conn.query(fs.readFileSync(path.join(dir, file), 'utf8'));
    await conn.query('INSERT INTO migrations (filename) VALUES (?)', [file]);
    console.log('ok');
    ran++;
  } catch (err) {
    console.log('FAILED');
    console.error(`  ${err.code}: ${err.sqlMessage || err.message}`);
    await conn.end();
    process.exit(1);
  }
}
console.log(ran ? `Done. ${ran} migration(s) executed.` : 'Nothing to migrate - already up to date.');
await conn.end();
