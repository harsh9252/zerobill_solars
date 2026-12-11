# Admin Area - Quick Start Guide

## Overview
Complete admin dashboard shell with authentication, permission-based routing, and reusable components.

## Get Started

### 1. Update App.jsx Routes
Add new page routes to `src/App.jsx` following the AdminDashboard pattern:

```jsx
<Route path="/admin/admin-users" element={
  <AdminAuthProvider>
    <RequireAdminAuth>
      <AdminUsersPage />
    </RequireAdminAuth>
  </AdminAuthProvider>
} />
```

### 2. Create New Page (Template)
See `AdminUsersPage.jsx` as reference:

```jsx
import { useState, useEffect } from 'react';
import { useAdminAuth } from '../../contexts/AdminAuthContext.jsx';
import AdminLayout from '../components/AdminLayout.jsx';
import DataTable from '../components/DataTable.jsx';
import { getYourData } from '../../api/admin.js';

export default function YourPage() {
  const { hasPermission } = useAdminAuth();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState('');

  // 1. Permission check
  if (!hasPermission('your_permission')) {
    return <AdminLayout title="Unauthorized"><p>Access denied</p></AdminLayout>;
  }

  // 2. Fetch data
  useEffect(() => {
    const fetch = async () => {
      try {
        const result = await getYourData();
        setData(result);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  // 3. Render
  return (
    <AdminLayout title="Your Page">
      <DataTable
        columns={[{ key: 'id', label: 'ID' }]}
        data={data}
        loading={loading}
        error={error}
      />
      <Toast message={toast} onClose={() => setToast('')} />
    </AdminLayout>
  );
}
```

## Reusable Components

### DataTable
```jsx
<DataTable
  columns={[
    { key: 'id', label: 'ID' },
    { 
      key: 'status', 
      label: 'Status',
      render: (val) => <StatusBadge status={val} />
    },
  ]}
  data={items}
  loading={loading}
  error={error}
  onEdit={handleEdit}
  onDelete={handleDelete}
  pagination={{ page, limit: 20, total }}
  onPageChange={setPage}
  search={true}
  searchPlaceholder="Search by name..."
  emptyMessage="No items found"
/>
```

### ConfirmModal
```jsx
<ConfirmModal
  isOpen={showDelete}
  title="Delete Item?"
  message="This action cannot be undone."
  confirmText="Delete"
  variant="danger"
  onConfirm={handleDelete}
  onCancel={() => setShowDelete(false)}
  loading={deleting}
/>
```

### Toast
```jsx
<Toast
  message={successMsg}
  type="success"  // success | error | warning | info
  duration={3000}
  onClose={() => setSuccessMsg('')}
/>
```

### StatusBadge
```jsx
<StatusBadge status="active" />        {/* Success badge */}
<StatusBadge status="suspended" />     {/* Warning badge */}
<StatusBadge status="deactivated" />   {/* Danger badge */}
```

### EmptyState
```jsx
<EmptyState
  icon="📭"
  title="No items"
  message="Try creating one to get started"
  action={() => setShowForm(true)}
  actionText="Create New"
/>
```

## Form Patterns

### Simple Form
```jsx
const [formData, setFormData] = useState({ name: '', email: '' });
const [submitting, setSubmitting] = useState(false);

const handleSubmit = async () => {
  setSubmitting(true);
  try {
    await createItem(formData);
    setToast('Item created');
    setFormData({ name: '', email: '' });
  } catch (err) {
    setError(err.message);
  } finally {
    setSubmitting(false);
  }
};

return (
  <div className="admin-form-box">
    <input
      value={formData.name}
      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
      placeholder="Name"
    />
    <input
      type="email"
      value={formData.email}
      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
      placeholder="Email"
    />
    <button onClick={handleSubmit} disabled={submitting}>
      {submitting ? 'Saving...' : 'Save'}
    </button>
  </div>
);
```

### Form with Validation
```jsx
const [errors, setErrors] = useState({});

const validate = () => {
  const newErrors = {};
  if (!formData.email) newErrors.email = 'Email required';
  if (formData.email && !formData.email.includes('@')) newErrors.email = 'Invalid email';
  setErrors(newErrors);
  return Object.keys(newErrors).length === 0;
};

const handleSubmit = async () => {
  if (!validate()) return;
  // Submit form
};
```

## Styling Patterns

### Page Layout
```jsx
<AdminLayout title="Your Page">
  <div className="admin-page">
    <div className="admin-page-header">
      <h2>Items</h2>
      <button className="admin-btn-primary">+ New</button>
    </div>
    
    <div className="admin-section">
      <h3 className="admin-section-title">Section Title</h3>
      {/* Content */}
    </div>
  </div>
</AdminLayout>
```

### Form Group
```jsx
<div className="admin-form-group">
  <label>Label</label>
  <input type="text" placeholder="..." />
</div>
```

### Buttons
```jsx
<button className="admin-btn-primary">Primary Action</button>
<button className="admin-btn-secondary">Secondary Action</button>
```

### Badge Placeholder (for unfinished features)
```jsx
<span>Platform Config</span>
<span className="admin-badge-placeholder">Needs Confirmation</span>
```

## API Usage

All endpoints use `src/api/admin.js`. Available functions:

```javascript
// Dashboard
getDashboard()

// Roles & Permissions
getRoles()
getRoleById(id)
createRole(data)
updateRole(id, data)
assignPermissions(roleId, [1,2,3])
getPermissions()

// Admin Users
getAdminUsers(filters)
getAdminUserById(id)
createAdminUser(data)
updateAdminUserStatus(id, 'active')

// Audit Logs
getAuditLogs(filters)

// Config (Settings, Banners, etc.)
getSettings()
updateSetting(key, value)
getMilestoneTemplates()
updateMilestoneTemplate(id, data)
getBanners()
createBanner(data)
updateBanner(id, data)
deleteBanner(id)
getLearnMoreContent()
updateLearnMoreContent(type, data)
getCmsPages()
getCmsPageBySlug(slug)
updateCmsPage(slug, data)
getNotificationTemplates()
updateNotificationTemplate(id, data)
```

## Permission Checks

Required permissions for each page:

- Dashboard: `dashboard.view`
- Admin Users: `roles.manage`
- Roles & Permissions: `roles.manage`
- Platform Config: `config.manage`
- Banners: `config.manage`
- Milestones: `config.manage`
- Learn More: `config.manage`
- CMS Pages: `config.manage`
- Notifications: `config.manage`
- Audit Logs: `audit.view`

Always check at component start:
```jsx
if (!hasPermission('your_permission')) {
  return <Navigate to="/admin/unauthorized" />;
}
```

## Color Reference

Primary: `#007E3E` (green accent for buttons, active states)
Text: `#1a1a1a` (dark text)
Secondary: `#666666` (gray text)
Border: `#e0e0e0`
Success: `#2e7d32` (green badges)
Danger: `#c62828` (red badges)
Warning: `#e65100` (orange badges)

## Common Tasks

### Show Loading State
```jsx
{loading && <p>Loading...</p>}
{error && <p className="admin-error">{error}</p>}
{!loading && !error && <YourContent />}
```

### Pagination
```jsx
const [page, setPage] = useState(1);

useEffect(() => {
  fetchData({ page, limit: 20 });
}, [page]);

<DataTable
  {...props}
  pagination={{ page, limit: 20, total: 100 }}
  onPageChange={setPage}
/>
```

### Filter/Search
```jsx
const [filters, setFilters] = useState({ status: 'active', search: '' });

useEffect(() => {
  fetchData(filters);
}, [filters]);

<input
  placeholder="Search..."
  onChange={(e) => setFilters({ ...filters, search: e.target.value })}
/>
```

### Confirm Before Delete
```jsx
const [toDelete, setToDelete] = useState(null);

const handleDelete = async () => {
  try {
    await deleteItem(toDelete.id);
    setToast('Deleted');
    setToDelete(null);
    fetchData();
  } catch (err) {
    setError(err.message);
  }
};

<ConfirmModal
  isOpen={!!toDelete}
  title="Delete?"
  variant="danger"
  onConfirm={handleDelete}
  onCancel={() => setToDelete(null)}
/>
```

## Debugging

1. **Permission denied**: Check AdminAuthContext, ensure JWT is decoded correctly
2. **Blank page**: Check browser console for errors, verify route is added to App.jsx
3. **API not working**: Check admin.js for correct endpoint paths
4. **Styles not loading**: Verify CSS imports are correct

## Next Steps

1. Create Admin Users page (CRUD)
2. Create Roles & Permissions matrix
3. Create Platform Config editor
4. Create Banners CRUD with preview
5. Create Audit Logs viewer with filters
6. Implement remaining config pages (CMS, Learn More, Notifications)
