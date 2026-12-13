import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ThemeProvider } from './context/ThemeContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ProtectedRoute } from './components/ProtectedRoute';
import { DashboardLayout } from './layouts/DashboardLayout';

import { LandingPage } from './pages/public/LandingPage';
import { LoginPage } from './pages/public/LoginPage';
import { RegisterPage } from './pages/public/RegisterPage';
import { VerifyEmailPage } from './pages/public/VerifyEmailPage';
import { ForgotPasswordPage } from './pages/public/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/public/ResetPasswordPage';
import { PrivacyPolicyPage } from './pages/public/PrivacyPolicyPage';
import { TermsPage } from './pages/public/TermsPage';
import { SharedViewPage } from './pages/public/SharedViewPage';
import { NotFoundPage } from './pages/public/NotFoundPage';

import { DashboardPage } from './pages/app/DashboardPage';
import { RecordsPage } from './pages/app/RecordsPage';
import { RecordFormPage } from './pages/app/RecordFormPage';
import { RecordDetailPage } from './pages/app/RecordDetailPage';
import { DisputesPage } from './pages/app/DisputesPage';
import { DisputeCreatePage } from './pages/app/DisputeCreatePage';
import { DisputeDetailPage } from './pages/app/DisputeDetailPage';
import { RemindersPage } from './pages/app/RemindersPage';
import { NotificationsPage } from './pages/app/NotificationsPage';
import { SharedLinksPage } from './pages/app/SharedLinksPage';
import { TrashPage } from './pages/app/TrashPage';
import { SettingsPage } from './pages/app/SettingsPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        const status = error?.response?.status;
        if (status === 401 || status === 403 || status === 404) return false;
        return failureCount < 1;
      },
      refetchOnWindowFocus: false,
      staleTime: 30 * 1000,
    },
  },
});

export function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <Routes>
                {/* Public Routes */}
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/verify-email" element={<VerifyEmailPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
                <Route path="/terms" element={<TermsPage />} />
                <Route path="/shared/:token" element={<SharedViewPage />} />

                {/* Protected App Routes */}
                <Route element={<ProtectedRoute />}>
                  <Route element={<DashboardLayout />}>
                    <Route path="/dashboard" element={<DashboardPage />} />
                    <Route path="/records" element={<RecordsPage />} />
                    <Route path="/records/new" element={<RecordFormPage />} />
                    <Route path="/records/:id" element={<RecordDetailPage />} />
                    <Route path="/records/:id/edit" element={<RecordFormPage />} />
                    <Route path="/disputes" element={<DisputesPage />} />
                    <Route path="/disputes/new" element={<DisputeCreatePage />} />
                    <Route path="/disputes/:id" element={<DisputeDetailPage />} />
                    <Route path="/reminders" element={<RemindersPage />} />
                    <Route path="/notifications" element={<NotificationsPage />} />
                    <Route path="/shared-links" element={<SharedLinksPage />} />
                    <Route path="/trash" element={<TrashPage />} />
                    <Route path="/settings" element={<SettingsPage />} />
                  </Route>
                </Route>

                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </QueryClientProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
