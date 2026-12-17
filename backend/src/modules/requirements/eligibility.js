// Eligibility engine for matching approved requirements to verified vendors
// MVP rules:
// - Residential: approved vendors whose vendor_service_areas cover the requirement's city (within the same state, or whole-state coverage where city IS NULL)
// - Commercial / Industrial: approved vendors whose vendor_service_areas cover the requirement's state
// - Always excludes non-approved or suspended vendors and inactive users.

/**
 * Find eligible vendors for a requirement.
 * @param {object} db - connection (conn.query) or db query function
 * @param {object} requirement - { property_type, state, city }
 * @returns {Promise<Array<{ vendor_id, user_id, company_name, city, state }>>}
 */
export async function findEligibleVendors(conn, requirement) {
  const propertyType = requirement.property_type || requirement.propertyType || 'residential';
  const state = String(requirement.state || '').trim();
  const city = String(requirement.city || '').trim();

  if (!state) return [];

  const runQuery = async (sql, params) => {
    const res = await conn.query(sql, params);
    return Array.isArray(res[0]) ? res[0] : res;
  };

  if (propertyType === 'residential') {
    if (!city) return [];
    return runQuery(
      `SELECT DISTINCT v.id AS vendor_id, v.user_id, v.company_name, v.city, v.state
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
       ORDER BY v.id ASC`,
      [state, city]
    );
  }

  // Commercial and Industrial: vendor serves the same state
  return runQuery(
    `SELECT DISTINCT v.id AS vendor_id, v.user_id, v.company_name, v.city, v.state
     FROM vendors v
     JOIN users u ON v.user_id = u.id
     JOIN vendor_service_areas vsa ON vsa.vendor_id = v.id
     WHERE v.kyc_status = 'approved'
       AND u.status = 'active'
       AND LOWER(TRIM(vsa.state)) = LOWER(TRIM(?))
     ORDER BY v.id ASC`,
    [state]
  );
}

/**
 * Materialise eligible vendors in requirement_vendor_eligibility inside a transaction.
 * @param {object} conn - MySQL transaction connection
 * @param {object} requirement - requirement row with id, property_type, state, city
 * @returns {Promise<Array>} matched vendors
 */
export async function computeAndStoreEligibility(conn, requirement) {
  const matched = await findEligibleVendors(conn, requirement);

  await conn.query('DELETE FROM requirement_vendor_eligibility WHERE requirement_id = ?', [requirement.id]);

  for (const vendor of matched) {
    await conn.query(
      `INSERT IGNORE INTO requirement_vendor_eligibility (requirement_id, vendor_id, notified_at)
       VALUES (?, ?, NOW())`,
      [requirement.id, vendor.vendor_id]
    );
  }

  return matched;
}

/**
 * Recompute eligibility for a specific vendor across all open requirements
 * This should be called when a vendor is approved or updates their service areas
 * @param {object} conn - MySQL connection or transaction
 * @param {number} vendorId - The vendor whose eligibility needs recomputation
 * @returns {Promise<number>} Number of requirements the vendor is now eligible for
 */
export async function recomputeVendorEligibility(conn, vendorId) {
  // Get vendor's service areas
  const serviceAreas = await conn.query(
    `SELECT state, city FROM vendor_service_areas WHERE vendor_id = ?`,
    [vendorId]
  );

  if (!Array.isArray(serviceAreas[0]) || serviceAreas[0].length === 0) {
    return 0; // No service areas, skip
  }

  const areas = Array.isArray(serviceAreas[0]) ? serviceAreas[0] : serviceAreas;

  // Get all open requirements that might match
  const requirements = await conn.query(
    `SELECT id, property_type, state, city 
     FROM requirements 
     WHERE status IN ('open_for_bidding', 'bidding') 
       AND deleted_at IS NULL`,
    []
  );

  const reqs = Array.isArray(requirements[0]) ? requirements[0] : requirements;
  let eligibleCount = 0;

  for (const req of reqs) {
    const matched = await findEligibleVendors(conn, req);
    const isEligible = matched.some(v => v.vendor_id === vendorId);

    if (isEligible) {
      // Add eligibility record if not exists
      await conn.query(
        `INSERT IGNORE INTO requirement_vendor_eligibility (requirement_id, vendor_id, notified_at)
         VALUES (?, ?, NOW())`,
        [req.id, vendorId]
      );
      eligibleCount++;
    } else {
      // Remove eligibility record if exists (in case service areas were removed)
      await conn.query(
        `DELETE FROM requirement_vendor_eligibility 
         WHERE requirement_id = ? AND vendor_id = ?`,
        [req.id, vendorId]
      );
    }
  }

  return eligibleCount;
}
