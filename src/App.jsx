import { lazy, Suspense } from 'react';
import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth/AuthContext.jsx';
import AppShell from './components/AppShell.jsx';
import { Loading } from './components/Ui.jsx';
import { LandingPage, LoginPage, RegisterPage, ForgotPasswordPage, ResetPasswordPage } from './pages/AuthPages.jsx';

function lazyPage(loader, name) {
  return lazy(() => loader().then((module) => ({ default: module[name] })));
}

const studentPage = (name) => lazyPage(() => import('./pages/StudentPages.jsx'), name);
const adminPage = (name) => lazyPage(() => import('./pages/AdminPages.jsx'), name);
const StudentDashboard = studentPage('StudentDashboard');
const ProfilePage = studentPage('ProfilePage');
const OpportunitiesPage = studentPage('OpportunitiesPage');
const ApplicationsPage = studentPage('ApplicationsPage');
const AssessmentsPage = studentPage('AssessmentsPage');
const MockInterviewPage = studentPage('MockInterviewPage');
const AssessmentAttemptPage = studentPage('AssessmentAttemptPage');
const ResultsPage = studentPage('ResultsPage');
const NotificationsPage = studentPage('NotificationsPage');
const PreferencesPage = studentPage('PreferencesPage');
const AdminDashboard = adminPage('AdminDashboard');
const StudentsPage = adminPage('StudentsPage');
const StudentDetailPage = adminPage('StudentDetailPage');
const CompaniesPage = adminPage('CompaniesPage');
const AdminOpportunitiesPage = adminPage('AdminOpportunitiesPage');
const AdminApplicationsPage = adminPage('AdminApplicationsPage');
const QuestionBankPage = adminPage('QuestionBankPage');
const AssessmentAdminPage = adminPage('AssessmentAdminPage');
const AnalyticsPage = adminPage('AnalyticsPage');

function Protected({ role }) {
  const { user, ready } = useAuth();
  if (!ready) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to={user.role === 'admin' ? '/admin' : '/student'} replace />;
  return <Outlet />;
}

export default function App() {
  const { user } = useAuth();
  return (
    <Suspense fallback={<Loading />}>
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={user ? <Navigate to={user.role === 'admin' ? '/admin' : '/student'} replace /> : <LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
      <Route element={<Protected role="student" />}>
        <Route element={<AppShell />}>
          <Route path="/student" element={<StudentDashboard />} />
          <Route path="/student/profile" element={<ProfilePage />} />
          <Route path="/student/opportunities" element={<OpportunitiesPage />} />
          <Route path="/student/recommendations" element={<OpportunitiesPage recommended />} />
          <Route path="/student/applications" element={<ApplicationsPage />} />
          <Route path="/student/assessments" element={<AssessmentsPage />} />
          <Route path="/student/interview" element={<MockInterviewPage />} />
          <Route path="/student/assessments/:id/rounds/:roundKey" element={<AssessmentAttemptPage />} />
          <Route path="/student/results" element={<ResultsPage />} />
          <Route path="/student/results/:id" element={<ResultsPage />} />
          <Route path="/student/notifications" element={<NotificationsPage />} />
          <Route path="/student/settings" element={<PreferencesPage />} />
        </Route>
      </Route>
      <Route element={<Protected role="admin" />}>
        <Route element={<AppShell />}>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/students" element={<StudentsPage />} />
          <Route path="/admin/students/:id" element={<StudentDetailPage />} />
          <Route path="/admin/companies" element={<CompaniesPage />} />
          <Route path="/admin/opportunities" element={<AdminOpportunitiesPage />} />
          <Route path="/admin/applications" element={<AdminApplicationsPage />} />
          <Route path="/admin/questions" element={<QuestionBankPage />} />
          <Route path="/admin/assessments" element={<AssessmentAdminPage />} />
          <Route path="/admin/analytics" element={<AnalyticsPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
  );
}