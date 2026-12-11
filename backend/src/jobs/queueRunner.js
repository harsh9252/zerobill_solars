import crypto from 'node:crypto';
import { query, queryOne } from '../config/db.js';
import { badRequest, notFound } from '../utils/response.js';
import { getNumber } from '../services/settings.js';
import { JOB_HANDLERS } from './handlers.js';

/**
 * Enqueue a job into `scheduled_jobs`.
 * When `dedupePending` is true, skips inserting if a pending/running job with the same job_key already exists.
 */
export async function enqueueJob(
  jobKey,
  { runAt = null, payload = null, maxAttempts = null, dedupePending = false } = {}
) {
  if (dedupePending) {
    const existing = await queryOne(
      `SELECT id FROM scheduled_jobs
       WHERE job_key = ? AND status IN ('pending', 'running')
       LIMIT 1`,
      [jobKey]
    );
    if (existing) {
      return { id: existing.id, jobKey, deduplicated: true };
    }
  }

  const attemptsLimit = maxAttempts ?? (await getNumber('job_max_attempts', 3));
  const res = await query(
    `INSERT INTO scheduled_jobs (job_key, run_at, payload, status, attempts, max_attempts)
     VALUES (?, COALESCE(?, NOW()), ?, 'pending', 0, ?)`,
    [jobKey, runAt ? new Date(runAt) : null, payload ? JSON.stringify(payload) : null, attemptsLimit]
  );

  return { id: res.insertId, jobKey, deduplicated: false };
}

/**
 * Atomically claim up to `limit` due pending jobs using SKIP LOCKED-style UPDATE locking.
 * Two concurrent workers / server instances will never claim the same row.
 */
export async function claimDueJobs({ limit = 10, workerId = null } = {}) {
  const claimToken = workerId || `w_${crypto.randomUUID()}`;
  const safeLimit = Math.max(1, Math.min(100, Number(limit) || 10));

  await query(
    `UPDATE scheduled_jobs
     SET status = 'running',
         locked_at = NOW(),
         locked_by = ?,
         updated_at = NOW()
     WHERE status = 'pending'
       AND locked_at IS NULL
       AND run_at <= NOW()
     ORDER BY run_at ASC, id ASC
     LIMIT ?`,
    [claimToken, safeLimit]
  );

  return query(
    `SELECT * FROM scheduled_jobs
     WHERE locked_by = ? AND status = 'running'
     ORDER BY run_at ASC, id ASC`,
    [claimToken]
  );
}

/**
 * Pick due jobs from `scheduled_jobs`, run them against `registry`, log to `job_runs`,
 * and handle retries up to `max_attempts`.
 */
export async function runDueJobs({ limit = 10, workerId = null, registry = JOB_HANDLERS } = {}) {
  const claimed = await claimDueJobs({ limit, workerId });
  const results = [];

  for (const job of claimed) {
    let payload = null;
    if (job.payload) {
      try {
        payload = typeof job.payload === 'string' ? JSON.parse(job.payload) : job.payload;
      } catch {
        payload = null;
      }
    }

    const runIns = await query(
      `INSERT INTO job_runs (scheduled_job_id, job_key, status, processed_count, started_at)
       VALUES (?, ?, 'running', 0, NOW())`,
      [job.id, job.job_key]
    );
    const runId = runIns.insertId;

    try {
      const handler = registry[job.job_key];
      if (!handler) {
        throw new Error(`No handler registered for job_key "${job.job_key}"`);
      }

      const out = (await handler(payload, job)) || {};
      const processedCount = Number(out.processedCount || 0);

      await query(
        `UPDATE scheduled_jobs
         SET status = 'done',
             locked_at = NULL,
             locked_by = NULL,
             finished_at = NOW(),
             last_error = NULL
         WHERE id = ?`,
        [job.id]
      );

      await query(
        `UPDATE job_runs
         SET status = 'success',
             processed_count = ?,
             details = ?,
             finished_at = NOW()
         WHERE id = ?`,
        [processedCount, JSON.stringify(out), runId]
      );

      results.push({ id: job.id, runId, jobKey: job.job_key, status: 'done', processedCount, details: out });
    } catch (err) {
      const errMsg = err?.stack || err?.message || String(err);
      const nextAttempts = Number(job.attempts || 0) + 1;
      const maxAttempts = Math.max(1, Number(job.max_attempts || 3));
      const exhausted = nextAttempts >= maxAttempts;

      if (exhausted) {
        await query(
          `UPDATE scheduled_jobs
           SET status = 'failed',
               attempts = ?,
               last_error = ?,
               locked_at = NULL,
               locked_by = NULL,
               finished_at = NOW()
           WHERE id = ?`,
          [nextAttempts, errMsg, job.id]
        );
      } else {
        await query(
          `UPDATE scheduled_jobs
           SET status = 'pending',
               attempts = ?,
               last_error = ?,
               locked_at = NULL,
               locked_by = NULL,
               run_at = DATE_ADD(NOW(), INTERVAL 1 MINUTE)
           WHERE id = ?`,
          [nextAttempts, errMsg, job.id]
        );
      }

      await query(
        `UPDATE job_runs
         SET status = 'failed',
             error_message = ?,
             finished_at = NOW()
         WHERE id = ?`,
        [errMsg, runId]
      );

      results.push({
        id: job.id,
        runId,
        jobKey: job.job_key,
        status: exhausted ? 'failed' : 'pending_retry',
        attempts: nextAttempts,
        error: err?.message || String(err),
      });
    }
  }

  return { claimedCount: claimed.length, results };
}

/**
 * Reset a failed (or stuck) scheduled job so it runs on the next tick.
 */
export async function retryScheduledJob(jobId) {
  const job = await queryOne('SELECT * FROM scheduled_jobs WHERE id = ?', [jobId]);
  if (!job) throw notFound('Scheduled job not found');
  if (job.status === 'running') {
    throw badRequest('Cannot retry a job that is currently running');
  }

  await query(
    `UPDATE scheduled_jobs
     SET status = 'pending',
         attempts = 0,
         last_error = NULL,
         locked_at = NULL,
         locked_by = NULL,
         finished_at = NULL,
         run_at = NOW()
     WHERE id = ?`,
    [jobId]
  );

  return queryOne('SELECT * FROM scheduled_jobs WHERE id = ?', [jobId]);
}

export async function listScheduledJobs({ status, jobKey, page = 1, limit = 30 } = {}) {
  const offset = (page - 1) * limit;
  let where = '1=1';
  const params = [];

  if (status) {
    where += ' AND status = ?';
    params.push(status);
  }
  if (jobKey) {
    where += ' AND job_key = ?';
    params.push(jobKey);
  }

  const countRow = await queryOne(`SELECT COUNT(*) AS total FROM scheduled_jobs WHERE ${where}`, params);
  const rows = await query(
    `SELECT * FROM scheduled_jobs
     WHERE ${where}
     ORDER BY FIELD(status, 'failed', 'running', 'pending', 'done'), run_at DESC, id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return {
    items: rows.map((r) => ({
      id: r.id,
      jobKey: r.job_key,
      status: r.status,
      attempts: Number(r.attempts || 0),
      maxAttempts: Number(r.max_attempts || 3),
      lastError: r.last_error,
      runAt: r.run_at,
      lockedAt: r.locked_at,
      finishedAt: r.finished_at,
      createdAt: r.created_at,
      payload: typeof r.payload === 'string' ? JSON.parse(r.payload) : r.payload,
    })),
    total: Number(countRow?.total || 0),
  };
}

export async function listJobRunHistory({ status, jobKey, page = 1, limit = 30 } = {}) {
  const offset = (page - 1) * limit;
  let where = '1=1';
  const params = [];

  if (status) {
    where += ' AND status = ?';
    params.push(status);
  }
  if (jobKey) {
    where += ' AND job_key = ?';
    params.push(jobKey);
  }

  const countRow = await queryOne(`SELECT COUNT(*) AS total FROM job_runs WHERE ${where}`, params);
  const rows = await query(
    `SELECT * FROM job_runs
     WHERE ${where}
     ORDER BY started_at DESC, id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return {
    items: rows.map((r) => ({
      id: r.id,
      scheduledJobId: r.scheduled_job_id,
      jobName: r.job_key,
      jobKey: r.job_key,
      status: r.status,
      processedCount: Number(r.processed_count || 0),
      details: typeof r.details === 'string' ? JSON.parse(r.details) : r.details,
      errorMessage: r.error_message,
      startedAt: r.started_at,
      finishedAt: r.finished_at,
    })),
    total: Number(countRow?.total || 0),
  };
}
