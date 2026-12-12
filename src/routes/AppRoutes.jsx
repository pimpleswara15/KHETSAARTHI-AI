import { Link, Navigate, Route, Routes } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout';
import AuthLayout from '../layouts/AuthLayout';
import FarmerLayout from '../layouts/FarmerLayout';
import BuyerLayout from '../layouts/BuyerLayout';
import AdminLayout from '../layouts/AdminLayout';
import ProtectedRoute from '../components/common/ProtectedRoute';

import LandingPage from '../pages/public/LandingPage';
import AboutPage from '../pages/public/AboutPage';
import FeaturesPage from '../pages/public/FeaturesPage';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import BuyerRegisterPage from '../pages/auth/BuyerRegisterPage';

import FarmerDashboardPage from '../pages/farmer/FarmerDashboardPage';
import BachatAIStudioPage from '../pages/farmer/BachatAIStudioPage';
import MyFarmPage from '../pages/farmer/MyFarmPage';
import FindBuyersPage from '../pages/farmer/FindBuyersPage';
import MyInsightsPage from '../pages/farmer/MyInsightsPage';
import NotificationsPage from '../pages/farmer/NotificationsPage';
import SettingsPage from '../pages/farmer/SettingsPage';

import BuyerDashboardPage from '../pages/buyer/BuyerDashboardPage';
import BuyerOpportunitiesPage from '../pages/buyer/BuyerOpportunitiesPage';
import BuyerEnquiriesPage from '../pages/buyer/BuyerEnquiriesPage';
import BuyerProfilePage from '../pages/buyer/BuyerProfilePage';

import AdminDashboardPage from '../pages/admin/AdminDashboardPage';
import AdminUsersPage from '../pages/admin/AdminUsersPage';
import AdminVerificationsPage from '../pages/admin/AdminVerificationsPage';

function NotFoundPage() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 text-center space-y-4">
      <h1 className="text-3xl font-bold text-[#0F1F18]">404 — Page Not Found</h1>
      <p className="text-sm text-[#64748B]">
        The requested route does not exist in KhetSaarthi AI.
      </p>
      <Link to="/" className="btn-primary">
        Return to Home
      </Link>
    </div>
  );
}

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/features" element={<FeaturesPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Auth Routes */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/buyer/register" element={<BuyerRegisterPage />} />
      </Route>

      {/* Protected Farmer Routes */}
      <Route
        path="/farmer"
        element={
          <ProtectedRoute allowedRoles={['farmer']}>
            <FarmerLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/farmer/decide" replace />} />
        <Route path="decide" element={<FarmerDashboardPage />} />
        <Route path="harvest" element={<MyFarmPage />} />
        <Route path="buyers" element={<FindBuyersPage initialTab="buyers" view="buyers" />} />
        <Route path="deals" element={<FindBuyersPage initialTab="enquiries" view="deals" />} />
        <Route path="bachat-ai" element={<BachatAIStudioPage />} />
        <Route path="insights" element={<MyInsightsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="settings" element={<SettingsPage />} />

        {/* Legacy paths kept as redirects so old bookmarks keep working. */}
        <Route path="dashboard" element={<Navigate to="/farmer/decide" replace />} />
        <Route path="my-farm" element={<Navigate to="/farmer/harvest" replace />} />
        <Route path="find-buyers" element={<Navigate to="/farmer/buyers" replace />} />
      </Route>

      {/* Protected Buyer Routes */}
      <Route
        path="/buyer"
        element={
          <ProtectedRoute allowedRoles={['buyer']}>
            <BuyerLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/buyer/dashboard" replace />} />
        <Route path="dashboard" element={<BuyerDashboardPage />} />
        <Route path="opportunities" element={<BuyerOpportunitiesPage />} />
        <Route path="enquiries" element={<BuyerEnquiriesPage />} />
        <Route path="profile" element={<BuyerProfilePage />} />
      </Route>

      {/* Protected Admin Routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboardPage />} />
        <Route path="users" element={<AdminUsersPage />} />
        <Route path="verifications" element={<AdminVerificationsPage />} />
      </Route>
    </Routes>
  );
}
