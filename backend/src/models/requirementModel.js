import pool from '../config/db.js';

class RequirementModel {
  /**
   * Create a new project requirement
   */
  static async create({
    userId,
    projectCode,
    projectTitle,
    propertyType = 'residential',
    solutionType = [],
    capacity = null,
    capacityKnown = 'yes',
    location,
    additionalNotes = null,
    sitePhotos = []
  }) {
    const sql = `
      INSERT INTO customer_requirements (
        user_id, project_code, project_title, property_type,
        solution_type, capacity, capacity_known, location,
        additional_notes, site_photos, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Under Review')
    `;

    const [result] = await pool.query(sql, [
      userId,
      projectCode,
      projectTitle,
      propertyType,
      JSON.stringify(solutionType),
      capacity,
      capacityKnown,
      location,
      additionalNotes,
      JSON.stringify(sitePhotos)
    ]);

    return result.insertId;
  }

  /**
   * Get all requirements posted by a user
   */
  static async findByUserId(userId) {
    const sql = `
      SELECT id, project_code, user_id, project_title, property_type,
             solution_type, capacity, capacity_known, location,
             additional_notes, site_photos, status, created_at, updated_at
      FROM customer_requirements
      WHERE user_id = ?
      ORDER BY created_at DESC
    `;
    const [rows] = await pool.query(sql, [userId]);
    return rows.map(r => ({
      ...r,
      solution_type: typeof r.solution_type === 'string' ? JSON.parse(r.solution_type) : (r.solution_type || []),
      site_photos: typeof r.site_photos === 'string' ? JSON.parse(r.site_photos) : (r.site_photos || [])
    }));
  }

  /**
   * Find single requirement by project_code
   */
  static async findByCode(projectCode) {
    const sql = `
      SELECT id, project_code, user_id, project_title, property_type,
             solution_type, capacity, capacity_known, location,
             additional_notes, site_photos, status, created_at, updated_at
      FROM customer_requirements
      WHERE project_code = ?
      LIMIT 1
    `;
    const [rows] = await pool.query(sql, [projectCode]);
    if (!rows[0]) return null;
    const r = rows[0];
    return {
      ...r,
      solution_type: typeof r.solution_type === 'string' ? JSON.parse(r.solution_type) : (r.solution_type || []),
      site_photos: typeof r.site_photos === 'string' ? JSON.parse(r.site_photos) : (r.site_photos || [])
    };
  }
}

export default RequirementModel;
