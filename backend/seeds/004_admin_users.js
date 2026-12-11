// Seeds dev admin users: marketplace_admin and finance_admin from .env variables
// Idempotent - skips if users already exist
import bcryptjs from 'bcryptjs';

export default async function seedAdminUsers(conn) {
  // Get the role IDs
  const [marketplaceAdminRole] = await conn.query(
    'SELECT id FROM roles WHERE code = ?',
    ['marketplace_admin']
  );
  const [financeAdminRole] = await conn.query(
    'SELECT id FROM roles WHERE code = ?',
    ['finance_admin']
  );

  if (!marketplaceAdminRole.length || !financeAdminRole.length) {
    console.log('\n   WARNING: marketplace_admin or finance_admin roles not found. Skipping seed.');
    return;
  }

  const marketplaceAdminRoleId = marketplaceAdminRole[0].id;
  const financeAdminRoleId = financeAdminRole[0].id;

  // Marketplace Admin
  const marketplaceEmail = process.env.SEED_MARKETPLACE_ADMIN_EMAIL || 'marketplace_admin@zbe.local';
  const marketplacePassword = process.env.SEED_MARKETPLACE_ADMIN_PASSWORD || 'ChangeMe@456';
  const marketplaceName = process.env.SEED_MARKETPLACE_ADMIN_NAME || 'Marketplace Admin';
  const marketplaceHash = await bcryptjs.hash(marketplacePassword, 10);

  const [existingMarketplace] = await conn.query(
    'SELECT id FROM users WHERE email = ?',
    [marketplaceEmail]
  );

  let marketplaceAdminId;
  if (existingMarketplace.length) {
    marketplaceAdminId = existingMarketplace[0].id;
  } else {
    const [result] = await conn.query(
      `INSERT INTO users (email, full_name, password_hash, status, profile_completed) VALUES (?, ?, ?, 'active', 1)`,
      [marketplaceEmail, marketplaceName, marketplaceHash]
    );
    marketplaceAdminId = result.insertId;
  }

  await conn.query('INSERT IGNORE INTO user_roles (user_id, role_id) VALUES (?, ?)', [
    marketplaceAdminId,
    marketplaceAdminRoleId,
  ]);
  console.log(`\n   marketplace_admin: ${marketplaceEmail}  (change the password after first login)`);

  // Finance Admin
  const financeEmail = process.env.SEED_FINANCE_ADMIN_EMAIL || 'finance_admin@zbe.local';
  const financePassword = process.env.SEED_FINANCE_ADMIN_PASSWORD || 'ChangeMe@789';
  const financeName = process.env.SEED_FINANCE_ADMIN_NAME || 'Finance Admin';
  const financeHash = await bcryptjs.hash(financePassword, 10);

  const [existingFinance] = await conn.query('SELECT id FROM users WHERE email = ?', [financeEmail]);

  let financeAdminId;
  if (existingFinance.length) {
    financeAdminId = existingFinance[0].id;
  } else {
    const [result] = await conn.query(
      `INSERT INTO users (email, full_name, password_hash, status, profile_completed) VALUES (?, ?, ?, 'active', 1)`,
      [financeEmail, financeName, financeHash]
    );
    financeAdminId = result.insertId;
  }

  await conn.query('INSERT IGNORE INTO user_roles (user_id, role_id) VALUES (?, ?)', [
    financeAdminId,
    financeAdminRoleId,
  ]);
  console.log(`\n   finance_admin: ${financeEmail}  (change the password after first login)`);
}
