import { query, queryOne, withTransaction } from '../config/db.js';
import { getNumber } from '../services/settings.js';
import { notify, notifyAdmins } from '../services/notify.js';

async function safeNotify(fn) {
  try {
    await fn();
  } catch (err) {
    console.error('[jobs.notify]', err.message);
  }
}

function formatShortDate(d) {
  if (!d) return '';
  return new Date(d).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * 1. close_bidding:
 * When requirement.bidding_deadline passes:
 *  - If live bids exist (verified/shortlisted) -> set status = 'bidding_closed' and notify customer to compare bids.
 *  - If ZERO live bids -> extend by zero_bid_extension_days (default 3) up to zero_bid_max_extensions (default 2)
 *    and notify customer + admins. After max extensions -> close bidding and notify admins to act.
 */
export async function runCloseBiddingJob() {
  const extensionDays = Math.max(1, await getNumber('zero_bid_extension_days', 3));
  const maxExtensions = Math.max(1, await getNumber('zero_bid_max_extensions', 2));

  const actions = await withTransaction(async (conn) => {
    const [dueReqs] = await conn.query(
      `SELECT r.id, r.requirement_code, r.customer_id, r.title, r.status,
              r.bidding_deadline, r.bidding_extensions_count
       FROM requirements r
       WHERE r.deleted_at IS NULL
         AND r.status IN ('approved', 'open_for_bidding', 'bidding')
         AND r.bidding_deadline IS NOT NULL
         AND r.bidding_deadline <= NOW()
       FOR UPDATE`
    );

    const out = [];
    for (const req of dueReqs) {
      const [[bidRow]] = await conn.query(
        `SELECT COUNT(*) AS live_count
         FROM bids
         WHERE requirement_id = ? AND status IN ('verified', 'shortlisted')`,
        [req.id]
      );
      const liveBidsCount = Number(bidRow?.live_count || 0);
      const reqCode = req.requirement_code || `REQ-${req.id}`;

      if (liveBidsCount > 0) {
        await conn.query(
          `UPDATE requirements
           SET status = 'bidding_closed',
               bidding_closed_at = NOW(),
               updated_at = NOW()
           WHERE id = ?`,
          [req.id]
        );
        await conn.query(
          `INSERT INTO requirement_status_history (requirement_id, from_status, to_status, title, description)
           VALUES (?, ?, 'bidding_closed', 'Bidding Closed', ?)`,
          [req.id, req.status, `Bidding window closed with ${liveBidsCount} live bid(s). Compare bids to finalize.`]
        );
        out.push({
          action: 'closed_with_bids',
          requirementId: req.id,
          requirementCode: reqCode,
          customerId: req.customer_id,
          title: req.title,
          liveBidsCount,
        });
      } else {
        const currentExt = Number(req.bidding_extensions_count || 0);
        if (currentExt < maxExtensions) {
          const nextExt = currentExt + 1;
          const nextDeadline = new Date(Date.now() + extensionDays * 24 * 60 * 60 * 1000);
          await conn.query(
            `UPDATE requirements
             SET bidding_deadline = ?,
                 bidding_extensions_count = ?,
                 updated_at = NOW()
             WHERE id = ?`,
            [nextDeadline, nextExt, req.id]
          );
          await conn.query(
            `INSERT INTO requirement_status_history (requirement_id, from_status, to_status, title, description)
             VALUES (?, ?, ?, 'Bidding Deadline Extended (Zero Bids)', ?)`,
            [
              req.id,
              req.status,
              req.status,
              `Zero bids received. Automatically extended by ${extensionDays} day(s) (${nextExt}/${maxExtensions}).`,
            ]
          );
          out.push({
            action: 'extended_zero_bids',
            requirementId: req.id,
            requirementCode: reqCode,
            customerId: req.customer_id,
            title: req.title,
            extensionCount: nextExt,
            maxExtensions,
            extensionDays,
            nextDeadline,
          });
        } else {
          await conn.query(
            `UPDATE requirements
             SET status = 'bidding_closed',
                 bidding_closed_at = NOW(),
                 updated_at = NOW()
             WHERE id = ?`,
            [req.id]
          );
          await conn.query(
            `INSERT INTO requirement_status_history (requirement_id, from_status, to_status, title, description)
             VALUES (?, ?, 'bidding_closed', 'Bidding Closed (Zero Bids - Max Extensions)', ?)`,
            [req.id, req.status, `Reached ${maxExtensions} automatic zero-bid extensions with 0 bids. Escalated to admin.`]
          );
          out.push({
            action: 'max_extensions_reached',
            requirementId: req.id,
            requirementCode: reqCode,
            customerId: req.customer_id,
            title: req.title,
            maxExtensions,
          });
        }
      }
    }
    return out;
  });

  let closedWithBids = 0;
  let extendedZeroBids = 0;
  let maxExtensionsReached = 0;

  for (const item of actions) {
    if (item.action === 'closed_with_bids') {
      closedWithBids++;
      await safeNotify(() =>
        notify({
          userId: item.customerId,
          templateKey: 'bidding.closed',
          substitutions: {
            requirementCode: item.requirementCode,
            title: item.title,
            bidsCount: String(item.liveBidsCount),
          },
          data: { requirementId: item.requirementId, requirementCode: item.requirementCode },
        })
      );
    } else if (item.action === 'extended_zero_bids') {
      extendedZeroBids++;
      const deadlineStr = formatShortDate(item.nextDeadline);
      await safeNotify(() =>
        notify({
          userId: item.customerId,
          templateKey: 'bidding.extended',
          substitutions: {
            requirementCode: item.requirementCode,
            title: item.title,
            days: String(item.extensionDays),
            deadline: deadlineStr,
            extensionCount: String(item.extensionCount),
            maxExtensions: String(item.maxExtensions),
          },
          data: { requirementId: item.requirementId, requirementCode: item.requirementCode },
        })
      );
      await safeNotify(() =>
        notifyAdmins('requirements.review', {
          templateKey: 'bidding.extended',
          substitutions: {
            requirementCode: item.requirementCode,
            title: item.title,
            days: String(item.extensionDays),
            deadline: deadlineStr,
            extensionCount: String(item.extensionCount),
            maxExtensions: String(item.maxExtensions),
          },
          data: { requirementId: item.requirementId, requirementCode: item.requirementCode },
        })
      );
    } else if (item.action === 'max_extensions_reached') {
      maxExtensionsReached++;
      await safeNotify(() =>
        notifyAdmins('requirements.review', {
          templateKey: 'bidding.max_extensions',
          substitutions: {
            requirementCode: item.requirementCode,
            title: item.title,
            maxExtensions: String(item.maxExtensions),
          },
          data: { requirementId: item.requirementId, requirementCode: item.requirementCode },
        })
      );
    }
  }

  return {
    processedCount: actions.length,
    closedWithBids,
    extendedZeroBids,
    maxExtensionsReached,
    requirementIds: actions.map((a) => a.requirementId),
  };
}

/**
 * 2. otp_cleanup:
 * Delete expired otp_codes older than 1 day.
 */
export async function runOtpCleanupJob() {
  const res = await query(
    `DELETE FROM otp_codes WHERE expires_at < DATE_SUB(NOW(), INTERVAL 1 DAY)`
  );
  return { processedCount: Number(res?.affectedRows || 0) };
}

/**
 * 3. dlp_escalation:
 * DLP requests past dlp_vendor_response_hours with no vendor response -> status 'escalated' + notifyAdmins('dlp.manage').
 */
export async function runDlpEscalationJob() {
  const responseHours = await getNumber('dlp_vendor_response_hours', 48);

  const overdueRows = await withTransaction(async (conn) => {
    const [rows] = await conn.query(
      `SELECT dr.id, dr.request_code, dr.project_id, dr.raised_by,
              p.project_code, p.customer_id, v.user_id AS vendor_user_id
       FROM dlp_requests dr
       JOIN projects p ON dr.project_id = p.id
       JOIN vendors v ON p.vendor_id = v.id
       WHERE dr.status IN ('raised', 'under_review')
         AND (
           (dr.vendor_deadline_at IS NOT NULL AND dr.vendor_deadline_at <= NOW())
           OR (? <= 0 AND dr.created_at <= NOW())
           OR (dr.created_at <= DATE_SUB(NOW(), INTERVAL ? HOUR))
         )
       FOR UPDATE`,
      [responseHours, Math.max(0, responseHours)]
    );

    if (rows.length > 0) {
      const ids = rows.map((r) => r.id);
      const ph = ids.map(() => '?').join(',');
      await conn.query(
        `UPDATE dlp_requests
         SET status = 'escalated',
             escalated_at = COALESCE(escalated_at, NOW()),
             admin_note = COALESCE(admin_note, 'Auto-escalated due to vendor response timeout'),
             updated_at = NOW()
         WHERE id IN (${ph})`,
        ids
      );
    }

    return rows;
  });

  for (const r of overdueRows) {
    await safeNotify(() =>
      notifyAdmins('dlp.manage', {
        templateKey: 'dlp.escalated',
        substitutions: {
          requestCode: r.request_code,
          projectCode: r.project_code,
          reason: 'Vendor response deadline exceeded',
        },
        data: { dlpRequestId: r.id, requestCode: r.request_code, projectCode: r.project_code },
      })
    );
    await safeNotify(() =>
      notify({
        userId: r.customer_id,
        templateKey: 'dlp.updated',
        channels: ['in_app'],
        substitutions: {
          requestCode: r.request_code,
          summary: `DLP request ${r.request_code} was escalated to ZBE Admin after vendor timeout.`,
        },
        data: { dlpRequestId: r.id, requestCode: r.request_code },
      })
    );
  }

  return {
    processedCount: overdueRows.length,
    escalatedIds: overdueRows.map((r) => r.id),
  };
}

/**
 * 4. dlp_expiry_reminder:
 * 30 and 7 days before DLP end -> notify customer, and expire past-due DLP records.
 */
export async function runDlpExpiryReminderJob() {
  const daysBefore30 = Math.max(8, await getNumber('dlp_reminder_days_before', 30));

  const expiredRes = await query(
    `UPDATE dlp_records SET status = 'expired' WHERE status = 'active' AND ends_on < CURDATE()`
  );

  // 7-day urgent reminders first
  const due7 = await query(
    `SELECT dlp.id, dlp.ends_on, p.project_code, p.customer_id
     FROM dlp_records dlp
     JOIN projects p ON dlp.project_id = p.id
     WHERE dlp.status = 'active'
       AND dlp.reminder_7_sent_at IS NULL
       AND dlp.ends_on >= CURDATE()
       AND dlp.ends_on <= DATE_ADD(CURDATE(), INTERVAL 7 DAY)`
  );

  let sent7 = 0;
  for (const row of due7) {
    await safeNotify(() =>
      notify({
        userId: row.customer_id,
        templateKey: 'dlp.expiring',
        substitutions: { projectCode: row.project_code, date: formatShortDate(row.ends_on) },
        data: { dlpId: row.id, projectCode: row.project_code, windowDays: 7 },
      })
    );
    await query(
      `UPDATE dlp_records
       SET reminder_7_sent_at = NOW(),
           reminder_30_sent_at = COALESCE(reminder_30_sent_at, NOW()),
           reminder_sent_at = COALESCE(reminder_sent_at, NOW())
       WHERE id = ?`,
      [row.id]
    );
    sent7++;
  }

  // 30-day reminders (excluding rows already marked for 7-day)
  const due30 = await query(
    `SELECT dlp.id, dlp.ends_on, p.project_code, p.customer_id
     FROM dlp_records dlp
     JOIN projects p ON dlp.project_id = p.id
     WHERE dlp.status = 'active'
       AND dlp.reminder_30_sent_at IS NULL
       AND dlp.reminder_sent_at IS NULL
       AND dlp.ends_on > DATE_ADD(CURDATE(), INTERVAL 7 DAY)
       AND dlp.ends_on <= DATE_ADD(CURDATE(), INTERVAL ? DAY)`,
    [daysBefore30]
  );

  let sent30 = 0;
  for (const row of due30) {
    await safeNotify(() =>
      notify({
        userId: row.customer_id,
        templateKey: 'dlp.expiring',
        substitutions: { projectCode: row.project_code, date: formatShortDate(row.ends_on) },
        data: { dlpId: row.id, projectCode: row.project_code, windowDays: daysBefore30 },
      })
    );
    await query(
      `UPDATE dlp_records
       SET reminder_30_sent_at = NOW(),
           reminder_sent_at = COALESCE(reminder_sent_at, NOW())
       WHERE id = ?`,
      [row.id]
    );
    sent30++;
  }

  return {
    processedCount: sent7 + sent30 + Number(expiredRes?.affectedRows || 0),
    remindersSent: sent7 + sent30,
    reminders30Day: sent30,
    reminders7Day: sent7,
    markedExpired: Number(expiredRes?.affectedRows || 0),
  };
}

/**
 * 5. amc_renewal_reminder:
 * 30 and 7 days before subscription end -> notify customer, and expire past-due subscriptions.
 */
export async function runAmcRenewalReminderJob() {
  const daysBefore30 = Math.max(8, await getNumber('amc_renewal_reminder_days_before', 30));

  const expiredRes = await query(
    `UPDATE amc_subscriptions SET status = 'expired' WHERE status = 'active' AND ends_on < CURDATE()`
  );

  const due7 = await query(
    `SELECT id, contract_code, customer_id, ends_on
     FROM amc_subscriptions
     WHERE status = 'active'
       AND reminder_7_sent_at IS NULL
       AND ends_on >= CURDATE()
       AND ends_on <= DATE_ADD(CURDATE(), INTERVAL 7 DAY)`
  );

  let sent7 = 0;
  for (const row of due7) {
    await safeNotify(() =>
      notify({
        userId: row.customer_id,
        templateKey: 'amc.renewal',
        substitutions: { contractCode: row.contract_code, date: formatShortDate(row.ends_on) },
        data: { subscriptionId: row.id, contractCode: row.contract_code, windowDays: 7 },
      })
    );
    await query(
      `UPDATE amc_subscriptions
       SET reminder_7_sent_at = NOW(),
           reminder_30_sent_at = COALESCE(reminder_30_sent_at, NOW()),
           renewal_reminder_sent_at = COALESCE(renewal_reminder_sent_at, NOW())
       WHERE id = ?`,
      [row.id]
    );
    sent7++;
  }

  const due30 = await query(
    `SELECT id, contract_code, customer_id, ends_on
     FROM amc_subscriptions
     WHERE status = 'active'
       AND reminder_30_sent_at IS NULL
       AND renewal_reminder_sent_at IS NULL
       AND ends_on > DATE_ADD(CURDATE(), INTERVAL 7 DAY)
       AND ends_on <= DATE_ADD(CURDATE(), INTERVAL ? DAY)`,
    [daysBefore30]
  );

  let sent30 = 0;
  for (const row of due30) {
    await safeNotify(() =>
      notify({
        userId: row.customer_id,
        templateKey: 'amc.renewal',
        substitutions: { contractCode: row.contract_code, date: formatShortDate(row.ends_on) },
        data: { subscriptionId: row.id, contractCode: row.contract_code, windowDays: daysBefore30 },
      })
    );
    await query(
      `UPDATE amc_subscriptions
       SET reminder_30_sent_at = NOW(),
           renewal_reminder_sent_at = COALESCE(renewal_reminder_sent_at, NOW())
       WHERE id = ?`,
      [row.id]
    );
    sent30++;
  }

  return {
    processedCount: sent7 + sent30 + Number(expiredRes?.affectedRows || 0),
    remindersSent: sent7 + sent30,
    reminders30Day: sent30,
    reminders7Day: sent7,
    markedExpired: Number(expiredRes?.affectedRows || 0),
  };
}

/**
 * 6. milestone_payment_reminder:
 * Unpaid milestone due within milestone_payment_reminder_days (default 2 days) -> notify customer.
 */
export async function runMilestonePaymentReminderJob() {
  const days = Math.max(1, await getNumber('milestone_payment_reminder_days', 2));

  const dueRows = await query(
    `SELECT ps.id, ps.project_id, ps.title, ps.amount, ps.due_on,
            p.project_code, p.customer_id
     FROM payment_schedules ps
     JOIN projects p ON ps.project_id = p.id
     WHERE ps.status IN ('upcoming', 'due', 'partially_paid')
       AND ps.reminder_sent_at IS NULL
       AND ps.due_on IS NOT NULL
       AND ps.due_on >= CURDATE()
       AND ps.due_on <= DATE_ADD(CURDATE(), INTERVAL ? DAY)
       AND p.status IN ('awaiting_start', 'in_progress', 'completion_requested')`,
    [days]
  );

  let sent = 0;
  for (const row of dueRows) {
    await safeNotify(() =>
      notify({
        userId: row.customer_id,
        templateKey: 'payment.milestone_reminder',
        substitutions: {
          projectCode: row.project_code,
          milestoneTitle: row.title,
          amount: String(Number(row.amount || 0)),
          dueOn: formatShortDate(row.due_on),
        },
        data: { scheduleId: row.id, projectId: row.project_id, projectCode: row.project_code },
      })
    );
    await query('UPDATE payment_schedules SET reminder_sent_at = NOW() WHERE id = ?', [row.id]);
    sent++;
  }

  return { processedCount: sent, scheduleIds: dueRows.map((r) => r.id) };
}

/**
 * 7. session_cleanup:
 * Delete revoked or expired sessions older than 30 days.
 */
export async function runSessionCleanupJob() {
  const res = await query(
    `DELETE FROM sessions
     WHERE (revoked_at IS NOT NULL AND revoked_at < DATE_SUB(NOW(), INTERVAL 30 DAY))
        OR (expires_at < DATE_SUB(NOW(), INTERVAL 30 DAY))`
  );
  return { processedCount: Number(res?.affectedRows || 0) };
}

/**
 * 8. vendor_kyc_stale:
 * Remind admins of vendor KYC applications pending review > vendor_kyc_stale_hours (default 48h).
 */
export async function runVendorKycStaleJob() {
  const hours = Math.max(1, await getNumber('vendor_kyc_stale_hours', 48));

  const stale = await query(
    `SELECT id, company_name, kyc_status, kyc_submitted_at
     FROM vendors
     WHERE kyc_status IN ('submitted', 'under_review')
       AND kyc_stale_reminded_at IS NULL
       AND COALESCE(kyc_submitted_at, updated_at) <= DATE_SUB(NOW(), INTERVAL ? HOUR)
     ORDER BY COALESCE(kyc_submitted_at, updated_at) ASC`,
    [hours]
  );

  if (stale.length === 0) {
    return { processedCount: 0, vendorIds: [] };
  }

  const names = stale
    .slice(0, 5)
    .map((v) => v.company_name || `Vendor #${v.id}`)
    .join(', ');
  const summaryNames = stale.length > 5 ? `${names} (+${stale.length - 5} more)` : names;

  await safeNotify(() =>
    notifyAdmins('vendors.kyc.review', {
      templateKey: 'vendor.kyc_stale',
      substitutions: {
        hours: String(hours),
        count: String(stale.length),
        vendors: summaryNames,
      },
      data: { vendorIds: stale.map((v) => v.id), hours },
    })
  );

  const ids = stale.map((v) => v.id);
  const ph = ids.map(() => '?').join(',');
  await query(`UPDATE vendors SET kyc_stale_reminded_at = NOW() WHERE id IN (${ph})`, ids);

  return { processedCount: stale.length, vendorIds: ids };
}

export const JOB_HANDLERS = {
  close_bidding: runCloseBiddingJob,
  otp_cleanup: runOtpCleanupJob,
  dlp_escalation: runDlpEscalationJob,
  dlp_expiry_reminder: runDlpExpiryReminderJob,
  amc_renewal_reminder: runAmcRenewalReminderJob,
  milestone_payment_reminder: runMilestonePaymentReminderJob,
  session_cleanup: runSessionCleanupJob,
  vendor_kyc_stale: runVendorKycStaleJob,
  // Backward-compatible aliases from Phase 13
  'dlp.escalate_overdue': runDlpEscalationJob,
  'dlp.expiry_reminders': runDlpExpiryReminderJob,
  'amc.renewal_reminders': runAmcRenewalReminderJob,
};
