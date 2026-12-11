/**
 * Utility script to sync vendor service areas with their registered city/state
 * Run this if vendors are not seeing requirements in their own city
 * 
 * Usage: node scripts/sync_vendor_service_areas.js
 */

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

  console.log('=== VENDOR SERVICE AREA SYNC UTILITY ===\n');
  
  try {
    // Find vendors whose registered city/state doesn't match their service area
    const [mismatched] = await conn.query(`
      SELECT 
        v.id, 
        v.company_name, 
        v.city AS vendor_city, 
        v.state AS vendor_state,
        vsa.city AS service_city,
        vsa.state AS service_state,
        v.kyc_status
      FROM vendors v
      LEFT JOIN vendor_service_areas vsa ON v.id = vsa.vendor_id
      WHERE v.city IS NOT NULL 
        AND v.state IS NOT NULL
        AND (
          vsa.id IS NULL 
          OR LOWER(TRIM(vsa.city)) != LOWER(TRIM(v.city))
          OR LOWER(TRIM(vsa.state)) != LOWER(TRIM(v.state))
        )
        AND v.kyc_status = 'approved'
      ORDER BY v.id ASC
    `);
    
    if (mismatched.length === 0) {
      console.log('✅ All vendors have correct service areas!');
      await conn.end();
      return;
    }
    
    console.log(`Found ${mismatched.length} vendor(s) with mismatched service areas:\n`);
    
    for (const vendor of mismatched) {
      console.log(`Vendor ID ${vendor.id} - ${vendor.company_name}`);
      console.log(`  Registered: ${vendor.vendor_city}, ${vendor.vendor_state}`);
      console.log(`  Service Area: ${vendor.service_city || 'NOT SET'}, ${vendor.service_state || 'NOT SET'}`);
      
      // Delete old service areas
      await conn.query('DELETE FROM vendor_service_areas WHERE vendor_id = ?', [vendor.id]);
      
      // Insert correct service area
      await conn.query(`
        INSERT INTO vendor_service_areas 
        (vendor_id, state, city, radius_km, offers_financing)
        VALUES (?, ?, ?, 50, 0)
      `, [vendor.id, vendor.vendor_state, vendor.vendor_city]);
      
      console.log(`  ✅ Fixed: Set service area to ${vendor.vendor_city}, ${vendor.vendor_state}\n`);
    }
    
    console.log('=== RECOMPUTING ELIGIBILITY ===\n');
    
    // Get all open requirements that might have been affected
    const affectedStates = [...new Set(mismatched.map(v => v.vendor_state.toLowerCase()))];
    const affectedCities = [...new Set(mismatched.map(v => v.vendor_city.toLowerCase()))];
    
    console.log(`Affected regions: ${affectedStates.length} states, ${affectedCities.length} cities\n`);
    
    // Find requirements in affected regions
    const placeholders = affectedCities.map(() => 'LOWER(city) = ?').join(' OR ');
    const [requirements] = await conn.query(`
      SELECT id, requirement_code, city, state, property_type
      FROM requirements
      WHERE (${placeholders})
        AND status IN ('open_for_bidding', 'bidding')
        AND deleted_at IS NULL
    `, affectedCities);
    
    console.log(`Found ${requirements.length} requirement(s) to recompute eligibility\n`);
    
    for (const req of requirements) {
      console.log(`Recomputing ${req.requirement_code} (${req.city}, ${req.state})...`);
      
      // Delete old eligibility
      await conn.query('DELETE FROM requirement_vendor_eligibility WHERE requirement_id = ?', [req.id]);
      
      // Find eligible vendors based on property type
      let query, params;
      
      if (req.property_type === 'residential') {
        // Residential: exact city + state match
        query = `
          SELECT DISTINCT v.id AS vendor_id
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
        `;
        params = [req.state, req.city];
      } else {
        // Commercial/Industrial: state-level match
        query = `
          SELECT DISTINCT v.id AS vendor_id
          FROM vendors v
          JOIN users u ON v.user_id = u.id
          JOIN vendor_service_areas vsa ON vsa.vendor_id = v.id
          WHERE v.kyc_status = 'approved'
            AND u.status = 'active'
            AND LOWER(TRIM(vsa.state)) = LOWER(TRIM(?))
        `;
        params = [req.state];
      }
      
      const [eligible] = await conn.query(query, params);
      
      // Insert eligibility records
      for (const vendor of eligible) {
        await conn.query(`
          INSERT IGNORE INTO requirement_vendor_eligibility (requirement_id, vendor_id, notified_at)
          VALUES (?, ?, NOW())
        `, [req.id, vendor.vendor_id]);
      }
      
      console.log(`  ✅ ${eligible.length} vendor(s) now eligible\n`);
    }
    
    console.log('=== SUMMARY ===\n');
    console.log(`✅ Fixed ${mismatched.length} vendor service areas`);
    console.log(`✅ Recomputed eligibility for ${requirements.length} requirements`);
    console.log('\n✅ SYNC COMPLETE!');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    throw error;
  } finally {
    await conn.end();
  }
})();
