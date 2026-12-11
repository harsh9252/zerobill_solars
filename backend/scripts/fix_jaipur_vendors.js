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

  console.log('=== FIXING JAIPUR VENDORS SERVICE AREAS ===\n');
  
  // Get approved vendors in Jaipur without service areas
  const [vendors] = await conn.query(`
    SELECT v.id, v.company_name, v.city, v.state, v.kyc_status
    FROM vendors v
    LEFT JOIN vendor_service_areas vsa ON v.id = vsa.vendor_id
    WHERE v.kyc_status = 'approved'
      AND LOWER(v.city) = 'jaipur'
      AND LOWER(v.state) = 'rajasthan'
      AND vsa.id IS NULL
  `);
  
  console.log(`Found ${vendors.length} approved vendors without service areas:\n`);
  
  for (const vendor of vendors) {
    console.log(`Adding service area for Vendor ID ${vendor.id} - ${vendor.company_name}`);
    
    await conn.query(`
      INSERT INTO vendor_service_areas 
      (vendor_id, state, city, radius_km, offers_financing)
      VALUES (?, ?, ?, 50, 0)
    `, [vendor.id, vendor.state, vendor.city]);
    
    console.log(`  ✅ Added: ${vendor.city}, ${vendor.state}\n`);
  }
  
  console.log('=== NOW RECOMPUTING ELIGIBILITY ===\n');
  
  // Get all open requirements in Jaipur
  const [reqs] = await conn.query(`
    SELECT id, requirement_code, city, state, property_type
    FROM requirements
    WHERE LOWER(city) = 'jaipur'
      AND LOWER(state) = 'rajasthan'
      AND status IN ('open_for_bidding', 'bidding')
      AND deleted_at IS NULL
  `);
  
  console.log(`Found ${reqs.length} open requirements in Jaipur\n`);
  
  for (const req of reqs) {
    console.log(`Recomputing eligibility for ${req.requirement_code}...`);
    
    // Delete old eligibility
    await conn.query(`DELETE FROM requirement_vendor_eligibility WHERE requirement_id = ?`, [req.id]);
    
    // Find eligible vendors
    const query = req.property_type === 'residential' 
      ? `SELECT DISTINCT v.id AS vendor_id
         FROM vendors v
         JOIN users u ON v.user_id = u.id
         JOIN vendor_service_areas vsa ON vsa.vendor_id = v.id
         WHERE v.kyc_status = 'approved'
           AND u.status = 'active'
           AND LOWER(TRIM(vsa.state)) = LOWER(TRIM(?))
           AND (
             LOWER(TRIM(vsa.city)) = LOWER(TRIM(?))
             OR vsa.city IS NULL
             OR TRIM(vsa.city) = ''
           )`
      : `SELECT DISTINCT v.id AS vendor_id
         FROM vendors v
         JOIN users u ON v.user_id = u.id
         JOIN vendor_service_areas vsa ON vsa.vendor_id = v.id
         WHERE v.kyc_status = 'approved'
           AND u.status = 'active'
           AND LOWER(TRIM(vsa.state)) = LOWER(TRIM(?))`;
    
    const params = req.property_type === 'residential' 
      ? [req.state, req.city]
      : [req.state];
    
    const [eligible] = await conn.query(query, params);
    
    console.log(`  Found ${eligible.length} eligible vendors`);
    
    // Insert eligibility records
    for (const vendor of eligible) {
      await conn.query(`
        INSERT IGNORE INTO requirement_vendor_eligibility (requirement_id, vendor_id, notified_at)
        VALUES (?, ?, NOW())
      `, [req.id, vendor.vendor_id]);
    }
    
    console.log(`  ✅ Updated eligibility for ${req.requirement_code}\n`);
  }
  
  console.log('\n=== VERIFICATION ===\n');
  
  // Verify the fix
  const [verification] = await conn.query(`
    SELECT r.requirement_code, r.title, COUNT(rve.vendor_id) as eligible_count
    FROM requirements r
    LEFT JOIN requirement_vendor_eligibility rve ON r.id = rve.requirement_id
    WHERE LOWER(r.city) = 'jaipur'
      AND LOWER(r.state) = 'rajasthan'
      AND r.status IN ('open_for_bidding', 'bidding')
      AND r.deleted_at IS NULL
    GROUP BY r.id
    ORDER BY r.created_at DESC
    LIMIT 5
  `);
  
  console.log('Requirements with eligible vendor counts:');
  verification.forEach(v => console.log(`  ${v.requirement_code} - "${v.title}" → ${v.eligible_count} eligible vendors`));
  
  console.log('\n✅ FIX COMPLETE!');
  
  await conn.end();
})();
