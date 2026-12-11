/**
 * Hand-built RFC-4180 CSV serializer + streaming response helper (zero external dependencies).
 * Includes UTF-8 BOM (\uFEFF) so Microsoft Excel opens Unicode / INR (₹) cleanly.
 */

const FORMULA_PREFIX_RE = /^(?:[=+@]|\-(?![0-9.]))/;

export function escapeCsvCell(value) {
  if (value === null || value === undefined) return '';
  let str = value instanceof Date ? value.toISOString() : String(value);
  if (FORMULA_PREFIX_RE.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvRow(cells) {
  return `${cells.map(escapeCsvCell).join(',')}\r\n`;
}

/**
 * Stream CSV response from an array of rows or an async row-batch fetcher.
 * @param {import('express').Response} res
 * @param {object} options
 *   - filename: download filename (e.g. 'payments-report.csv')
 *   - columns: [{ key, label, format? }]
 *   - rows: array of objects (if not using fetchBatch)
 *   - fetchBatch: async (offset, batchSize) => rows[]
 */
export async function streamCsvResponse(res, { filename, columns, rows = null, fetchBatch = null, batchSize = 500 }) {
  const safeName = String(filename || 'report.csv').replace(/[^a-zA-Z0-9._-]/g, '_');

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
  res.setHeader('Cache-Control', 'no-store');

  // UTF-8 BOM for Excel
  res.write('\uFEFF');
  res.write(buildCsvRow(columns.map((c) => c.label)));

  const writeRows = (list) => {
    for (const row of list) {
      const cells = columns.map((col) => {
        const raw = row[col.key];
        return col.format ? col.format(raw, row) : raw;
      });
      res.write(buildCsvRow(cells));
    }
  };

  if (typeof fetchBatch === 'function') {
    let offset = 0;
    while (true) {
      const chunk = await fetchBatch(offset, batchSize);
      if (!chunk || chunk.length === 0) break;
      writeRows(chunk);
      if (chunk.length < batchSize) break;
      offset += batchSize;
    }
  } else if (Array.isArray(rows)) {
    writeRows(rows);
  }

  res.end();
}
