import { connect } from './_conn.js';

const conn = await connect();

try {
  const [columns] = await conn.query('DESCRIBE projects');
  console.log('\n✓ Projects table columns:');
  columns.forEach((col) => {
    console.log(`  - ${col.Field} (${col.Type}) ${col.Null === 'YES' ? 'NULL' : 'NOT NULL'} ${col.Key} ${col.Default !== null ? `DEFAULT ${col.Default}` : ''}`);
  });
  console.log(`\nTotal: ${columns.length} columns\n`);
} catch (err) {
  console.error('Error:', err.message);
}

await conn.end();
