import { connect } from './_conn.js';

const conn = await connect();

try {
  const [result] = await conn.query(`
    SELECT COUNT(*) as table_count 
    FROM information_schema.tables 
    WHERE table_schema = 'zbe_marketplace'
  `);
  console.log(`\n✓ Total tables in zbe_marketplace: ${result[0].table_count}\n`);
  
  const [tables] = await conn.query(`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'zbe_marketplace' 
    ORDER BY table_name
  `);
  console.log('Tables created:');
  tables.forEach((t, i) => {
    console.log(`  ${i + 1}. ${t.TABLE_NAME || t.table_name}`);
  });
} catch (err) {
  console.error('Error:', err.message);
}

await conn.end();
