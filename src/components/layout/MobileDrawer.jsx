import { useEffect, useRef, useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { 
  Home, Activity, Compass, Target, Trophy, BarChart2, Bookmark, Bell, User, 
  Plus, AlertTriangle, X, LogIn, LogOut, Moon, Sun, Leaf, CheckCircle2, Film 
} from 'lucide-react';
import { Logo } from '../ui/Logo';
import { Button } from '../ui/Button';
import { Avatar } from '../ui/Avatar';
import { LanguageSelector } from '../ui/LanguageSelector';
import { useAppContext } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../utils/cn';
import { useTranslation } from 'react-i18next';

export const MobileDrawer = ({ isOpen, onClose }) => {
  const { 
    user, 
    theme, 
    toggleTheme, 
    setActionModalOpen, 
    setReportModalOpen, 
    addNotification,
    unreadNotificationsCount
  } = useAppContext();
  const { logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const closeButtonRef = useRef(null);
  const [loggingOut, setLoggingOut] = useState(false);

  // Focus close button on open
  useEffect(() => {
    if (isOpen) {
      closeButtonRef.current?.focus();
    }
  }, [isOpen]);

  // Dismiss on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Prevent background scrolling while drawer is active
  useEffect(() => {
    if (!isOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      const { error } = await logout();
      if (error) {
        addNotification(`Sign out failed: ${error.message || 'Please check your connection.'}`);
      } else {
        onClose();
        addNotification('Signed out successfully.');
        navigate('/login', { replace: true });
      }
    } catch (err) {
      addNotification(`Sign out error: ${err.message || 'Could not complete sign out.'}`);
    } finally {
      setLoggingOut(false);
    }
  };

  const navItems = [
    { icon: Home, label: t('sidebar.home', 'Home / Feed'), path: '/' },
    { icon: Film, label: t('sidebar.ecovibes', 'EcoVibes'), path: '/ecovibes' },
    { icon: Activity, label: t('sidebar.pulse', 'Nisarg Pulse'), path: '/pulse', isPulse: true },
    { icon: Compass, label: t('sidebar.explore', 'Explore'), path: '/explore' },
    { icon: Trophy, label: t('sidebar.challenges', 'Challenges'), path: '/challenges' },
    { icon: Target, label: t('sidebar.campaigns', 'Campaigns'), path: '/campaigns' },
    { icon: BarChart2, label: t('sidebar.impact', 'Impact'), path: '/impact' },
    { icon: Bookmark, label: t('sidebar.saved_posts', 'Saved Posts'), path: '/saved' },
    { 
      icon: Bell, 
      label: t('sidebar.notifications', 'Notifications'), 
      path: '/notifications', 
      badge: unreadNotificationsCount > 0 ? (unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount) : null 
    },
    { icon: User, label: t('sidebar.profile', 'Profile'), path: '/profile' },
  ];

  if (!isOpen) return null;

  return (
    <div 
      className="lg:hidden fixed inset-0 z-50 overflow-hidden" 
      role="region" 
      aria-label="Mobile Navigation"
    >
      {/* Backdrop overlay */}
      <div 
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <div 
        id="mobile-navigation-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Navigation drawer"
        className="fixed top-0 bottom-0 left-0 w-72 sm:w-80 max-w-[85vw] bg-white dark:bg-[#0e1712] border-r border-[#e2e6de] dark:border-[#1e2f24] shadow-2xl flex flex-col justify-between overflow-hidden z-10 animate-in slide-in-from-left duration-300 ease-out"
      >
        {/* Header with Logo and Close Button */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-[#1e2f24] shrink-0">
          <div onClick={onClose}>
            <Logo />
          </div>
          <Button
            ref={closeButtonRef}
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="rounded-full w-9 h-9 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:ring-2 focus-visible:ring-eco-500 focus-visible:outline-none cursor-pointer"
          >
            <X className="w-5 h-5" />
          </Button>
        </div>

        {/* Scrollable Navigation Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 no-scrollbar">
          {/* User Profile Mini Banner */}
          {isAuthenticated && user ? (
            <Link 
              to="/profile"
              onClick={onClose}
              className="block p-3.5 rounded-2xl bg-[#f6f8f4] dark:bg-[#142018] border border-[#e2e6de] dark:border-[#223528] hover:border-eco-300 dark:hover:border-eco-800 transition-all group"
            >
              <div className="flex items-center gap-3 mb-2">
                <Avatar src={user.avatar} alt={user.name} size="md" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate group-hover:text-eco-600 dark:group-hover:text-eco-400 transition-colors">
                      {user.name}
                    </h4>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  </div>
                  <p className="text-[11px] text-slate-500 truncate">{user.username}</p>
                </div>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 dark:border-slate-800/80 text-xs">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Eco Points</span>
                <span className="font-extrabold text-[11px] text-eco-700 dark:text-eco-300 bg-eco-100 dark:bg-eco-950/80 px-2 py-0.5 rounded-full border border-eco-200 dark:border-eco-900/60">
                  +{user.ecoPoints ?? 0} pts
                </span>
              </div>
            </Link>
          ) : (
            <div className="p-3.5 rounded-2xl bg-eco-50/70 dark:bg-eco-950/40 border border-eco-200/80 dark:border-eco-900/50 text-center">
              <div className="w-8 h-8 bg-eco-100 dark:bg-eco-900/80 rounded-xl flex items-center justify-center mx-auto mb-2 text-eco-700 dark:text-eco-300">
                <Leaf className="w-4 h-4" />
              </div>
              <h4 className="font-bold text-xs text-slate-900 dark:text-white mb-0.5">
                NisargConnect
              </h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mb-2.5 leading-snug">
                Join our community to record actions, earn eco points, and protect our environment.
              </p>
              <div className="flex gap-2">
                <Link to="/login" onClick={onClose} className="flex-1">
                  <Button size="sm" variant="primary" className="w-full text-xs font-semibold py-1.5 h-8 rounded-xl">
                    <LogIn className="w-3.5 h-3.5 mr-1" />
                    Sign In
                  </Button>
                </Link>
                <Link to="/register" onClick={onClose} className="flex-1">
                  <Button size="sm" variant="outline" className="w-full text-xs font-semibold py-1.5 h-8 rounded-xl">
                    Register
                  </Button>
                </Link>
              </div>
            </div>
          )}

          {/* Core Navigation Links */}
          <nav className="space-y-1" aria-label="Mobile drawer navigation">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3.5 px-3.5 py-2.5 rounded-2xl font-medium transition-all duration-150 group min-h-[44px] focus-visible:ring-2 focus-visible:ring-eco-500 focus-visible:outline-none',
                    isActive
                      ? 'bg-eco-100/90 text-eco-800 dark:bg-eco-950/80 dark:text-eco-300 font-semibold shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[#15231b] dark:hover:text-white'
                  )
                }
              >
                <item.icon className="w-5 h-5 shrink-0" />
                <span className="text-xs sm:text-sm flex-1">{item.label}</span>
                {item.badge && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-eco-600 text-white shadow-xs">
                    {item.badge}
                  </span>
                )}
                {item.isPulse && (
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                  </span>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Action Triggers */}
          <div className="pt-2 space-y-2 border-t border-slate-100 dark:border-[#1e2f24]">
            <button
              type="button"
              onClick={() => {
                onClose();
                setActionModalOpen(true);
              }}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-eco-600 to-eco-700 hover:from-eco-700 hover:to-eco-800 text-white font-semibold py-2.5 px-4 rounded-2xl shadow-xs transition-all active:scale-[0.98] cursor-pointer text-xs sm:text-sm min-h-[44px] focus-visible:ring-2 focus-visible:ring-eco-500 focus-visible:outline-none"
            >
              <Plus className="w-4 h-4" />
              <span>{t('sidebar.record_action', 'Record Action')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                setReportModalOpen(true);
              }}
              className="w-full flex items-center justify-center gap-2 bg-white dark:bg-[#131f18] hover:bg-[#f6f8f4] dark:hover:bg-[#192b21] text-slate-700 dark:text-slate-200 border border-[#e2e6de] dark:border-[#223528] font-medium py-2 px-4 rounded-2xl shadow-2xs transition-all active:scale-[0.98] cursor-pointer text-xs sm:text-sm min-h-[44px] focus-visible:ring-2 focus-visible:ring-eco-500 focus-visible:outline-none"
            >
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              <span>{t('sidebar.report_issue', 'Report Issue')}</span>
            </button>
          </div>
        </div>

        {/* Drawer Footer Controls */}
        <div className="p-4 border-t border-slate-100 dark:border-[#1e2f24] bg-slate-50/70 dark:bg-[#0c140f] shrink-0 space-y-2.5">
          {/* Theme & Language row */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-[#15231b] border border-slate-200 dark:border-[#223528] hover:bg-slate-50 dark:hover:bg-[#1d3025] transition-colors cursor-pointer min-h-[36px]"
              aria-label="Toggle color theme"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span>Light Mode</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-slate-600" />
                  <span>Dark Mode</span>
                </>
              )}
            </button>

            <div className="shrink-0">
              <LanguageSelector />
            </div>
          </div>

          {/* Sign Out Button (if authenticated) */}
          {isAuthenticated && (
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="w-full flex items-center justify-center gap-2 text-rose-600 hover:text-rose-700 dark:text-rose-400 font-medium py-2 px-3 rounded-xl text-xs hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer min-h-[36px]"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{loggingOut ? 'Signing out...' : 'Sign Out'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

