import { connect } from './_conn.js';

const conn = await connect();

try {
  console.log('\nRolling back partial 022 migration...');
  
  const rollbackSteps = [
    { table: 'b2b_requirements', column: 'docs' },
    { table: 'b2b_bids', column: 'items' },
    { table: 'b2b_bids', column: 'docs' },
    { table: 'b2b_orders', column: 'payment_method' },
    { table: 'b2b_orders', column: 'discount_amount' },
    { table: 'b2b_orders', column: 'paid_amount' },
    { table: 'b2b_orders', column: 'txn_id' },
  ];
  
  for (const { table, column } of rollbackSteps) {
    try {
      await conn.query(`ALTER TABLE ${table} DROP COLUMN ${column}`);
      console.log(`✓ Dropped ${table}.${column}`);
    } catch (err) {
      if (err.code === 'ER_CANT_DROP_FIELD_OR_KEY') {
        console.log(`  ${table}.${column} doesn't exist, skipping`);
      } else {
        console.log(`  Error dropping ${table}.${column}: ${err.message}`);
      }
    }
  }
  
  console.log('✓ Rollback complete\n');
} catch (err) {
  console.error('\n✗ Error:', err.message);
}

await conn.end();
