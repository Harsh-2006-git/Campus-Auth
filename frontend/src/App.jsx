import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import Home from './pages/Home';
import Login from './pages/Login';
import LandingPage from './pages/LandingPage';
import StudentOnboarding from './pages/onboarding/StudentOnboarding';
import StudentProfile from './pages/StudentProfile';
import AdminLayout from './pages/admin/AdminLayout';
import Dashboard from './pages/admin/Dashboard';
import StudentManagement from './pages/admin/StudentManagement';
import FormManagement from './pages/admin/FormManagement';
import AdminAppManagement from './pages/admin/AdminAppManagement';
import WifiDashboard from './pages/admin/WifiDashboard';
import WifiStudents from './pages/admin/WifiStudents';
import WifiSessions from './pages/admin/WifiSessions';
import WifiLogs from './pages/admin/WifiLogs';
import WifiSettings from './pages/admin/WifiSettings';
import DeveloperPortal from './pages/DeveloperPortal';
import Header from './components/Header';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import { ThemeProvider } from './context/ThemeContext';

function AppContent() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');
  const isAuthRoute = location.pathname === '/login';
  const isOnboardingRoute = location.pathname === '/onboarding';
  const hideFooter = isAdminRoute || isAuthRoute || isOnboardingRoute;
  const hideHeader = isAdminRoute || isAuthRoute;

  return (
    <>
      {!hideHeader && <Header />}
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route 
          path="/home" 
          element={
            <ProtectedRoute>
              <Home />
            </ProtectedRoute>
          } 
        />
        <Route path="/login" element={<Login />} />
        <Route 
          path="/onboarding" 
          element={
            <ProtectedRoute requireOnboarding={true}>
              <StudentOnboarding />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/profile" 
          element={
            <ProtectedRoute>
              <StudentProfile />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/developer" 
          element={
            <ProtectedRoute>
              <DeveloperPortal />
            </ProtectedRoute>
          } 
        />

        {/* Admin Routes */}
        <Route 
          path="/admin" 
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          {/* Placeholder routes for implemented items */}
          <Route path="students" element={<StudentManagement />} />
          <Route path="faculty" element={<Dashboard />} />
          <Route path="pending" element={<Dashboard />} />
          <Route path="bulk-register" element={<Dashboard />} />
          <Route path="form" element={<FormManagement />} />
          <Route path="apps" element={<AdminAppManagement />} />
          <Route path="wifi" element={<WifiDashboard />} />
          <Route path="wifi-students" element={<WifiStudents />} />
          <Route path="wifi-sessions" element={<WifiSessions />} />
          <Route path="wifi-logs" element={<WifiLogs />} />
          <Route path="wifi-settings" element={<WifiSettings />} />
        </Route>
      </Routes>
      {!hideFooter && <Footer />}
    </>
  );
}

function App() {
  return (
    <ThemeProvider>
      <Router>
        <AppContent />
      </Router>
    </ThemeProvider>
  );
}

export default App;
