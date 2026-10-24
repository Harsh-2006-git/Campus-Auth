import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';

const ProtectedRoute = ({ children, requireOnboarding = false, requiredRole = null }) => {
  const user = JSON.parse(localStorage.getItem('user') || localStorage.getItem('temp_user'));
  const token = localStorage.getItem('token') || localStorage.getItem('temp_token');
  const location = useLocation();

  if (!token || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Check for required role
  if (requiredRole && user.role !== requiredRole) {
    return <Navigate to="/" replace />;
  }

  // If the user is a student and hasn't completed onboarding, and they are NOT on the onboarding page
  if (user.role === 'student' && !user.isProfileComplete && !requireOnboarding) {
    return <Navigate to="/onboarding" replace />;
  }

  // If the user HAS completed onboarding and is trying to access it again
  if (user.role === 'student' && user.isProfileComplete && requireOnboarding) {
    return <Navigate to="/" replace />;
  }

  return children;
};

export default ProtectedRoute;
