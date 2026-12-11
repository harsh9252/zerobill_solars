import { connect } from './_conn.js';

const conn = await connect();

try {
  console.log('\nRolling back partial 016 migration...');
  
  // Try to drop platform_fee if it exists
  try {
    await conn.query(`ALTER TABLE projects DROP COLUMN platform_fee`);
    console.log('✓ Removed platform_fee column');
  } catch (err) {
    if (err.code !== 'ER_CANT_DROP_FIELD_OR_KEY') {
      throw err;
    }
    console.log('  platform_fee already removed or doesn\'t exist');
  }
  
  console.log('✓ Rollback complete\n');
} catch (err) {
  console.error('\n✗ Error:', err.code, '-', err.sqlMessage || err.message);
}

await conn.end();
