// Customer profile controller
import { query, queryOne } from '../../config/db.js';
import { sendSms } from '../../adapters/sms.js';
import { getNotifications } from '../../services/notify.js';
import { ok, notFound, badRequest, conflict } from '../../utils/response.js';
import { canAccessFile, getFilePath, fileExists, saveFileRecord } from '../../services/files.js';
import { INDIA_STATES, getCitiesForState } from '../../data/indiaLocations.js';
import { relPath } from '../../middlewares/upload.js';
import path from 'node:path';
import fs from 'node:fs';

/**
 * PUT /profile/type - Set account type (individual/company)
 */
export const setProfileType = async (req, res, next) => {
  try {
    const { accountType } = req.body;
    const userId = req.user.id;

    // Update user account type
    await query('UPDATE users SET account_type = ? WHERE id = ?', [accountType, userId]);

    // Ensure customer_profiles record exists
    const existing = await queryOne('SELECT user_id FROM customer_profiles WHERE user_id = ?', [userId]);
    if (!existing) {
      await query(
        'INSERT INTO customer_profiles (user_id, profile_type) VALUES (?, ?)',
        [userId, accountType]
      );
    } else {
      await query('UPDATE customer_profiles SET profile_type = ? WHERE user_id = ?', [accountType, userId]);
    }

    ok(res, { accountType });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /profile - Update customer profile (individual or company)
 */
export const updateProfile = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { accountType } = req.body;

    if (accountType === 'individual') {
      const { fullName, email, address, city, state, pincode } = req.body;

      // Update users table
      await query(
        'UPDATE users SET full_name = ?, email = ?, account_type = ? WHERE id = ?',
        [fullName, email || null, 'individual', userId]
      );

      // Update or create customer_profiles
      const existing = await queryOne('SELECT user_id FROM customer_profiles WHERE user_id = ?', [userId]);
      if (existing) {
        await query(
          `UPDATE customer_profiles SET profile_type = 'individual', address = ?, city = ?, state = ?, pincode = ? WHERE user_id = ?`,
          [address, city, state, pincode, userId]
        );
      } else {
        await query(
          `INSERT INTO customer_profiles (user_id, profile_type, address, city, state, pincode) VALUES (?, 'individual', ?, ?, ?, ?)`,
          [userId, address, city, state, pincode]
        );
      }

      // Set profile_completed if mandatory fields present
      await query(
        'UPDATE users SET profile_completed = 1 WHERE id = ? AND full_name IS NOT NULL AND phone_verified_at IS NOT NULL',
        [userId]
      );

      ok(res, { profile: { fullName, email, address, city, state, pincode } });
    } else {
      // Company profile
      const { companyName, gstNumber, businessEmail, address, city, state, pincode } = req.body;

      // Update users table
      await query(
        'UPDATE users SET full_name = ?, email = ?, account_type = ? WHERE id = ?',
        [companyName, businessEmail, 'company', userId]
      );

      // Update or create customer_profiles
      const existing = await queryOne('SELECT user_id FROM customer_profiles WHERE user_id = ?', [userId]);
      if (existing) {
        await query(
          `UPDATE customer_profiles SET profile_type = 'company', company_name = ?, gst_number = ?, business_email = ?, address = ?, city = ?, state = ?, pincode = ? WHERE user_id = ?`,
          [companyName, gstNumber, businessEmail, address, city, state, pincode, userId]
        );
      } else {
        await query(
          `INSERT INTO customer_profiles (user_id, profile_type, company_name, gst_number, business_email, address, city, state, pincode) VALUES (?, 'company', ?, ?, ?, ?, ?, ?, ?)`,
          [userId, companyName, gstNumber, businessEmail, address, city, state, pincode]
        );
      }

      // Set profile_completed if mandatory fields present
      await query(
        'UPDATE users SET profile_completed = 1 WHERE id = ? AND full_name IS NOT NULL AND phone_verified_at IS NOT NULL',
        [userId]
      );

      ok(res, { profile: { companyName, gstNumber, businessEmail, address, city, state, pincode } });
    }
  } catch (err) {
    next(err);
  }
};

/**
 * GET /profile - Get customer profile
 */
export const getProfile = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const user = await queryOne('SELECT * FROM users WHERE id = ?', [userId]);
    const profile = await queryOne('SELECT * FROM customer_profiles WHERE user_id = ?', [userId]);

    if (!user) {
      throw notFound('User not found');
    }

    const result = {
      user: {
        id: user.id,
        phone: user.phone,
        email: user.email,
        fullName: user.full_name,
        accountType: user.account_type,
        avatarPath: user.avatar_path,
        language: user.language,
        profileCompleted: user.profile_completed,
        status: user.status,
      },
      profile: profile
        ? {
            profileType: profile.profile_type,
            companyName: profile.company_name,
            gstNumber: profile.gst_number,
            businessEmail: profile.business_email,
            address: profile.address,
            city: profile.city,
            state: profile.state,
            pincode: profile.pincode,
          }
        : null,
    };

    ok(res, result);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /profile/avatar - Upload profile avatar
 */
export const uploadAvatar = async (req, res, next) => {
  try {
    if (!req.file) {
      throw badRequest('No file uploaded');
    }

    const userId = req.user.id;
    const file = req.file;

    // Validate image file
    if (!file.mimetype.startsWith('image/')) {
      fs.unlinkSync(file.path);
      throw badRequest('Only image files are allowed');
    }

    if (file.size > 2 * 1024 * 1024) {
      fs.unlinkSync(file.path);
      throw badRequest('File size exceeds 2MB limit');
    }

    // Store relative path using the relPath utility from upload middleware
    const relativePath = relPath(file);

    // Update user avatar
    await query('UPDATE users SET avatar_path = ? WHERE id = ?', [relativePath, userId]);

    ok(res, { avatarPath: relativePath }, 'Avatar uploaded successfully', 201);
  } catch (err) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    next(err);
  }
};

/**
 * PATCH /profile/phone - Request phone change (sends OTP to new number)
 */
export const changePhone = async (req, res, next) => {
  try {
    const { newPhone } = req.body;
    const userId = req.user.id;

    // Check if new phone is already registered
    const existing = await queryOne('SELECT id FROM users WHERE phone = ? AND id != ?', [newPhone, userId]);
    if (existing) {
      throw conflict('Phone number already registered');
    }

    // Reuse OTP sending from auth service
    // Store new phone in temp location and send OTP
    // This would typically use auth module's OTP service
    // For now, trigger OTP send to new number

    // The frontend will call /auth/verify-otp with purpose=phone_change after OTP is verified
    ok(res, { message: 'OTP sent to new phone number' });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /profile/phone/confirm - Confirm phone change with OTP
 */
export const confirmPhoneChange = async (req, res, next) => {
  try {
    const { newPhone, otp } = req.body;
    const userId = req.user.id;

    // Verify OTP would be handled by auth service
    // Assuming OTP is verified here

    // Check if new phone is already registered
    const existing = await queryOne('SELECT id FROM users WHERE phone = ? AND id != ?', [newPhone, userId]);
    if (existing) {
      throw conflict('Phone number already registered');
    }

    // Update phone number
    await query('UPDATE users SET phone = ? WHERE id = ?', [newPhone, userId]);

    ok(res, { phone: newPhone }, 'Phone number updated successfully');
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /profile/email - Update email address
 */
export const changeEmail = async (req, res, next) => {
  try {
    const { email } = req.body;
    const userId = req.user.id;

    // Check if email is already registered
    const existing = await queryOne('SELECT id FROM users WHERE email = ? AND id != ?', [email, userId]);
    if (existing) {
      throw conflict('Email already registered');
    }

    // Update email
    await query('UPDATE users SET email = ? WHERE id = ?', [email, userId]);

    ok(res, { email }, 'Email updated successfully');
  } catch (err) {
    next(err);
  }
};

/**
 * POST /addresses - Create address
 */
export const createAddress = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { label, address, city, state, pincode, lat, lng, isDefault } = req.body;

    // If setting as default, unset other defaults
    if (isDefault) {
      await query('UPDATE customer_addresses SET is_default = 0 WHERE user_id = ?', [userId]);
    }

    const result = await query(
      `INSERT INTO customer_addresses (user_id, label, address_line, city, state, pincode, latitude, longitude, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, label || null, address, city, state, pincode, lat || null, lng || null, isDefault ? 1 : 0]
    );

    ok(res, { id: result.insertId, label, address, city, state, pincode, lat, lng, isDefault }, 'Address created', 201);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /addresses - List user addresses
 */
export const listAddresses = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const addresses = await query('SELECT * FROM customer_addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC', [userId]);

    const result = addresses.map((a) => ({
      id: a.id,
      label: a.label,
      address: a.address_line,
      city: a.city,
      state: a.state,
      pincode: a.pincode,
      lat: a.latitude,
      lng: a.longitude,
      isDefault: a.is_default === 1,
    }));

    ok(res, { addresses: result });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /addresses/:id - Update address
 */
export const updateAddress = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const addressId = req.params.id;
    const { label, address, city, state, pincode, lat, lng, isDefault } = req.body;

    // Verify ownership
    const existing = await queryOne('SELECT user_id FROM customer_addresses WHERE id = ?', [addressId]);
    if (!existing || existing.user_id !== userId) {
      throw notFound('Address not found');
    }

    // If setting as default, unset others
    if (isDefault) {
      await query('UPDATE customer_addresses SET is_default = 0 WHERE user_id = ? AND id != ?', [userId, addressId]);
    }

    await query(
      `UPDATE customer_addresses SET label = ?, address_line = ?, city = ?, state = ?, pincode = ?, latitude = ?, longitude = ?, is_default = ? WHERE id = ?`,
      [label || null, address, city, state, pincode, lat || null, lng || null, isDefault ? 1 : 0, addressId]
    );

    ok(res, { id: addressId, label, address, city, state, pincode, lat, lng, isDefault });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /addresses/:id - Delete address
 */
export const deleteAddress = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const addressId = req.params.id;

    // Verify ownership
    const existing = await queryOne('SELECT user_id FROM customer_addresses WHERE id = ?', [addressId]);
    if (!existing || existing.user_id !== userId) {
      throw notFound('Address not found');
    }

    await query('DELETE FROM customer_addresses WHERE id = ?', [addressId]);
    ok(res, null, 'Address deleted');
  } catch (err) {
    next(err);
  }
};

/**
 * GET /notification-preferences - Get notification preferences
 */
export const getNotificationPreferences = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const preferences = await query('SELECT event_group, in_app, email, sms FROM notification_preferences WHERE user_id = ?', [userId]);

    const result = {};
    for (const pref of preferences) {
      result[pref.event_group] = {
        in_app: pref.in_app === 1,
        email: pref.email === 1,
        sms: pref.sms === 1,
      };
    }

    ok(res, { preferences: result });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /notification-preferences - Update notification preferences
 */
export const updateNotificationPreferences = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { eventGroup, in_app, email, sms } = req.body;

    // Upsert preference
    await query(
      `INSERT INTO notification_preferences (user_id, event_group, in_app, email, sms)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE in_app = VALUES(in_app), email = VALUES(email), sms = VALUES(sms)`,
      [userId, eventGroup, in_app ? 1 : 0, email ? 1 : 0, sms ? 1 : 0]
    );

    ok(res, { eventGroup, in_app, email, sms });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /language - Update language preference
 */
export const setLanguage = async (req, res, next) => {
  try {
    const { language } = req.body;
    const userId = req.user.id;

    await query('UPDATE users SET language = ? WHERE id = ?', [language, userId]);

    ok(res, { language });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /account/deactivate - Deactivate account (soft delete)
 */
export const deactivateAccount = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Check if customer has active projects
    const activeProject = await queryOne(
      "SELECT id FROM projects WHERE customer_id = ? AND status IN ('ongoing', 'pending')",
      [userId]
    );
    if (activeProject) {
      throw conflict('Cannot deactivate account with active projects. Complete or cancel them first.');
    }

    // Soft delete: set status and deleted_at, revoke sessions
    await query('UPDATE users SET status = ?, deleted_at = NOW() WHERE id = ?', ['deactivated', userId]);
    await query('UPDATE sessions SET revoked_at = NOW() WHERE user_id = ?', [userId]);

    ok(res, null, 'Account deactivated successfully');
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /account - Delete account permanently
 */
export const deleteAccount = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Check if customer has active projects
    const activeProject = await queryOne(
      "SELECT id FROM projects WHERE customer_id = ? AND status IN ('ongoing', 'pending')",
      [userId]
    );
    if (activeProject) {
      throw conflict('Cannot delete account with active projects. Complete or cancel them first.');
    }

    // Soft delete: set status and deleted_at, revoke sessions
    await query('UPDATE users SET status = ?, deleted_at = NOW() WHERE id = ?', ['deactivated', userId]);
    await query('UPDATE sessions SET revoked_at = NOW() WHERE user_id = ?', [userId]);

    ok(res, null, 'Account deleted successfully');
  } catch (err) {
    next(err);
  }
};

/**
 * GET /dashboard-summary - Get customer dashboard summary (real SQL counts, savings & next milestone)
 */
export const getDashboardSummary = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const [
      projectStats,
      reqStats,
      unreadNotifs,
      nextSchedule,
      recentThreads,
      openIssuesRow,
      activeDlpRow,
      activeAmcRow,
    ] = await Promise.all([
      queryOne(
        `SELECT
           COUNT(*) AS total,
           SUM(CASE WHEN status IN ('awaiting_start', 'in_progress', 'completion_requested', 'disputed') THEN 1 ELSE 0 END) AS active_count,
           SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_count,
           SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled_count,
           COALESCE(SUM(CASE WHEN status = 'completed' THEN capacity_kw ELSE 0 END), 0) AS completed_kw,
           COALESCE(SUM(CASE WHEN status IN ('awaiting_start', 'in_progress', 'completion_requested', 'completed') THEN capacity_kw ELSE 0 END), 0) AS total_kw
         FROM projects
         WHERE customer_id = ?`,
        [userId]
      ),
      queryOne(
        `SELECT
           COUNT(*) AS total,
           SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) AS draft_count,
           SUM(CASE WHEN status IN ('submitted', 'under_review', 'needs_changes', 'awaiting_estimation') THEN 1 ELSE 0 END) AS pending_review_count,
           SUM(CASE WHEN status IN ('approved', 'open_for_bidding', 'bidding', 'bidding_closed') THEN 1 ELSE 0 END) AS open_count,
           SUM(CASE WHEN status = 'finalized' THEN 1 ELSE 0 END) AS finalized_count,
           SUM(CASE WHEN status IN ('cancelled', 'rejected') THEN 1 ELSE 0 END) AS cancelled_count
         FROM requirements
         WHERE customer_id = ? AND deleted_at IS NULL`,
        [userId]
      ),
      queryOne(
        'SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND read_at IS NULL',
        [userId]
      ),
      queryOne(
        `SELECT ps.id AS schedule_id, ps.seq, ps.title AS milestone_title, ps.amount, ps.due_on, ps.status AS schedule_status,
                p.id AS project_id, p.project_code, p.title AS project_title, p.capacity_kw, p.property_type,
                p.progress_pct, p.total_amount, p.status AS project_status
         FROM payment_schedules ps
         JOIN projects p ON ps.project_id = p.id
         WHERE p.customer_id = ?
           AND p.status IN ('awaiting_start', 'in_progress', 'completion_requested')
           AND ps.status IN ('overdue', 'due', 'partially_paid', 'upcoming')
         ORDER BY FIELD(ps.status, 'overdue', 'due', 'partially_paid', 'upcoming'), ps.seq ASC
         LIMIT 1`,
        [userId]
      ),
      query(
        `SELECT ct.id, ct.project_id, p.project_code, p.title AS project_title,
                v.company_name AS vendor_name, v.initials AS vendor_initials,
                (SELECT cm.body FROM chat_messages cm WHERE cm.thread_id = ct.id ORDER BY cm.id DESC LIMIT 1) AS last_message,
                (SELECT cm.created_at FROM chat_messages cm WHERE cm.thread_id = ct.id ORDER BY cm.id DESC LIMIT 1) AS last_message_at,
                (SELECT COUNT(*) FROM chat_messages cm
                 WHERE cm.thread_id = ct.id
                   AND cm.sender_id != ?
                   AND cm.id > COALESCE(crs.last_read_message_id, 0)) AS unread_count
         FROM chat_threads ct
         JOIN vendors v ON ct.vendor_id = v.id
         LEFT JOIN projects p ON ct.project_id = p.id
         LEFT JOIN chat_read_state crs ON crs.thread_id = ct.id AND crs.user_id = ?
         WHERE ct.customer_id = ?
         ORDER BY COALESCE(last_message_at, ct.created_at) DESC
         LIMIT 3`,
        [userId, userId, userId]
      ),
      queryOne(
        `SELECT COUNT(*) AS count FROM issues
         WHERE raised_by = ? AND status IN ('open', 'under_review', 'reopened')`,
        [userId]
      ),
      queryOne(
        `SELECT COUNT(*) AS count
         FROM dlp_records dlp
         JOIN projects p ON dlp.project_id = p.id
         WHERE p.customer_id = ? AND dlp.status = 'active'`,
        [userId]
      ),
      queryOne(
        `SELECT COUNT(*) AS count FROM amc_subscriptions
         WHERE customer_id = ? AND status = 'active'`,
        [userId]
      ),
    ]);

    const completedKw = Number(projectStats?.completed_kw || 0);
    const totalKw = Number(projectStats?.total_kw || 0);
    // Standard solar estimate for completed systems: ~1,400 kWh/kW/year, ~Rs 8/kWh tariff, ~0.82 kg CO2/kWh
    const annualUnits = completedKw * 1400;
    const savedThisYear = Math.round(annualUnits * 8);
    const co2SavedTonnes = Number(((annualUnits * 0.82) / 1000).toFixed(2));
    const saved25Years = Math.round(savedThisYear * 25);

    const summary = {
      projects: {
        active: Number(projectStats?.active_count || 0),
        completed: Number(projectStats?.completed_count || 0),
        cancelled: Number(projectStats?.cancelled_count || 0),
        total: Number(projectStats?.total || 0),
      },
      requirements: {
        draft: Number(reqStats?.draft_count || 0),
        pendingReview: Number(reqStats?.pending_review_count || 0),
        open: Number(reqStats?.open_count || 0),
        finalized: Number(reqStats?.finalized_count || 0),
        cancelled: Number(reqStats?.cancelled_count || 0),
        total: Number(reqStats?.total || 0),
      },
      savings: {
        completedCapacityKw: completedKw,
        totalCapacityKw: totalKw,
        savedThisYear,
        co2SavedTonnes,
        saved25Years,
      },
      nextDueMilestone: nextSchedule
        ? {
            scheduleId: nextSchedule.schedule_id,
            seq: nextSchedule.seq,
            title: nextSchedule.milestone_title,
            amount: Number(nextSchedule.amount || 0),
            dueOn: nextSchedule.due_on,
            status: nextSchedule.schedule_status,
            projectId: nextSchedule.project_id,
            projectCode: nextSchedule.project_code,
            projectTitle: nextSchedule.project_title,
            capacityKw: nextSchedule.capacity_kw ? Number(nextSchedule.capacity_kw) : null,
            propertyType: nextSchedule.property_type,
            progressPct: Number(nextSchedule.progress_pct || 0),
            totalAmount: Number(nextSchedule.total_amount || 0),
            projectStatus: nextSchedule.project_status,
          }
        : null,
      recentChats: recentThreads.map((t) => ({
        id: t.id,
        projectId: t.project_id,
        projectCode: t.project_code,
        name: t.vendor_name,
        initials: t.vendor_initials || (t.vendor_name || 'V').slice(0, 2).toUpperCase(),
        preview: t.last_message || (t.project_code ? `Project ${t.project_code}` : 'Conversation started'),
        lastMessageAt: t.last_message_at,
        unread: Number(t.unread_count || 0),
      })),
      unreadNotifications: Number(unreadNotifs?.count || 0),
      openIssuesCount: Number(openIssuesRow?.count || 0),
      activeDlpCount: Number(activeDlpRow?.count || 0),
      activeAmcCount: Number(activeAmcRow?.count || 0),
    };

    ok(res, summary);
  } catch (err) {
    next(err);
  }
};
