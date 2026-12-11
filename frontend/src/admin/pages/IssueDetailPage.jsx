import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Toast from '../components/Toast.jsx';
import {
  getAdminIssueById,
  getAdminIssueAssignees,
  assignAdminIssue,
  updateAdminIssueStatus,
  resolveAdminIssue,
  mediateAdminIssue,
  addAdminIssueComment,
  getAdminFileUrl,
} from '../../api/admin.js';
import { fetchAuthorizedFileUrl } from '../../api/client.js';
import '../styles/AdminPage.css';

export default function IssueDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [issue, setIssue] = useState(null);
  const [assignees, setAssignees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);

  const [selectedAdminId, setSelectedAdminId] = useState('');
  const [nextStatus, setNextStatus] = useState('under_review');
  const [expectedDate, setExpectedDate] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [mediationText, setMediationText] = useState('');
  const [commentText, setCommentText] = useState('');
  const [resolutionNote, setResolutionNote] = useState('');
  const [resolveTargetStatus, setResolveTargetStatus] = useState('resolved');
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [detail, admins] = await Promise.all([
        getAdminIssueById(id),
        getAdminIssueAssignees().catch(() => []),
      ]);
      setIssue(detail);
      setAssignees(Array.isArray(admins) ? admins : admins?.items || []);
      setSelectedAdminId(detail?.assignedTo?.id ? String(detail.assignedTo.id) : '');
      setNextStatus(detail?.status || 'under_review');
      setExpectedDate(detail?.expectedResolutionOn ? String(detail.expectedResolutionOn).slice(0, 10) : '');
    } catch (err) {
      setError(err.message || 'Failed to load issue detail');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAssign = async () => {
    if (!selectedAdminId || busy) return;
    try {
      setBusy(true);
      await assignAdminIssue(id, Number(selectedAdminId));
      setToast({ type: 'success', message: 'Issue assigned successfully.' });
      await loadData();
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to assign issue' });
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    if (busy) return;
    try {
      setBusy(true);
      await updateAdminIssueStatus(id, {
        status: nextStatus,
        ...(expectedDate ? { expectedResolutionOn: expectedDate } : {}),
        ...(statusNote.trim() ? { note: statusNote.trim() } : {}),
      });
      setStatusNote('');
      setToast({ type: 'success', message: 'Issue status updated.' });
      await loadData();
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to update status' });
    } finally {
      setBusy(false);
    }
  };

  const handleMediate = async (e) => {
    e.preventDefault();
    if (!mediationText.trim() || busy) return;
    try {
      setBusy(true);
      await mediateAdminIssue(id, {
        body: mediationText.trim(),
        ...(expectedDate ? { expectedResolutionOn: expectedDate } : {}),
      });
      setMediationText('');
      setToast({ type: 'success', message: 'Mediation comment posted to both customer and vendor.' });
      await loadData();
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to post mediation comment' });
    } finally {
      setBusy(false);
    }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim() || busy) return;
    try {
      setBusy(true);
      await addAdminIssueComment(id, commentText.trim());
      setCommentText('');
      setToast({ type: 'success', message: 'Comment added.' });
      await loadData();
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to add comment' });
    } finally {
      setBusy(false);
    }
  };

  const handleResolve = async (e) => {
    e.preventDefault();
    if (busy) return;
    try {
      setBusy(true);
      await resolveAdminIssue(id, {
        status: resolveTargetStatus,
        ...(resolutionNote.trim() ? { resolutionNote: resolutionNote.trim() } : {}),
      });
      setResolutionNote('');
      setToast({ type: 'success', message: `Issue marked as ${resolveTargetStatus}.` });
      await loadData();
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to resolve issue' });
    } finally {
      setBusy(false);
    }
  };

  const openFile = async (file) => {
    if (!file?.filePath) return;
    try {
      const url = await fetchAuthorizedFileUrl(getAdminFileUrl(file.filePath));
      window.open(url, '_blank', 'noopener');
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to open attachment' });
    }
  };

  return (
    <AdminLayout title={issue ? `Issue ${issue.issueCode}` : 'Issue Detail'}>
      <div className="admin-page">
        {toast && <Toast {...toast} onClose={() => setToast(null)} />}

        <div className="admin-detail-back">
          <button type="button" className="admin-btn-outline" onClick={() => navigate('/admin/issues')}>
            ← Back to Issues
          </button>
          {issue?.projectCode && (
            <button
              type="button"
              className="admin-btn-outline"
              onClick={() => navigate(`/admin/projects/${encodeURIComponent(issue.projectCode)}`)}
            >
              View Project ({issue.projectCode})
            </button>
          )}
        </div>

        {loading && <div className="admin-callout">Loading issue details...</div>}
        {error && <div className="admin-error">{error}</div>}

        {!loading && issue && (
          <div className="admin-detail">
            <div className="admin-section">
              <div className="admin-section-header">
                <div>
                  <h3>{issue.issueCode} · {issue.category}</h3>
                  <div className="admin-cell-sub">
                    Filed {issue.createdAt ? new Date(issue.createdAt).toLocaleString() : '—'}
                    {issue.projectCode ? ` · Project ${issue.projectCode}` : ''}
                  </div>
                </div>
                <StatusBadge status={issue.status} />
              </div>

              <div className="admin-facts" style={{ marginTop: '12px' }}>
                <div className="admin-dl">
                  <div>
                    <dt>Customer</dt>
                    <dd>{issue.raisedBy?.name || 'Customer'} ({issue.raisedBy?.phone || '—'})</dd>
                  </div>
                  <div>
                    <dt>Vendor</dt>
                    <dd>{issue.vendorName || '—'}</dd>
                  </div>
                  <div>
                    <dt>Assigned Support Admin</dt>
                    <dd>{issue.assignedTo?.name || 'Unassigned'}</dd>
                  </div>
                  <div>
                    <dt>Expected Resolution</dt>
                    <dd>{issue.expectedResolutionOn ? String(issue.expectedResolutionOn).slice(0, 10) : 'Not set'}</dd>
                  </div>
                </div>
              </div>

              <div className="admin-callout" style={{ marginTop: '12px' }}>
                <strong>Issue Description</strong>
                <div style={{ marginTop: '4px' }}>{issue.description}</div>
              </div>

              {issue.resolutionNote && (
                <div className="admin-callout" style={{ marginTop: '10px', borderColor: '#86efac', background: '#f0fdf4' }}>
                  <strong>Resolution Note</strong>
                  <div style={{ marginTop: '4px' }}>{issue.resolutionNote}</div>
                </div>
              )}

              {(issue.attachments || []).length > 0 && (
                <div style={{ marginTop: '14px' }}>
                  <h4 style={{ margin: '0 0 8px' }}>Attachments</h4>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {issue.attachments.map((f) => (
                      <button key={f.id} type="button" className="admin-btn-outline" onClick={() => openFile(f)}>
                        {f.name} ({f.size}) ↗
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Admin Actions Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
              {/* Assign */}
              <div className="admin-section">
                <h3>Assign to Support Admin</h3>
                <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                  <select
                    className="admin-input admin-input--grow"
                    value={selectedAdminId}
                    onChange={(e) => setSelectedAdminId(e.target.value)}
                  >
                    <option value="">Select Admin...</option>
                    {assignees.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.fullName || a.email} ({a.email})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="admin-btn-primary"
                    disabled={!selectedAdminId || busy}
                    onClick={handleAssign}
                  >
                    Assign
                  </button>
                </div>
              </div>

              {/* Status Update */}
              <form className="admin-section" onSubmit={handleUpdateStatus}>
                <h3>Update Status</h3>
                <div style={{ display: 'grid', gap: '8px', marginTop: '10px' }}>
                  <select className="admin-input" value={nextStatus} onChange={(e) => setNextStatus(e.target.value)}>
                    <option value="open">Open</option>
                    <option value="under_review">Under Review</option>
                    <option value="reopened">Reopened</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                  <input
                    type="date"
                    className="admin-input"
                    value={expectedDate}
                    onChange={(e) => setExpectedDate(e.target.value)}
                    title="Expected resolution date"
                  />
                  <input
                    type="text"
                    className="admin-input"
                    placeholder="Optional status note..."
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                  />
                  <button type="submit" className="admin-btn-secondary" disabled={busy}>
                    Save Status
                  </button>
                </div>
              </form>

              {/* Mediate (visible to both sides) */}
              <form className="admin-section" onSubmit={handleMediate}>
                <h3>Mediate (Visible to Customer &amp; Vendor)</h3>
                <div style={{ display: 'grid', gap: '8px', marginTop: '10px' }}>
                  <textarea
                    className="admin-input"
                    rows={3}
                    placeholder="Official ZBE mediation decision or instruction visible to both sides..."
                    value={mediationText}
                    onChange={(e) => setMediationText(e.target.value)}
                  />
                  <button type="submit" className="admin-btn-primary" disabled={!mediationText.trim() || busy}>
                    Post Mediation Comment
                  </button>
                </div>
              </form>

              {/* Resolve / Close */}
              <form className="admin-section" onSubmit={handleResolve}>
                <h3>Resolve / Close Issue</h3>
                <div style={{ display: 'grid', gap: '8px', marginTop: '10px' }}>
                  <select
                    className="admin-input"
                    value={resolveTargetStatus}
                    onChange={(e) => setResolveTargetStatus(e.target.value)}
                  >
                    <option value="resolved">Mark Resolved</option>
                    <option value="closed">Close Permanently</option>
                  </select>
                  <textarea
                    className="admin-input"
                    rows={2}
                    placeholder="Resolution summary..."
                    value={resolutionNote}
                    onChange={(e) => setResolutionNote(e.target.value)}
                  />
                  <button type="submit" className="admin-btn-primary" disabled={busy}>
                    {resolveTargetStatus === 'closed' ? 'Close Issue' : 'Resolve Issue'}
                  </button>
                </div>
              </form>
            </div>

            {/* Thread & Comments */}
            <div className="admin-section">
              <h3>Comments &amp; Mediation History</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', margin: '12px 0' }}>
                {(issue.comments || []).length === 0 ? (
                  <p className="admin-cell-sub">No comments recorded yet.</p>
                ) : (
                  issue.comments.map((c) => (
                    <div
                      key={c.id}
                      className="admin-callout"
                      style={c.isMediation ? { borderColor: '#16a34a', background: '#f0fdf4' } : undefined}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#475569' }}>
                        <strong>
                          {c.authorName || 'User'}
                          {c.isMediation ? ' · ZBE MEDIATION' : c.authorRole ? ` (${c.authorRole})` : ''}
                        </strong>
                        <span>{c.createdAt ? new Date(c.createdAt).toLocaleString() : ''}</span>
                      </div>
                      <div style={{ marginTop: '4px' }}>{c.body}</div>
                    </div>
                  ))
                )}
              </div>
              <form onSubmit={handleComment} style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  className="admin-input admin-input--grow"
                  placeholder="Add a comment to this thread..."
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                />
                <button type="submit" className="admin-btn-secondary" disabled={!commentText.trim() || busy}>
                  Post Comment
                </button>
              </form>
            </div>

            {/* Audit Trail */}
            <div className="admin-section">
              <h3>Admin Audit Trail</h3>
              {(issue.auditTrail || []).length === 0 ? (
                <p className="admin-cell-sub">No admin actions audited yet.</p>
              ) : (
                <table className="admin-table" style={{ marginTop: '10px' }}>
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Actor</th>
                      <th>Action</th>
                      <th>Changes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {issue.auditTrail.map((log) => (
                      <tr key={log.id}>
                        <td>{log.createdAt ? new Date(log.createdAt).toLocaleString() : '—'}</td>
                        <td>{log.actorName}</td>
                        <td><code>{log.action}</code></td>
                        <td style={{ fontSize: '12px' }}>
                          {log.oldValue ? <div><strong>Before:</strong> {typeof log.oldValue === 'string' ? log.oldValue : JSON.stringify(log.oldValue)}</div> : null}
                          {log.newValue ? <div><strong>After:</strong> {typeof log.newValue === 'string' ? log.newValue : JSON.stringify(log.newValue)}</div> : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
