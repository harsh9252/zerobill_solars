// AdminAuthContext: manages admin user, roles, permissions
import React, { createContext, useContext, useState, useEffect } from 'react';
import { isAuthenticated, getAccessToken } from '../api/client.js';

const AdminAuthContext = createContext(null);

export function AdminAuthProvider({ children }) {
  const [adminUser, setAdminUser] = useState(null);
  const [permissions, setPermissions] = useState([]);
  const [roles, setRoles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // On mount: check if admin token exists and decode permissions
  useEffect(() => {
    const decodeAndSetPermissions = () => {
      try {
        const token = getAccessToken();
        
        if (!token) {
          setAdminUser(null);
          setPermissions([]);
          setRoles([]);
          setIsLoading(false);
          return;
        }

        const parts = token.split('.');
        if (parts.length !== 3) {
          setAdminUser(null);
          setPermissions([]);
          setRoles([]);
          setIsLoading(false);
          return;
        }

        const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
        const payload = JSON.parse(atob(base64));
        if (payload?.exp && payload.exp * 1000 <= Date.now()) {
          setAdminUser(null);
          setPermissions([]);
          setRoles([]);
          setIsLoading(false);
          return;
        }

        const isValidAdmin = Boolean(payload?.user?.email && Array.isArray(payload?.permissions));
        if (!isValidAdmin) {
          setAdminUser(null);
          setPermissions([]);
          setRoles([]);
          setIsLoading(false);
          return;
        }

        setAdminUser(payload.user);
        setPermissions(payload.permissions);
        setRoles(payload.roles || (payload.role ? [payload.role] : []));
        setIsLoading(false);
      } catch (err) {
        console.error('[AdminAuthContext] Failed to decode admin token:', err);
        setAdminUser(null);
        setPermissions([]);
        setRoles([]);
        setIsLoading(false);
      }
    };

    decodeAndSetPermissions();

    // Listen for storage changes (from other tabs/windows)
    const handleStorageChange = (e) => {
      if (e.key === 'zbe_access' || e.key === null) {
        decodeAndSetPermissions();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const hasPermission = (permissionCode) => {
    return permissions.includes(permissionCode);
  };

  const hasAnyPermission = (permissionCodes) => {
    return permissionCodes.some(code => permissions.includes(code));
  };

  const hasAllPermissions = (permissionCodes) => {
    return permissionCodes.every(code => permissions.includes(code));
  };

  const value = {
    adminUser,
    permissions,
    roles,
    isLoading,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
  };

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const context = useContext(AdminAuthContext);
  if (!context) {
    throw new Error('useAdminAuth must be used within AdminAuthProvider');
  }
  return context;
}
