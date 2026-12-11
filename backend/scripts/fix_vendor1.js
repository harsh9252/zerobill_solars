import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();

(async () => {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'solar_mvp'
  });

  console.log('Checking Vendor ID 1 (SunGrid Power):\n');
  
  const [vendor] = await conn.query('SELECT id, company_name, city, state, kyc_status FROM vendors WHERE id = 1');
  console.log('Vendor Details:', vendor[0]);
  
  const [serviceAreas] = await conn.query('SELECT * FROM vendor_service_areas WHERE vendor_id = 1');
  console.log('\nService Areas:', serviceAreas);
  
  if (serviceAreas.length === 0) {
    console.log('\n❌ No service area found for Vendor ID 1!');
    console.log('Adding service area...');
    
    await conn.query(`
      INSERT INTO vendor_service_areas 
      (vendor_id, state, city, radius_km, offers_financing)
      VALUES (1, 'Rajasthan', 'Jaipur', 50, 0)
    `);
    
    console.log('✅ Service area added!');
    
    // Now recompute eligibility for all Jaipur requirements
    console.log('\nRecomputing eligibility for all Jaipur requirements...');
    
    const [reqs] = await conn.query(`
      SELECT id, requirement_code
      FROM requirements
      WHERE LOWER(city) = 'jaipur'
        AND LOWER(state) = 'rajasthan'
        AND status IN ('open_for_bidding', 'bidding')
        AND deleted_at IS NULL
    `);
    
    for (const req of reqs) {
      // Add eligibility for vendor 1
      await conn.query(`
        INSERT IGNORE INTO requirement_vendor_eligibility (requirement_id, vendor_id, notified_at)
        VALUES (?, 1, NOW())
      `, [req.id]);
      
      console.log(`  ✅ Added eligibility for ${req.requirement_code}`);
    }
    
    console.log('\n✅ All done!');
  } else {
    console.log('Service area already exists!');
  }
  
  await conn.end();
})();
