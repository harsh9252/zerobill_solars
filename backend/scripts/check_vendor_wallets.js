import { connect } from './_conn.js';

const conn = await connect();

try {
  const [columns] = await conn.query('DESCRIBE vendor_wallets');
  console.log('\n✓ vendor_wallets columns:');
  columns.forEach((col) => {
    console.log(`  - ${col.Field}`);
  });
} catch (err) {
  console.error('Error:', err.message);
}

await conn.end();
