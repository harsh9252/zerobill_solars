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
