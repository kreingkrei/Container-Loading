import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout';
import ProtectedRoute from './components/auth/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Shipments from './pages/Shipments';
import ShipmentDetail from './pages/ShipmentDetail';
import Items from './pages/Items';
import Containers from './pages/Containers';
import { PageLoader } from './components/ui/LoadingSpinner';
import './store/themeStore';

// Lazy-load heavy pages to split Three.js + report libs out of the main bundle
const LoadPlan     = lazy(() => import('./pages/LoadPlan'));
const AuditLogs    = lazy(() => import('./pages/AuditLogs'));
const Reports      = lazy(() => import('./pages/Reports'));
const ReportViewer = lazy(() => import('./pages/ReportViewer'));
const ReportCompare = lazy(() => import('./pages/ReportCompare'));
const SharedReport = lazy(() => import('./pages/SharedReport'));

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Public routes */}
          <Route path="/login"    element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Public shared report (no auth required) */}
          <Route path="/shared-report/:token" element={<SharedReport />} />

          {/* Protected routes */}
          <Route element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }>
            <Route path="/"                     element={<Dashboard />} />
            <Route path="/shipments"            element={<Shipments />} />
            <Route path="/shipments/:id"        element={<ShipmentDetail />} />
            <Route path="/shipments/:id/plan"   element={<LoadPlan />} />
            <Route path="/items"                element={<Items />} />
            <Route path="/containers"           element={<Containers />} />
            <Route path="/audit-logs"           element={<AuditLogs />} />
            <Route path="/reports"              element={<Reports />} />
            <Route path="/reports/compare"      element={<ReportCompare />} />
            <Route path="/reports/:planId"      element={<ReportViewer />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
