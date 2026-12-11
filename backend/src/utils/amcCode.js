// AMC Contract Code generator. Call INSIDE the finalize/subscribe transaction so the counter row is locked.
const format = (seq) => `AMC-${String(seq).padStart(5, '0')}`;

export async function nextAmcCode(conn) {
  await conn.query(
    `INSERT INTO amc_code_counters (id, last_seq) VALUES (1, 1)
     ON DUPLICATE KEY UPDATE last_seq = last_seq + 1`
  );
  const [[row]] = await conn.query('SELECT last_seq AS seq FROM amc_code_counters WHERE id = 1 FOR UPDATE');
  return format(row.seq);
}
