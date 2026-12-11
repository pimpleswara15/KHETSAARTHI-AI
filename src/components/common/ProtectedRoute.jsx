import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from '../../hooks/useTranslation';
import LoadingState from './LoadingState';

export default function ProtectedRoute({ allowedRoles = [], children }) {
  const { authLoading, isAuthenticated, isDemoMode, activeRole } = useAuth();
  const { t } = useTranslation();
  const location = useLocation();

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f6f8f5] p-6">
        <div className="w-full max-w-sm">
          <LoadingState message={t('common.verifyingSession')} />
        </div>
      </div>
    );
  }

  if (!isAuthenticated && !isDemoMode) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(activeRole)) {
    if (activeRole === 'buyer') return <Navigate to="/buyer/dashboard" replace />;
    if (activeRole === 'admin') return <Navigate to="/admin/dashboard" replace />;
    return <Navigate to="/farmer/dashboard" replace />;
  }

  return children;
}
