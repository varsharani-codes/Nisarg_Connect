import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { AppLayout } from './components/layout/AppLayout';
import { Home } from './pages/Home';
import { EcoVibes } from './pages/EcoVibes';
import { Pulse } from './pages/Pulse';
import { Explore } from './pages/Explore';
import { Campaigns } from './pages/Campaigns';
import { Challenges } from './pages/Challenges';
import { Impact } from './pages/Impact';
import { SavedPosts } from './pages/SavedPosts';
import { Notifications } from './pages/Notifications';
import { Profile } from './pages/Profile';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { ForgotPassword } from './pages/ForgotPassword';
import { ResetPassword } from './pages/ResetPassword';
import { NotFound } from './pages/NotFound';

function LogoutRoute() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    logout().finally(() => {
      navigate('/login', { replace: true });
    });
  }, [logout, navigate]);

  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center">
      <div className="w-8 h-8 border-4 border-eco-500/30 border-t-eco-600 rounded-full animate-spin mb-4" />
      <p className="text-sm text-slate-500">Signing out...</p>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AppLayout />}>
          <Route index element={<Home />} />
          <Route path="feed" element={<Home />} />
          <Route path="ecovibes" element={<EcoVibes />} />
          <Route path="reels" element={<Navigate to="/ecovibes" replace />} />
          <Route path="post/:postId" element={<Home />} />
          <Route path="pulse" element={<Pulse />} />
          <Route path="explore" element={<Explore />} />
          <Route path="campaigns" element={<Campaigns />} />
          <Route path="challenges" element={<Challenges />} />
          <Route path="impact" element={<Impact />} />
          <Route path="saved" element={<SavedPosts />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="profile" element={<Profile />} />
          <Route path="profile/:id" element={<Profile />} />
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route path="forgot-password" element={<ForgotPassword />} />
          <Route path="reset-password" element={<ResetPassword />} />
          <Route path="logout" element={<LogoutRoute />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
