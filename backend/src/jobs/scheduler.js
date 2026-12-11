import cron from 'node-cron';
import { enqueueJob, runDueJobs } from './queueRunner.js';

let started = false;
let task = null;

/**
 * Enqueue periodic system jobs based on current wall-clock minute,
 * then process due jobs from `scheduled_jobs`.
 */
export async function tickScheduler(now = new Date()) {
  const minute = now.getMinutes();
  const hour = now.getHours();

  // Every minute: deadline closing & DLP response timeout escalation
  await enqueueJob('close_bidding', { dedupePending: true });
  await enqueueJob('dlp_escalation', { dedupePending: true });

  // Hourly (at :00): OTP cleanup, session cleanup, stale KYC reminders
  if (minute === 0) {
    await enqueueJob('otp_cleanup', { dedupePending: true });
    await enqueueJob('session_cleanup', { dedupePending: true });
    await enqueueJob('vendor_kyc_stale', { dedupePending: true });
  }

  // Daily at 08:00: DLP expiry reminders, AMC renewal reminders, milestone payment reminders
  if (hour === 8 && minute === 0) {
    await enqueueJob('dlp_expiry_reminder', { dedupePending: true });
    await enqueueJob('amc_renewal_reminder', { dedupePending: true });
    await enqueueJob('milestone_payment_reminder', { dedupePending: true });
  }

  return runDueJobs({ limit: 15 });
}

export function startCronScheduler() {
  if (started) return;
  if (process.env.ENABLE_JOBS === 'false') {
    console.log('[cron] Background job runner disabled via ENABLE_JOBS=false');
    return;
  }
  started = true;

  task = cron.schedule('* * * * *', () => {
    tickScheduler().catch((err) => console.error('[cron] tick failed:', err.message));
  });

  console.log('[cron] Scheduled job runner started (* * * * *)');
}

export function stopCronScheduler() {
  if (task) {
    task.stop();
    task = null;
  }
  started = false;
}
