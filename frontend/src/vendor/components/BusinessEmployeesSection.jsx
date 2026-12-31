import React, { useState, useEffect, useCallback } from 'react';
import CustomDropdown from '../../components/CustomDropdown.jsx';
import { getEmployees, addEmployee, updateEmployee, removeEmployee } from '../../api/vendor.js';

export default function BusinessEmployeesSection() {
  const [employees, setEmployees] = useState([]);
  const [canManage, setCanManage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');
  const [submitting, setSubmitting] = useState(false);

  const loadEmployees = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getEmployees();
      const data = res?.data || res;
      setEmployees(data?.employees || []);
      setCanManage(Boolean(data?.isBusinessOwner || data?.employeeRole === 'admin'));
    } catch (err) {
      setError(err?.message || 'Failed to load internal employees');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEmployees();
  }, [loadEmployees]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!phone.trim() && !email.trim()) {
      setError('Please enter a phone number or email');
      return;
    }
    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      await addEmployee({
        name: name.trim(),
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        role,
      });
      setName('');
      setPhone('');
      setEmail('');
      setRole('member');
      setSuccess('Employee added successfully. They can now log in using OTP.');
      await loadEmployees();
    } catch (err) {
      setError(err?.message || 'Failed to add employee');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleRole = async (emp) => {
    const nextRole = emp.role === 'admin' ? 'member' : 'admin';
    try {
      await updateEmployee(emp.id, { role: nextRole });
      await loadEmployees();
    } catch (err) {
      setError(err?.message || 'Failed to update role');
    }
  };

  const handleToggleActive = async (emp) => {
    try {
      await updateEmployee(emp.id, { isActive: !emp.is_active });
      await loadEmployees();
    } catch (err) {
      setError(err?.message || 'Failed to update status');
    }
  };

  const handleRemove = async (emp) => {
    try {
      await removeEmployee(emp.id);
      await loadEmployees();
    } catch (err) {
      setError(err?.message || 'Failed to remove employee');
    }
  };

  return (
    <div style={{ padding: '20px', background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', marginTop: '16px' }}>
      <h3 style={{ margin: '0 0 6px', fontSize: '18px', fontWeight: 700, color: '#0f172a' }}>
        Internal Employees
      </h3>
      <p style={{ margin: '0 0 16px', fontSize: '13px', color: '#64748b' }}>
        Add team members under your verified business account. They can sign in with their own phone or email OTP.
      </p>

      {error && (
        <div style={{ padding: '10px 12px', marginBottom: '12px', borderRadius: '8px', background: '#fef2f2', color: '#b91c1c', fontSize: '13px' }}>
          {error}
        </div>
      )}
      {success && (
        <div style={{ padding: '10px 12px', marginBottom: '12px', borderRadius: '8px', background: '#f0fdf4', color: '#15803d', fontSize: '13px' }}>
          {success}
        </div>
      )}

      {canManage && (
        <form onSubmit={handleAdd} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '10px', marginBottom: '20px' }}>
          <input
            type="text"
            placeholder="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
          />
          <input
            type="text"
            placeholder="Phone (e.g. +91...)"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
          />
          <input
            type="email"
            placeholder="Email (optional)"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
          />
          <CustomDropdown
            options={[
              { value: 'member', label: 'Member' },
              { value: 'admin', label: 'Admin' },
            ]}
            value={role}
            onChange={(val) => setRole(val)}
            placeholder="Select Role"
          />
          <button
            type="submit"
            disabled={submitting}
            style={{ padding: '8px 14px', borderRadius: '8px', border: 'none', background: '#007E3E', color: '#fff', fontWeight: 600, fontSize: '13px', cursor: 'pointer' }}
          >
            {submitting ? 'Adding...' : 'Add Employee'}
          </button>
        </form>
      )}

      {loading ? (
        <div style={{ fontSize: '13px', color: '#64748b' }}>Loading employees...</div>
      ) : employees.length === 0 ? (
        <div style={{ fontSize: '13px', color: '#64748b' }}>No internal employees added yet.</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {employees.map((emp) => (
            <div
              key={emp.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '10px',
                padding: '12px',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                background: emp.is_active ? '#f8fafc' : '#f1f5f9',
                opacity: emp.is_active ? 1 : 0.7,
              }}
            >
              <div>
                <div style={{ fontWeight: 600, fontSize: '14px', color: '#0f172a' }}>
                  {emp.name || 'Team Member'}{' '}
                  <span style={{ fontSize: '11px', padding: '2px 8px', borderRadius: '999px', background: emp.role === 'admin' ? '#dbeafe' : '#e2e8f0', color: emp.role === 'admin' ? '#1d4ed8' : '#334155', marginLeft: '6px' }}>
                    {emp.role}
                  </span>
                  {!emp.is_active && (
                    <span style={{ fontSize: '11px', padding: '2px 8px', borderRadius: '999px', background: '#fee2e2', color: '#b91c1c', marginLeft: '6px' }}>
                      inactive
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                  {[emp.phone, emp.email].filter(Boolean).join(' • ')}
                </div>
              </div>
              {canManage && (
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => handleToggleRole(emp)}
                    style={{ padding: '5px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff', fontSize: '12px', cursor: 'pointer' }}
                  >
                    Make {emp.role === 'admin' ? 'Member' : 'Admin'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleActive(emp)}
                    style={{ padding: '5px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff', fontSize: '12px', cursor: 'pointer' }}
                  >
                    {emp.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(emp)}
                    style={{ padding: '5px 10px', borderRadius: '6px', border: '1px solid #fecaca', background: '#fef2f2', color: '#b91c1c', fontSize: '12px', cursor: 'pointer' }}
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
