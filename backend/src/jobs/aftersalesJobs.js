import { runTrackedJob } from '../services/jobRunner.js';
import {
  runCloseBiddingJob,
  runOtpCleanupJob,
  runDlpEscalationJob,
  runDlpExpiryReminderJob,
  runAmcRenewalReminderJob,
  runMilestonePaymentReminderJob,
  runSessionCleanupJob,
  runVendorKycStaleJob,
} from './handlers.js';

export const closeExpiredBidding = () => runTrackedJob('close_bidding', runCloseBiddingJob);
export const cleanupExpiredOtps = () => runTrackedJob('otp_cleanup', runOtpCleanupJob);
export const escalateOverdueDlpRequests = () => runTrackedJob('dlp.escalate_overdue', runDlpEscalationJob);
export const sendDlpExpiryReminders = () => runTrackedJob('dlp.expiry_reminders', runDlpExpiryReminderJob);
export const sendAmcRenewalReminders = () => runTrackedJob('amc.renewal_reminders', runAmcRenewalReminderJob);
export const sendMilestonePaymentReminders = () =>
  runTrackedJob('milestone_payment_reminder', runMilestonePaymentReminderJob);
export const cleanupExpiredSessions = () => runTrackedJob('session_cleanup', runSessionCleanupJob);
export const remindStaleVendorKyc = () => runTrackedJob('vendor_kyc_stale', runVendorKycStaleJob);

export const JOB_REGISTRY = {
  close_bidding: closeExpiredBidding,
  otp_cleanup: cleanupExpiredOtps,
  dlp_escalation: () => runTrackedJob('dlp_escalation', runDlpEscalationJob),
  dlp_expiry_reminder: () => runTrackedJob('dlp_expiry_reminder', runDlpExpiryReminderJob),
  amc_renewal_reminder: () => runTrackedJob('amc_renewal_reminder', runAmcRenewalReminderJob),
  milestone_payment_reminder: sendMilestonePaymentReminders,
  session_cleanup: cleanupExpiredSessions,
  vendor_kyc_stale: remindStaleVendorKyc,
  // Phase 13 aliases
  'dlp.escalate_overdue': escalateOverdueDlpRequests,
  'dlp.expiry_reminders': sendDlpExpiryReminders,
  'amc.renewal_reminders': sendAmcRenewalReminders,
};
