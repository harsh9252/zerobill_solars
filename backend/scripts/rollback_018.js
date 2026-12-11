import { connect } from './_conn.js';

const conn = await connect();

try {
  console.log('\nRolling back partial 018 migration...');
  
  // Try to drop pending_balance from vendor_wallets if it exists
  try {
    await conn.query(`ALTER TABLE vendor_wallets DROP COLUMN pending_balance`);
    console.log('✓ Removed pending_balance from vendor_wallets');
  } catch (err) {
    if (err.code !== 'ER_CANT_DROP_FIELD_OR_KEY') {
      console.log(`  Error dropping pending_balance: ${err.message}`);
    }
  }
  
  console.log('✓ Rollback complete\n');
} catch (err) {
  console.error('\n✗ Error:', err.code, '-', err.sqlMessage || err.message);
}

await conn.end();
