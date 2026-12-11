import { query, queryOne } from '../config/db.js';

/**
 * Executes a background job and logs its execution + failures to `background_jobs`.
 */
export async function runTrackedJob(jobName, fn) {
  const ins = await query(
    `INSERT INTO background_jobs (job_name, status, processed_count, started_at)
     VALUES (?, 'running', 0, NOW())`,
    [jobName]
  );
  const jobId = ins.insertId;

  try {
    const result = (await fn()) || {};
    const processedCount = Number(result.processedCount || 0);
    await query(
      `UPDATE background_jobs
       SET status = 'success', processed_count = ?, details = ?, finished_at = NOW()
       WHERE id = ?`,
      [processedCount, JSON.stringify(result), jobId]
    );
    return { jobId, jobName, status: 'success', processedCount, ...result };
  } catch (err) {
    await query(
      `UPDATE background_jobs
       SET status = 'failed', error_message = ?, finished_at = NOW()
       WHERE id = ?`,
      [err?.stack || err?.message || String(err), jobId]
    );
    throw err;
  }
}

export async function listJobRuns({ status, jobName, page = 1, limit = 30 } = {}) {
  const offset = (page - 1) * limit;
  let where = '1=1';
  const params = [];

  if (status) {
    where += ' AND status = ?';
    params.push(status);
  }
  if (jobName) {
    where += ' AND job_name = ?';
    params.push(jobName);
  }

  const countRow = await queryOne(`SELECT COUNT(*) AS total FROM background_jobs WHERE ${where}`, params);
  const rows = await query(
    `SELECT * FROM background_jobs
     WHERE ${where}
     ORDER BY started_at DESC, id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return {
    items: rows.map((r) => ({
      id: r.id,
      jobName: r.job_name,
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
