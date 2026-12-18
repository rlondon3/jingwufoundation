import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

interface ProtectedRouteProps {
  requireAdmin?: boolean;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ requireAdmin = false }) => {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  // Show loading state while checking authentication
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-secondary-500"></div>
      </div>
    );
  }

  // If not authenticated, redirect to login, and back here after signing in
  if (!isAuthenticated) {
    return <Navigate to="/app/login" replace state={{ from: location.pathname + location.search }} />;
  }

  // If admin access is required but user is not an admin
  if (requireAdmin && user && !user.isAdmin) {
    return <Navigate to="/app" replace />;
  }

  // If authenticated and passes admin check, render the children
  return <Outlet />;
};

export default ProtectedRoute;