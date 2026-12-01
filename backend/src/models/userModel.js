import pool from '../config/db.js';

class UserModel {
  // Find user by ID (with profile details)
  static async findById(id) {
    const query = `
      SELECT u.id, u.phone_number, u.email, u.role, u.profile_type, u.status,
             u.is_phone_verified, u.is_email_verified, u.created_at, u.updated_at,
             p.full_name, p.company_name, p.contact_person, p.gst_number, p.pan_number,
             p.address, p.city, p.state, p.pincode, p.avatar_url
      FROM users u
      LEFT JOIN user_profiles p ON u.id = p.user_id
      WHERE u.id = ?
      LIMIT 1
    `;
    const [rows] = await pool.query(query, [id]);
    return rows[0] || null;
  }

  // Find user by phone number
  static async findByPhone(phoneNumber) {
    const query = `
      SELECT u.*, p.full_name, p.company_name
      FROM users u
      LEFT JOIN user_profiles p ON u.id = p.user_id
      WHERE u.phone_number = ?
      LIMIT 1
    `;
    const [rows] = await pool.query(query, [phoneNumber]);
    return rows[0] || null;
  }

  // Find user by email
  static async findByEmail(email) {
    const query = `
      SELECT u.*, p.full_name, p.company_name
      FROM users u
      LEFT JOIN user_profiles p ON u.id = p.user_id
      WHERE u.email = ?
      LIMIT 1
    `;
    const [rows] = await pool.query(query, [email]);
    return rows[0] || null;
  }

  // Find user with password hash (for login verification)
  static async findForAuth(identifier) {
    const query = `
      SELECT u.*, p.full_name, p.company_name
      FROM users u
      LEFT JOIN user_profiles p ON u.id = p.user_id
      WHERE u.email = ? OR u.phone_number = ?
      LIMIT 1
    `;
    const [rows] = await pool.query(query, [identifier, identifier]);
    return rows[0] || null;
  }

  // Create user
  static async create({ phoneNumber, email, passwordHash, role = 'customer', profileType = 'individual' }) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const insertUserSql = `
        INSERT INTO users (phone_number, email, password_hash, role, profile_type)
        VALUES (?, ?, ?, ?, ?)
      `;
      const [userResult] = await connection.query(insertUserSql, [
        phoneNumber || null,
        email || null,
        passwordHash || null,
        role,
        profileType
      ]);

      const userId = userResult.insertId;

      // Automatically initialize an empty profile entry
      const insertProfileSql = `
        INSERT INTO user_profiles (user_id)
        VALUES (?)
      `;
      await connection.query(insertProfileSql, [userId]);

      await connection.commit();
      return userId;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  // Update profile
  static async updateProfile(userId, profileData) {
    const fields = [];
    const values = [];

    const allowedFields = [
      'full_name', 'company_name', 'contact_person', 'gst_number',
      'pan_number', 'address', 'city', 'state', 'pincode', 'avatar_url'
    ];

    for (const key of allowedFields) {
      if (profileData[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(profileData[key]);
      }
    }

    if (fields.length === 0) return false;

    values.push(userId);
    const sql = `UPDATE user_profiles SET ${fields.join(', ')} WHERE user_id = ?`;
    const [result] = await pool.query(sql, values);
    return result.affectedRows > 0;
  }

  // Update user base fields (role, profile_type, email, status, etc.)
  static async updateUser(userId, data) {
    const fields = [];
    const values = [];

    const allowed = ['email', 'phone_number', 'role', 'profile_type', 'status', 'is_phone_verified', 'is_email_verified'];
    for (const key of allowed) {
      if (data[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(data[key]);
      }
    }

    if (fields.length === 0) return false;

    values.push(userId);
    const sql = `UPDATE users SET ${fields.join(', ')} WHERE id = ?`;
    const [result] = await pool.query(sql, values);
    return result.affectedRows > 0;
  }

  // Save or Update Bank Account
  static async saveBankAccount(userId, { accountHolderName, accountNumber, ifscCode, bankName, branchName }) {
    const checkSql = `SELECT id FROM user_bank_accounts WHERE user_id = ? LIMIT 1`;
    const [existing] = await pool.query(checkSql, [userId]);

    if (existing && existing.length > 0) {
      const updateSql = `
        UPDATE user_bank_accounts 
        SET account_holder_name = ?, account_number = ?, ifsc_code = ?, bank_name = ?, branch_name = ?
        WHERE user_id = ?
      `;
      await pool.query(updateSql, [accountHolderName, accountNumber, ifscCode, bankName, branchName || null, userId]);
      return existing[0].id;
    } else {
      const insertSql = `
        INSERT INTO user_bank_accounts (user_id, account_holder_name, account_number, ifsc_code, bank_name, branch_name)
        VALUES (?, ?, ?, ?, ?, ?)
      `;
      const [insertResult] = await pool.query(insertSql, [
        userId, accountHolderName, accountNumber, ifscCode, bankName, branchName || null
      ]);
      return insertResult.insertId;
    }
  }

  // Get Bank Account for user
  static async getBankAccount(userId) {
    const sql = `
      SELECT id, user_id, account_holder_name, account_number, ifsc_code, bank_name, branch_name, is_primary, created_at, updated_at
      FROM user_bank_accounts
      WHERE user_id = ?
      LIMIT 1
    `;
    const [rows] = await pool.query(sql, [userId]);
    return rows[0] || null;
  }
}

export default UserModel;
