import pool from '../config/db.js';

class SessionModel {
  static async createSession(userId, token, ipAddress, userAgent, expiresAt) {
    const query = `
      INSERT INTO user_sessions (user_id, token, ip_address, user_agent, expires_at)
      VALUES (?, ?, ?, ?, ?)
    `;
    const [result] = await pool.query(query, [userId, token, ipAddress, userAgent, expiresAt]);
    return result.insertId;
  }

  static async findSession(token) {
    const query = `
      SELECT * FROM user_sessions
      WHERE token = ? AND expires_at > NOW()
      LIMIT 1
    `;
    const [rows] = await pool.query(query, [token]);
    return rows[0] || null;
  }

  static async deleteSession(token) {
    const query = `DELETE FROM user_sessions WHERE token = ?`;
    const [result] = await pool.query(query, [token]);
    return result.affectedRows > 0;
  }

  static async deleteAllUserSessions(userId) {
    const query = `DELETE FROM user_sessions WHERE user_id = ?`;
    const [result] = await pool.query(query, [userId]);
    return result.affectedRows > 0;
  }
}

export default SessionModel;
