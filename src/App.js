import React, { useEffect } from 'react';
import { Route, Routes, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from './context/authContext'; // Import AuthProvider and useAuth
import MainLayout from "./layout/mainLayout/mainLayout";
import "./App.css";

// Import all your pages
import HomePage from "./pages/homePage/homePage";
import LoginPage from "./pages/auth/loginPage";
import ForgotPasswordPage from "./pages/auth/forgotPasswordPage";
import ResetLinkSentPage from "./pages/auth/resetLinkSentPage";
import ResetPasswordPage from "./pages/auth/resetPasswordPage";
import EventsPage from "./pages/events/eventsPage";
import CreateEventPage from "./pages/events/createEventPage";
import EventManagePage from './pages/events/manageEventPage';
import EventEditPage from './pages/events/eventEditPage';
import TicketEditPage from './pages/events/ticketEditPage';
import NotFoundPage from "./pages/notFound/notFoundPage";
// NEW: Import EmailCampaignsPage
// import UnauthorizedPage from './pages/unauthorized/unauthorizedPage';
import DashboardPage from "./pages/admin/DashboardPage";
import UsersPage from "./pages/users/UsersPage";
import RevenuePage from "./pages/revenue/RevenuePage";
import ReportsPage from "./pages/reports/ReportsPage";
import RefundsPage from "./pages/refunds/RefundsPage";
import ComplimentaryPage from "./pages/complimentary/ComplimentaryPage";
import AudienceLayout from "./pages/audience/AudienceLayout";
import OrganisationsPage from "./pages/audience/OrganisationsPage";
import OrganisationAudiencePage from "./pages/audience/OrganisationAudiencePage";
import ContactInvestigationPage from "./pages/audience/ContactInvestigationPage";
import SyncFailuresPage from "./pages/audience/SyncFailuresPage";
import CampaignMonitorPage from "./pages/audience/CampaignMonitorPage";
import CampaignAnalyticsPage from "./pages/audience/CampaignAnalyticsPage";
import AuditLogPage from "./pages/audience/AuditLogPage";

// Import utilities and components
import ProtectedRoute from "./security/protectedRoute";
import LoadingSpinner from "./components/common/loadingSpinner/loadingSpinner";
import { setupEventDataCleanup, checkAndCleanupEventData } from './utils/eventUtil';

import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

/**
 * AppContent defines the routing structure and uses the auth context.
 * It's a separate component to ensure it's rendered inside AuthProvider.
 */
const AppContent = () => {
  const { isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    checkAndCleanupEventData(120); 
    setupEventDataCleanup();
  }, []);

  if (isLoading) {
    return (
      <div className="loading-container">
        <LoadingSpinner fullPage={true} size="large" />
      </div>
    );
  }

  return (
    <>
      <Routes>
        {/* ======================================== */}
        {/* ========= 1. PUBLIC ROUTES ========= */}
        {/* ======================================== */}
        {/* These routes are accessible to everyone. */}
        {/* If the user is already logged in, redirect them away from these pages. */}
        <Route
          path="/login"
          element={isAuthenticated ? <Navigate to="/" /> : <LoginPage />}
        />
        
        <Route
          path="/forgot-password"
          element={isAuthenticated ? <Navigate to="/" /> : <ForgotPasswordPage />}
        />
        <Route
          path="/reset-link-sent"
          element={isAuthenticated ? <Navigate to="/" /> : <ResetLinkSentPage />}
        />
        <Route
          path="/reset-password"
          element={isAuthenticated ? <Navigate to="/" /> : <ResetPasswordPage />}
        />
        <Route element={<ProtectedRoute />}>
          
          {/* Routes for ORGANIZER and ADMINISTRATOR */}
          <Route element={<ProtectedRoute allowedRoles={['ORGANIZER', 'ADMINISTRATOR']} />}>
            <Route path="/" element={<MainLayout />}>
              <Route index element={<DashboardPage />} />
              <Route path="users" element={<UsersPage />} />
              <Route path="revenue" element={<RevenuePage />} />
              <Route path="complimentary" element={<ComplimentaryPage />} />
              <Route path="refunds" element={<RefundsPage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="audience" element={<AudienceLayout />}>
                <Route index element={<Navigate to="organisations" replace />} />
                <Route path="organisations" element={<OrganisationsPage />} />
                <Route path="organisations/:organizationId" element={<OrganisationAudiencePage />} />
                <Route path="campaigns" element={<CampaignMonitorPage />} />
                <Route path="campaigns/:campaignId" element={<CampaignAnalyticsPage />} />
                <Route path="contact-lookup" element={<ContactInvestigationPage />} />
                <Route path="sync-failures" element={<SyncFailuresPage />} />
                <Route path="audit" element={<AuditLogPage />} />
              </Route>
              <Route path="events" element={<EventsPage />} />
              <Route path="events/manage/:eventId/:section" element={<EventManagePage />} />
              <Route path="events/edit-page/:eventId/:step" element={<EventEditPage />} />
              <Route path="events/edit-page/:eventId" element={<EventEditPage />} />
              <Route path="events/edit-page" element={<EventEditPage />} />
              <Route path="events/tickets/:eventId" element={<TicketEditPage />} />
              <Route path="events/tickets" element={<TicketEditPage />} />
              <Route path="events/create" element={<CreateEventPage />} />
              <Route path="events/create/:eventId" element={<CreateEventPage />} />
              <Route path="events/create/:eventId/:step" element={<CreateEventPage />} />
    </Route>
          </Route>

        </Route> {/* End of main ProtectedRoute wrapper */}
        

        {/* ======================================== */}
        {/* ===== 3. OTHER PUBLIC ROUTES ======= */}
        {/* ======================================== */}
        {/* <Route path="/unauthorized" element={<UnauthorizedPage />} /> */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>

      {/* ✅ ToastContainer is outside Routes */}
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop={true}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
      />
    </>
  );
};


/**
 * App component now simply wraps the main content with the AuthProvider.
 */
function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;