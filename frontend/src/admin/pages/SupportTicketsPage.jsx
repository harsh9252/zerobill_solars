import React, { useState, useEffect, useCallback } from 'react';
import AdminLayout from '../components/AdminLayout.jsx';
import DataTable from '../components/DataTable.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Toast from '../components/Toast.jsx';
import CustomDropdown from '../../components/CustomDropdown.jsx';
import {
  getAdminSupportTickets,
  updateAdminSupportTicket,
  getAdminFileUrl,
} from '../../api/admin.js';
import { fetchAuthorizedFileUrl } from '../../api/client.js';
import '../styles/AdminPage.css';

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'closed', label: 'Closed' },
];

const QUICK_STATUS = [
  { value: '', label: 'All' },
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'closed', label: 'Closed' },
];

export default function SupportTicketsPage() {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0 });
  const [status, setStatus] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);

  const [activeTicket, setActiveTicket] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [ticketStatus, setTicketStatus] = useState('in_progress');
  const [saving, setSaving] = useState(false);

  const loadTickets = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getAdminSupportTickets({
        status,
        search,
        page,
        limit: 15,
      });
      setItems(res?.items || []);
      setPagination(res?.pagination || { page: 1, limit: 15, total: 0 });
    } catch (err) {
      setError(err.message || 'Failed to load support tickets');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [status, search, page]);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const handleOpenReply = (ticket) => {
    setActiveTicket(ticket);
    setReplyText(ticket.adminReply || '');
    setTicketStatus(ticket.status === 'open' ? 'in_progress' : ticket.status || 'in_progress');
  };

  const handleSaveTicket = async (e) => {
    e.preventDefault();
    if (!activeTicket || saving) return;
    try {
      setSaving(true);
      await updateAdminSupportTicket(activeTicket.id, {
        status: ticketStatus,
        ...(replyText.trim() ? { adminReply: replyText.trim() } : {}),
      });
      setToast({ type: 'success', message: `Ticket #${activeTicket.id} updated.` });
      setActiveTicket(null);
      await loadTickets();
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to update ticket' });
    } finally {
      setSaving(false);
    }
  };

  const openAttachment = async (path) => {
    if (!path) return;
    try {
      const url = await fetchAuthorizedFileUrl(getAdminFileUrl(path));
      window.open(url, '_blank', 'noopener');
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Unable to open attachment' });
    }
  };

  const columns = [
    {
      key: 'id',
      label: 'Ticket',
      render: (val, row) => (
        <div>
          <div className="admin-cell-title">#{val} · {row.subject}</div>
          <div className="admin-cell-sub">{String(row.message || '').slice(0, 90)}{row.message?.length > 90 ? '…' : ''}</div>
        </div>
      ),
    },
    {
      key: 'userName',
      label: 'User',
      render: (val, row) => (
        <div>
          <div className="admin-cell-title">{val || 'User'}</div>
          <div className="admin-cell-sub">{row.userPhone || row.userEmail || '—'}</div>
        </div>
      ),
    },
    {
      key: 'adminReply',
      label: 'Reply Status',
      render: (val, row) => (
        <div>
          <div className="admin-cell-title">{val ? 'Replied' : 'Awaiting reply'}</div>
          <div className="admin-cell-sub">{row.repliedByName ? `by ${row.repliedByName}` : '—'}</div>
        </div>
      ),
    },
    {
      key: 'createdAt',
      label: 'Created',
      render: (val) => (val ? new Date(val).toLocaleString() : '—'),
    },
    {
      key: 'status',
      label: 'Status',
      render: (val) => <StatusBadge status={val} />,
    },
    {
      key: 'actions',
      label: 'Action',
      render: (_val, row) => (
        <div style={{ display: 'flex', gap: '8px' }}>
          {row.attachmentPath && (
            <button
              type="button"
              className="admin-btn-outline"
              onClick={(e) => {
                e.stopPropagation();
                openAttachment(row.attachmentPath);
              }}
            >
              File ↗
            </button>
          )}
          <button
            type="button"
            className="admin-btn-secondary"
            onClick={(e) => {
              e.stopPropagation();
              handleOpenReply(row);
            }}
          >
            Reply / Update
          </button>
        </div>
      ),
    },
  ];

  return (
    <AdminLayout title="Support Tickets">
      <div className="admin-page">
        {toast && <Toast {...toast} onClose={() => setToast(null)} />}

        <div className="admin-page-header">
          <div>
            <h2>Help &amp; Contact Support Tickets</h2>
            <p className="admin-cell-sub">Customer &amp; vendor queries submitted from Help &amp; Support and Contact Us forms.</p>
          </div>
        </div>

        <div className="admin-chips" role="group" aria-label="Ticket status filter">
          {QUICK_STATUS.map((o) => (
            <button
              key={o.value || 'all'}
              type="button"
              className={`admin-chip${status === o.value ? ' is-active' : ''}`}
              onClick={() => { setStatus(o.value); setPage(1); }}
            >
              {o.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setSearch(searchInput.trim());
          }}
          className="admin-filters"
          role="search"
        >
          <CustomDropdown
            placeholder="All Statuses"
            value={status}
            onChange={(val) => { setStatus(val); setPage(1); }}
            options={STATUS_OPTIONS}
          />
          <input
            type="text"
            className="admin-input admin-input--grow"
            placeholder="Search subject, message, user name or phone..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <button type="submit" className="admin-btn-primary">Search</button>
          {(status || search || searchInput) && (
            <button
              type="button"
              className="admin-btn-secondary"
              onClick={() => { setStatus(''); setSearchInput(''); setSearch(''); setPage(1); }}
            >
              Reset
            </button>
          )}
        </form>

        {error && <div className="admin-error" role="alert">{error}</div>}

        <DataTable
          columns={columns}
          data={items}
          loading={loading}
          emptyMessage="No support tickets found."
          pagination={{
            page: pagination.page,
            limit: pagination.limit,
            total: pagination.total,
            onPageChange: (next) => setPage(next),
          }}
          onRowClick={(row) => handleOpenReply(row)}
        />

        {activeTicket && (
          <div className="admin-modal-overlay" onClick={() => setActiveTicket(null)}>
            <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
              <div className="admin-modal-header">
                <h3>Ticket #{activeTicket.id} · {activeTicket.subject}</h3>
                <button type="button" className="admin-btn-outline" onClick={() => setActiveTicket(null)}>Close</button>
              </div>
              <form onSubmit={handleSaveTicket} className="admin-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div className="admin-callout">
                  <strong>{activeTicket.userName} ({activeTicket.userPhone || activeTicket.userEmail || 'User'}):</strong>
                  <div style={{ marginTop: '4px' }}>{activeTicket.message}</div>
                </div>

                <div>
                  <label className="admin-label">Status</label>
                  <select
                    className="admin-input"
                    value={ticketStatus}
                    onChange={(e) => setTicketStatus(e.target.value)}
                    style={{ width: '100%' }}
                  >
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>

                <div>
                  <label className="admin-label">Admin Reply</label>
                  <textarea
                    className="admin-input"
                    rows={4}
                    style={{ width: '100%', boxSizing: 'border-box' }}
                    placeholder="Write response visible to user in Help & Support..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                  />
                </div>

                <div className="admin-modal-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                  <button type="button" className="admin-btn-secondary" onClick={() => setActiveTicket(null)}>Cancel</button>
                  <button type="submit" className="admin-btn-primary" disabled={saving}>
                    {saving ? 'Saving...' : 'Save Reply & Status'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
