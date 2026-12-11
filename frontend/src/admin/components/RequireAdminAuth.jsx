import React from 'react';
import { Navigate } from 'react-router-dom';
import { isAuthenticated } from '../../api/client.js';
import { useAdminAuth } from '../../contexts/AdminAuthContext.jsx';

export default function RequireAdminAuth({ children, permission }) {
  const { adminUser, hasPermission, isLoading } = useAdminAuth();

  if (!isAuthenticated()) {
    return <Navigate to="/admin/login" replace />;
  }

  if (isLoading) {
    return <div className="admin-loading">Checking access…</div>;
  }

  if (!adminUser) {
    return <Navigate to="/admin/unauthorized" replace />;
  }

  if (permission && !hasPermission(permission)) {
    return <Navigate to="/admin/unauthorized" replace />;
  }

  return children;
}
