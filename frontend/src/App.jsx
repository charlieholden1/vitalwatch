import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/AuthContext';
import { CoachProvider } from './lib/CoachContext';
import AppShell from './components/layout/AppShell';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Trends from './pages/Trends';
import Alerts from './pages/Alerts';
import Coach from './pages/Coach';
import Settings from './pages/Settings';

/** Redirects to /login if not authenticated. Shows nothing while auth loads. */
function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user)   return <Navigate to="/" replace />;
  return children;
}

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', fontFamily: 'var(--font-sans, sans-serif)', color: '#888' }}>
        Loading…
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="/"
        element={user ? <Navigate to="/dashboard" replace /> : <Login />}
      />
      <Route element={<RequireAuth><AppShell /></RequireAuth>}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/trends"    element={<Trends />} />
        <Route path="/alerts"    element={<Alerts />} />
        <Route path="/coach"     element={<Coach />} />
        <Route path="/settings"  element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <CoachProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </CoachProvider>
    </AuthProvider>
  );
}

export default App;
