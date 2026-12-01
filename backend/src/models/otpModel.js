import pool from '../config/db.js';

class OtpModel {
  static async createOtp(phoneNumber, email, otpCode, purpose = 'login', durationMinutes = 10) {
    const expiresAt = new Date(Date.now() + durationMinutes * 60 * 1000);
    const query = `
      INSERT INTO otp_verifications (phone_number, email, otp_code, purpose, expires_at)
      VALUES (?, ?, ?, ?, ?)
    `;
    const [result] = await pool.query(query, [phoneNumber || null, email || null, otpCode, purpose, expiresAt]);
    return result.insertId;
  }

  static async verifyOtp(phoneNumber, email, otpCode, purpose = 'login') {
    let query = `
      SELECT * FROM otp_verifications
      WHERE is_used = FALSE AND expires_at > NOW() AND otp_code = ? AND purpose = ?
    `;
    const params = [otpCode, purpose];

    if (phoneNumber) {
      query += ` AND phone_number = ?`;
      params.push(phoneNumber);
    } else if (email) {
      query += ` AND email = ?`;
      params.push(email);
    }

    query += ` ORDER BY id DESC LIMIT 1`;

    const [rows] = await pool.query(query, params);
    if (rows.length === 0) return null;

    const otpRecord = rows[0];
    // Mark OTP as used
    await pool.query(`UPDATE otp_verifications SET is_used = TRUE WHERE id = ?`, [otpRecord.id]);
    return otpRecord;
  }
}

export default OtpModel;
