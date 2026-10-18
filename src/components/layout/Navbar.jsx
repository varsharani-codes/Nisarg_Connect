import { useState, useRef, useEffect } from 'react';
import { Search, Bell, Menu, Moon, Sun, User, Bookmark, LogOut, ChevronDown } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppContext } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../ui/Button';
import { Avatar } from '../ui/Avatar';
import { Logo } from '../ui/Logo';
import { LanguageSelector } from '../ui/LanguageSelector';
import { useTranslation } from 'react-i18next';

export const Navbar = ({ onMenuClick }) => {
  const { user, theme, toggleTheme, notifications, addNotification } = useAppContext();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const unreadCount = notifications.filter(n => !n.read).length;
  const { t } = useTranslation();

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };

    if (isDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isDropdownOpen]);

  // Handle logout
  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      const { error } = await logout();
      if (error) {
        addNotification(`Sign out failed: ${error.message || 'Please check your connection.'}`);
      } else {
        setIsDropdownOpen(false);
        addNotification('Signed out successfully.');
        navigate('/login', { replace: true });
      }
    } catch (err) {
      addNotification(`Sign out error: ${err.message || 'Could not complete sign out.'}`);
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white/85 dark:bg-[#0e1712]/85 backdrop-blur-md border-b border-[#e7eae2]/80 dark:border-[#1e2f24]/80 shadow-[0_1px_8px_rgba(20,40,25,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.3)] h-16 transition-colors duration-200">
      <div className="flex items-center justify-between px-4 md:px-6 h-full max-w-7xl mx-auto">
        
        {/* Mobile Menu & Logo */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" className="md:hidden" onClick={onMenuClick}>
            <Menu className="w-5 h-5" />
          </Button>
          <Logo />
        </div>

        {/* Search */}
        <div className="hidden md:flex flex-1 max-w-md px-6">
          <div className="relative w-full">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-slate-400" />
            </div>
            <input
              type="text"
              placeholder={t('nav.search', 'Search topics, campaigns, users...')}
              className="block w-full pl-10 pr-3.5 py-2 border border-[#e2e6de] dark:border-[#223528] rounded-full leading-5 bg-[#f6f7f3] dark:bg-[#142018] text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-eco-500/70 focus:border-eco-600 sm:text-sm transition-all"
            />
          </div>
        </div>

        {/* Right Nav */}
        <div className="flex items-center gap-2 md:gap-4">
          <LanguageSelector />
          <Button variant="ghost" size="icon" onClick={toggleTheme}>
            {theme === 'dark' ? <Sun className="w-5 h-5 text-amber-500" /> : <Moon className="w-5 h-5 text-slate-600" />}
          </Button>
          
          <div className="relative">
            <Button variant="ghost" size="icon">
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 block h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#0e1712]" />
              )}
            </Button>
          </div>

          {user ? (
            <div className="relative ml-2" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setIsDropdownOpen(prev => !prev)}
                className="flex items-center gap-1.5 p-1 rounded-full hover:bg-eco-50/80 dark:hover:bg-[#18271e] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-eco-500"
                aria-expanded={isDropdownOpen}
                aria-haspopup="true"
                aria-label="User profile menu"
              >
                <Avatar
                  src={user.avatar}
                  alt={user.name}
                  className="cursor-pointer ring-2 ring-transparent hover:ring-eco-500/80 transition-all"
                />
                <ChevronDown className="w-3.5 h-3.5 text-slate-500 hidden sm:block" />
              </button>

              {isDropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-[#121c16] rounded-2xl shadow-xl border border-[#e6e9e1] dark:border-[#223328] py-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
                  <div className="px-4 py-3 border-b border-[#eef0eb] dark:border-[#1d2d22]">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {user.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {user.username}
                    </p>
                  </div>

                  <div className="py-1">
                    <Link
                      to="/profile"
                      onClick={() => setIsDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-[#f6f8f4] dark:hover:bg-[#18271e] transition-colors"
                    >
                      <User className="w-4 h-4 text-slate-400" />
                      <span>{t('nav.profile', 'Your Profile')}</span>
                    </Link>
                    <Link
                      to="/saved"
                      onClick={() => setIsDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-[#f6f8f4] dark:hover:bg-[#18271e] transition-colors"
                    >
                      <Bookmark className="w-4 h-4 text-slate-400" />
                      <span>{t('nav.saved', 'Saved Posts')}</span>
                    </Link>
                  </div>

                  <div className="border-t border-[#eef0eb] dark:border-[#1d2d22] pt-1">
                    <button
                      type="button"
                      onClick={handleLogout}
                      disabled={loggingOut}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors disabled:opacity-50 text-left"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>{loggingOut ? 'Signing Out...' : 'Sign Out'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2 ml-1">
              <Link to="/login">
                <Button variant="ghost" size="sm" className="text-xs font-semibold px-3">
                  Sign In
                </Button>
              </Link>
              <Link to="/register" className="hidden sm:inline-block">
                <Button size="sm" className="text-xs font-semibold px-3 py-1.5">
                  Register
                </Button>
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
