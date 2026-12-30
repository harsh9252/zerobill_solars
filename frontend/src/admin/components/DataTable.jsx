import React, { useState, useMemo } from 'react';
import Spinner from '../../components/Spinner.jsx';
import '../styles/DataTable.css';

const svgProps = {
  width: 15,
  height: 15,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};

export default function DataTable({
  columns = [],
  data = [],
  loading = false,
  error = null,
  onEdit = null,
  onDelete = null,
  pagination = null,
  onPageChange = null,
  search = true,
  searchPlaceholder = 'Search...',
  emptyMessage = 'No data found',
}) {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredData = useMemo(() => {
    if (!searchTerm || !search) return data;

    const q = searchTerm.toLowerCase();
    return data.filter((row) =>
      columns.some((col) => String(row[col.key] || '').toLowerCase().includes(q))
    );
  }, [data, searchTerm, columns, search]);

  const renderCell = (row, column) => {
    const value = row[column.key];
    if (column.render) {
      return column.render(value, row);
    }
    return value !== null && value !== undefined ? String(value) : '—';
  };

  if (error) {
    return (
      <div className="data-table-error" role="alert">
        <p>{error}</p>
      </div>
    );
  }

  const totalPages = pagination
    ? Math.max(1, Math.ceil((pagination.total || 0) / (pagination.limit || 10)))
    : 1;

  return (
    <div className="data-table-wrapper">
      {search && (
        <div className="data-table-search">
          <input
            type="search"
            placeholder={searchPlaceholder}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="data-table-search-input"
            aria-label={searchPlaceholder}
          />
        </div>
      )}

      <div className="data-table-container">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key} className={`col-${col.key}`}>
                  {col.label}
                </th>
              ))}
              {(onEdit || onDelete) && <th className="col-actions">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td
                  colSpan={columns.length + (onEdit || onDelete ? 1 : 0)}
                  className="data-table-loading"
                >
                  <Spinner size="sm" inline label="Loading records…" />
                </td>
              </tr>
            ) : filteredData.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length + (onEdit || onDelete ? 1 : 0)}
                  className="data-table-empty"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              filteredData.map((row, idx) => (
                <tr key={row.id || idx}>
                  {columns.map((col) => (
                    <td key={col.key} className={`col-${col.key}`}>
                      {renderCell(row, col)}
                    </td>
                  ))}
                  {(onEdit || onDelete) && (
                    <td className="col-actions">
                      <div className="action-buttons">
                        {onEdit && (
                          <button
                            type="button"
                            className="action-btn edit-btn"
                            onClick={() => onEdit(row)}
                            title="Edit"
                            aria-label="Edit"
                          >
                            <svg {...svgProps}>
                              <path d="M12 20h9" />
                              <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                            </svg>
                          </button>
                        )}
                        {onDelete && (
                          <button
                            type="button"
                            className="action-btn delete-btn"
                            onClick={() => onDelete(row)}
                            title="Delete"
                            aria-label="Delete"
                          >
                            <svg {...svgProps}>
                              <path d="M3 6h18" />
                              <path d="M8 6V4h8v2" />
                              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                            </svg>
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pagination && onPageChange && pagination.total > 0 && (
        <div className="data-table-pagination">
          <span className="pagination-info">
            Page <strong>{pagination.page}</strong> of <strong>{totalPages}</strong> ·{' '}
            {pagination.total} total
          </span>

          <div className="pagination-controls">
            <button
              type="button"
              onClick={() => onPageChange(pagination.page - 1)}
              disabled={pagination.page <= 1}
              className="pagination-btn"
            >
              ← Previous
            </button>

            <button
              type="button"
              onClick={() => onPageChange(pagination.page + 1)}
              disabled={pagination.page >= totalPages}
              className="pagination-btn"
            >
              Next →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
