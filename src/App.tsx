import { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { ThemeProvider } from './contexts/ThemeContext';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { RoleGuard } from './routes/RoleGuard';
import { SkeletonLoader } from './components/common/SkeletonLoader';

const HomePage = lazy(() => import('./pages/public/HomePage'));
const CoursesPage = lazy(() => import('./pages/public/CoursesPage'));
const CourseDetailPage = lazy(() => import('./pages/public/CourseDetailPage'));
const PathsPage = lazy(() => import('./pages/public/PathsPage'));
const PlaygroundPage = lazy(() => import('./pages/public/PlaygroundPage'));
const ProjectsPage = lazy(() => import('./pages/public/ProjectsPage'));
const EventsPage = lazy(() => import('./pages/public/EventsPage'));
const LeaderboardPage = lazy(() => import('./pages/public/LeaderboardPage'));
const CommunityPage = lazy(() => import('./pages/public/CommunityPage'));
const PublicProfilePage = lazy(() => import('./pages/public/PublicProfilePage'));
const NotFoundPage = lazy(() => import('./pages/public/NotFoundPage'));

const LoginPage = lazy(() => import('./pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('./pages/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./pages/auth/ResetPasswordPage'));

const DashboardPage = lazy(() => import('./pages/student/DashboardPage'));
const LessonPlayerPage = lazy(() => import('./pages/student/LessonPlayerPage'));
const NotificationsPage = lazy(() => import('./pages/student/NotificationsPage'));
const SettingsPage = lazy(() => import('./pages/student/SettingsPage'));

const TeacherDashboardPage = lazy(() => import('./pages/teacher/TeacherDashboardPage'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function PageFallback() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-16">
      <SkeletonLoader rows={5} />
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <Suspense fallback={<PageFallback />}>
              <Routes>
                {/* Public Routes */}
                <Route path="/" element={<HomePage />} />
                <Route path="/courses" element={<CoursesPage />} />
                <Route path="/courses/:slug" element={<CourseDetailPage />} />
                <Route path="/paths" element={<PathsPage />} />
                <Route path="/paths/:slug" element={<PathsPage />} />
                <Route path="/playground" element={<PlaygroundPage />} />
                <Route path="/projects" element={<ProjectsPage />} />
                <Route path="/events" element={<EventsPage />} />
                <Route path="/leaderboard" element={<LeaderboardPage />} />
                <Route path="/community" element={<CommunityPage />} />
                <Route path="/profile/:username" element={<PublicProfilePage />} />

                {/* Auth Routes */}
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />

                {/* Authenticated Student Workspace */}
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute>
                      <DashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/learn/:courseSlug/:lessonSlug"
                  element={
                    <ProtectedRoute>
                      <LessonPlayerPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/notifications"
                  element={
                    <ProtectedRoute>
                      <NotificationsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/settings"
                  element={
                    <ProtectedRoute>
                      <SettingsPage />
                    </ProtectedRoute>
                  }
                />

                {/* Teacher Routes */}
                <Route
                  path="/teacher"
                  element={
                    <ProtectedRoute>
                      <RoleGuard allowedRoles={['teacher', 'admin']}>
                        <TeacherDashboardPage />
                      </RoleGuard>
                    </ProtectedRoute>
                  }
                />

                {/* Admin Routes */}
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute>
                      <RoleGuard allowedRoles={['admin']}>
                        <AdminDashboardPage />
                      </RoleGuard>
                    </ProtectedRoute>
                  }
                />

                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
          <Toaster richColors position="bottom-right" />
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
