import { connect } from './_conn.js';

const conn = await connect();

try {
  console.log('\n1. Testing ALTER TABLE projects (platform_fee)...');
  await conn.query(`ALTER TABLE projects ADD COLUMN platform_fee DECIMAL(12,2) NOT NULL DEFAULT 0 AFTER total_amount`);
  console.log('✓ platform_fee added');

  console.log('\n2. Testing ALTER TABLE projects (brand columns)...');
  await conn.query(`
    ALTER TABLE projects
      ADD COLUMN panel_brand VARCHAR(80) NULL AFTER system_type,
      ADD COLUMN inverter_brand VARCHAR(80) NULL AFTER panel_brand,
      ADD COLUMN cable_brand VARCHAR(80) NULL AFTER inverter_brand,
      ADD COLUMN battery_oem VARCHAR(80) NULL AFTER cable_brand
  `);
  console.log('✓ Brand columns added');

  console.log('\n3. Testing remaining columns...');
  await conn.query(`
    ALTER TABLE projects
      ADD COLUMN warranty_years TINYINT UNSIGNED NULL AFTER battery_oem,
      ADD COLUMN install_weeks TINYINT UNSIGNED NULL AFTER warranty_years,
      ADD COLUMN install_timeline_days SMALLINT UNSIGNED NULL AFTER install_weeks,
      ADD COLUMN expected_completion_at DATETIME NULL AFTER scheduled_start,
      ADD COLUMN bid_specs_snapshot JSON NULL AFTER expected_completion_at
  `);
  console.log('✓ Remaining columns added');

  console.log('\n✓ All ALTER statements executed successfully!\n');
} catch (err) {
  console.error('\n✗ Error:', err.code, '-', err.sqlMessage || err.message);
  console.error('  State:', err.sqlState);
}

await conn.end();
