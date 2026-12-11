import { connect } from './_conn.js';

const conn = await connect();

try {
  const [migrations] = await conn.query('SELECT filename, executed_at FROM migrations ORDER BY executed_at');
  console.log('\n✓ Successfully executed migrations:');
  migrations.forEach((m, i) => {
    console.log(`  ${i + 1}. ${m.filename} (${m.executed_at})`);
  });
  console.log(`\nTotal: ${migrations.length} migrations executed.\n`);
} catch (err) {
  console.error('Error:', err.message);
}

await conn.end();
