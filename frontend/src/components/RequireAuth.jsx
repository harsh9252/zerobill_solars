// RequireAuth: protects routes by role
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';
import Spinner from './Spinner.jsx';

/**
 * Protect route by required role(s)
 * @param {React.ReactNode} children - component to render
 * @param {string|string[]} role - required role(s) ('customer', 'vendor', etc)
 */
export function RequireAuth({ children, role }) {
  const { user, activeRole, isLoading } = useAuth();

  if (isLoading) {
    return <Spinner fullScreen label="Loading..." />;
  }

  if (!user || !activeRole) {
    return <Navigate to="/" replace />;
  }

  // Check if user has required role
  const requiredRoles = Array.isArray(role) ? role : [role];
  if (!requiredRoles.includes(activeRole)) {
    if (activeRole === 'customer') return <Navigate to="/customer-dashboard" replace />;
    if (activeRole === 'vendor') return <Navigate to="/vendor-dashboard" replace />;
    if (activeRole && activeRole.includes('admin')) return <Navigate to="/admin/dashboard" replace />;
    return <Navigate to="/" replace />;
  }

  return children;
}
