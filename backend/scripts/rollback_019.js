import { connect } from './_conn.js';

const conn = await connect();

try {
  console.log('\nRolling back partial 019 migration...');
  
  const rollbackSteps = [
    { table: 'completion_otps', column: 'otp_encrypted' },
    { table: 'projects', column: 'completion_requested_at' },
    { table: 'projects', column: 'completion_note' },
    { table: 'projects', column: 'otp_withheld_reason' },
    { table: 'projects', column: 'otp_withheld_at' },
    { table: 'reviews', column: 'rating_vendor' },
    { table: 'vendor_performance', column: 'rating_avg' },
    { table: 'vendor_performance', column: 'rating_count' },
    { table: 'issue_comments', column: 'author_role' },
    { table: 'issue_comments', column: 'is_mediation' },
    { table: 'support_tickets', column: 'attachment_path' },
    { table: 'support_tickets', column: 'admin_reply' },
    { table: 'support_tickets', column: 'replied_by' },
    { table: 'support_tickets', column: 'replied_at' },
    { table: 'support_tickets', column: 'updated_at' },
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
