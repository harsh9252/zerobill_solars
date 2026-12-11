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

  console.log('=== CHECKING JAIPUR VENDORS ===\n');
  
  // Check vendors in Jaipur
  const [vendors] = await conn.query(`
    SELECT v.id, v.company_name, v.city, v.state, v.kyc_status, u.status as user_status
    FROM vendors v
    JOIN users u ON v.user_id = u.id
    WHERE LOWER(v.city) LIKE '%jaipur%' OR LOWER(v.state) LIKE '%rajasthan%'
  `);
  
  console.log('Vendors in Jaipur/Rajasthan:');
  vendors.forEach(v => console.log(`  ID: ${v.id}, ${v.company_name}, City: ${v.city}, State: ${v.state}, KYC: ${v.kyc_status}, User: ${v.user_status}`));
  
  console.log('\n=== CHECKING SERVICE AREAS ===\n');
  
  // Check service areas
  const [serviceAreas] = await conn.query(`
    SELECT vsa.vendor_id, v.company_name, vsa.state, vsa.city, vsa.radius_km
    FROM vendor_service_areas vsa
    JOIN vendors v ON vsa.vendor_id = v.id
    WHERE LOWER(vsa.city) LIKE '%jaipur%' OR LOWER(vsa.state) LIKE '%rajasthan%'
  `);
  
  console.log('Service Areas for Jaipur/Rajasthan:');
  serviceAreas.forEach(sa => console.log(`  Vendor ID: ${sa.vendor_id}, ${sa.company_name}, City: ${sa.city}, State: ${sa.state}`));
  
  console.log('\n=== CHECKING JAIPUR REQUIREMENTS ===\n');
  
  // Check requirements in Jaipur
  const [reqs] = await conn.query(`
    SELECT r.id, r.requirement_code, r.title, r.city, r.state, r.property_type, r.status
    FROM requirements r
    WHERE (LOWER(r.city) LIKE '%jaipur%' OR LOWER(r.state) LIKE '%rajasthan%')
      AND r.deleted_at IS NULL
      AND r.status IN ('open_for_bidding', 'bidding', 'approved', 'submitted')
    ORDER BY r.created_at DESC
    LIMIT 5
  `);
  
  console.log('Requirements in Jaipur/Rajasthan:');
  reqs.forEach(r => console.log(`  ID: ${r.id}, Code: ${r.requirement_code}, ${r.title}, City: ${r.city}, State: ${r.state}, Type: ${r.property_type}, Status: ${r.status}`));
  
  if (reqs.length > 0) {
    const reqId = reqs[0].id;
    console.log(`\n=== CHECKING ELIGIBILITY FOR REQ ${reqId} ===\n`);
    
    // Check eligibility
    const [eligibility] = await conn.query(`
      SELECT rve.vendor_id, v.company_name, v.city, v.state
      FROM requirement_vendor_eligibility rve
      JOIN vendors v ON rve.vendor_id = v.id
      WHERE rve.requirement_id = ?
    `, [reqId]);
    
    console.log(`Eligible vendors for requirement ${reqs[0].requirement_code}:`);
    if (eligibility.length === 0) {
      console.log('  ❌ NO ELIGIBLE VENDORS FOUND!');
      
      console.log('\n=== RUNNING MANUAL ELIGIBILITY CHECK ===\n');
      
      // Manual eligibility check
      const [manualCheck] = await conn.query(`
        SELECT v.id, v.company_name, v.city, v.state, v.kyc_status, u.status as user_status,
               vsa.city as service_city, vsa.state as service_state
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
          )
      `, [reqs[0].state, reqs[0].city]);
      
      console.log(`Should match for requirement (City: ${reqs[0].city}, State: ${reqs[0].state}, Type: ${reqs[0].property_type}):`);
      if (manualCheck.length === 0) {
        console.log('  ❌ NO VENDORS MATCH THE ELIGIBILITY CRITERIA!');
      } else {
        manualCheck.forEach(m => console.log(`  ✅ Vendor ID: ${m.id}, ${m.company_name}, Service: ${m.service_city}, ${m.service_state}`));
      }
    } else {
      eligibility.forEach(e => console.log(`  Vendor ID: ${e.vendor_id}, ${e.company_name}, City: ${e.city}, State: ${e.state}`));
    }
  }
  
  await conn.end();
})();
