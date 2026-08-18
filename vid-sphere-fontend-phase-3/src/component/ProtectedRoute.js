// src/components/ProtectedRoute.jsx
import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import Cookies from 'js-cookie';

const ProtectedRoute = () => {
  // The real accessToken lives in an httpOnly cookie set by the backend,
  // which is deliberately unreadable by client JS - so we can't check it
  // here. userId is the plain, non-sensitive cookie LoginPage sets after a
  // successful login and is what we use as the "logged in" signal for
  // routing; actual API auth is still enforced server-side via the httpOnly
  // cookie on every request regardless of what this check decides.
  const userId = Cookies.get('userId');

  const isAuthenticated = !!userId;

  // If not authenticated → redirect to login
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // If authenticated → render child routes (via <Outlet />)
  return <Outlet />;
};

export default ProtectedRoute;