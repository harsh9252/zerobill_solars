// Project Code generator. Call INSIDE the finalize transaction (Phase 8) so the counter row is locked.
// NOTE: the frontend mock uses codes like "ZBE-98201"; the proposal format is ZBE-YYYY-NNNNNN.
// Decide with the client, then change `format()` - nothing else depends on it.
const format = (year, seq) => `ZBE-${year}-${String(seq).padStart(6, '0')}`;

export async function nextProjectCode(conn) {
  const year = new Date().getFullYear();
  await conn.query(
    `INSERT INTO project_code_counters (year, last_seq) VALUES (?, 1)
     ON DUPLICATE KEY UPDATE last_seq = last_seq + 1`,
    [year]
  );
  const [[row]] = await conn.query('SELECT last_seq AS seq FROM project_code_counters WHERE year = ? FOR UPDATE', [year]);
  return format(year, row.seq);
}
