import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './stores/authStore';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import SignupPage from './pages/SignupPage';
import DashboardPage from './pages/DashboardPage';
import ProfilePage from './pages/ProfilePage';
import OrdersPage from './pages/OrdersPage';
import OrderDetailsPage from './pages/OrderDetailsPage';
import HomePage from './pages/HomePage';
import NBNPage from './pages/NBNPage';
import MobilePage from './pages/MobilePage';
import CloudTalkPage from './pages/CloudTalkPage';
import ITServicesPage from './pages/ITServicesPage';
import BundlesPage from './pages/BundlesPage';
import CheckoutPage from './pages/CheckoutPage';
import ProtectedRoute from './components/ProtectedRoute';
import PageLayout from './components/layout/PageLayout';
import CartDrawer from './components/cart/CartDrawer';
import CartBanner from './components/cart/CartBanner';
import InactivityGuard from './components/InactivityGuard';
import ApprovalsPage from './pages/admin/ApprovalsPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminOrdersPage from './pages/admin/AdminOrdersPage';
import AdminLoginPage from './pages/admin/AdminLoginPage';

// Placeholder pages — to be built in later tasks
const PlaceholderPage = ({ title }: { title: string }) => (
  <div style={{ padding: '60px 24px', textAlign: 'center', fontFamily: "'DM Sans', sans-serif" }}>
    <h1 style={{ fontSize: '32px', color: '#2C2C2C', marginBottom: '12px' }}>{title}</h1>
    <p style={{ color: '#5A5A5A' }}>Coming soon.</p>
  </div>
);

export default function App() {
  const { status, checkAuth } = useAuthStore();

  // Resolve auth status on every page load so CartDrawer routes correctly
  // regardless of whether the user visits a protected route first.
  useEffect(() => {
    if (status === 'idle') {
      checkAuth();
    }
  }, [status, checkAuth]);

  return (
    <BrowserRouter>
      <Routes>
        {/* Auth */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/signup" element={<SignupPage />} />

        {/* Protected */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders"
          element={
            <ProtectedRoute>
              <OrdersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders/:id"
          element={
            <ProtectedRoute>
              <OrderDetailsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/checkout"
          element={
            <ProtectedRoute>
              <CheckoutPage />
            </ProtectedRoute>
          }
        />

        {/* Public pages with layout */}
        <Route
          path="/"
          element={
            <PageLayout>
              <HomePage />
            </PageLayout>
          }
        />
        <Route
          path="/nbn"
          element={
            <PageLayout>
              <NBNPage />
            </PageLayout>
          }
        />
        <Route
          path="/mobile"
          element={
            <PageLayout>
              <MobilePage />
            </PageLayout>
          }
        />
        <Route
          path="/cloudtalk"
          element={
            <PageLayout>
              <CloudTalkPage />
            </PageLayout>
          }
        />
        <Route
          path="/it"
          element={
            <PageLayout>
              <ITServicesPage />
            </PageLayout>
          }
        />
        <Route
          path="/support"
          element={
            <PageLayout>
              <PlaceholderPage title="Support Packs" />
            </PageLayout>
          }
        />
        <Route
          path="/bundles"
          element={
            <PageLayout>
              <BundlesPage />
            </PageLayout>
          }
        />
        <Route
          path="/contact"
          element={
            <PageLayout>
              <PlaceholderPage title="Contact Us" />
            </PageLayout>
          }
        />

        {/* Admin */}
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/admin" element={<AdminDashboardPage />} />
        <Route path="/admin/approvals" element={<ApprovalsPage />} />
        <Route path="/admin/orders" element={<AdminOrdersPage />} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {/* Global cart UI — mounted outside Routes so it persists across page navigations */}
      <CartDrawer />
      <CartBanner />
      {/* Inactivity timeout — covers all pages when authenticated */}
      <InactivityGuard />
    </BrowserRouter>
  );
}
