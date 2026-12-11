// Creates the first Super Admin from .env (SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD). Idempotent.
import bcrypt from 'bcryptjs';

export default async function seedSuperAdmin(conn) {
  const email = process.env.SEED_ADMIN_EMAIL || 'admin@zbe.local';
  const password = process.env.SEED_ADMIN_PASSWORD || 'ChangeMe@123';
  const name = process.env.SEED_ADMIN_NAME || 'ZBE Super Admin';
  const hash = await bcrypt.hash(password, 10);

  const [existing] = await conn.query('SELECT id FROM users WHERE email = ?', [email]);
  let userId;
  if (existing.length) {
    userId = existing[0].id;
  } else {
    const [r] = await conn.query(
      `INSERT INTO users (email, full_name, password_hash, status, profile_completed) VALUES (?, ?, ?, 'active', 1)`,
      [email, name, hash]
    );
    userId = r.insertId;
  }
  await conn.query('INSERT IGNORE INTO user_roles (user_id, role_id) VALUES (?, 5)', [userId]);
  console.log(`\n   super admin: ${email}  (change the password after first login)`);
}
