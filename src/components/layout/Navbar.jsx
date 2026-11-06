import { useState, useRef, useEffect } from 'react';
import { Search, Bell, Menu, Moon, Sun, User, Bookmark, LogOut, ChevronDown, X, CheckCheck } from 'lucide-react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAppContext } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../ui/Button';
import { Avatar } from '../ui/Avatar';
import { Logo } from '../ui/Logo';
import { LanguageSelector } from '../ui/LanguageSelector';
import { useTranslation } from 'react-i18next';
import { getNotificationDetails, formatNotificationTime } from '../../services/notificationService';

export const Navbar = ({ onMenuClick, isDrawerOpen }) => {
  const { 
    user, 
    theme, 
    toggleTheme, 
    inboxNotifications = [],
    unreadNotificationsCount = 0,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    searchQuery, 
    setSearchQuery 
  } = useAppContext();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const dropdownRef = useRef(null);
  const notificationsRef = useRef(null);

  // Close dropdowns on outside click or Escape key
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(event.target)) {
        setIsNotificationsOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsDropdownOpen(false);
        setIsNotificationsOpen(false);
        setIsMobileSearchOpen(false);
      }
    };

    if (isDropdownOpen || isNotificationsOpen || isMobileSearchOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDropdownOpen, isNotificationsOpen, isMobileSearchOpen]);

  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    if (location.pathname !== '/' && val.trim()) {
      navigate('/');
    }
  };

  const handleClearSearch = () => {
    setSearchQuery('');
  };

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
          <Button 
            variant="ghost" 
            size="icon" 
            className="lg:hidden" 
            onClick={onMenuClick}
            aria-label={isDrawerOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={Boolean(isDrawerOpen)}
            aria-controls="mobile-navigation-drawer"
          >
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
              value={searchQuery}
              onChange={handleSearchChange}
              placeholder={t('nav.search', 'Search topics, campaigns, users...')}
              className="block w-full pl-10 pr-9 py-2 border border-[#e2e6de] dark:border-[#223528] rounded-full leading-5 bg-[#f6f7f3] dark:bg-[#142018] text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-eco-500/70 focus:border-eco-600 sm:text-sm transition-all"
            />
            {searchQuery && (
              <button 
                type="button"
                onClick={handleClearSearch}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                title="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Right Nav */}
        <div className="flex items-center gap-2 md:gap-4">
          {/* Mobile search toggle */}
          <Button 
            variant="ghost" 
            size="icon" 
            className="md:hidden" 
            onClick={() => setIsMobileSearchOpen(prev => !prev)}
            aria-label="Toggle search"
          >
            <Search className="w-5 h-5 text-slate-600 dark:text-slate-300" />
          </Button>

          <LanguageSelector />
          <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
            {theme === 'dark' ? <Sun className="w-5 h-5 text-amber-500" /> : <Moon className="w-5 h-5 text-slate-600" />}
          </Button>
          
          {/* Notifications Dropdown */}
          <div className="relative" ref={notificationsRef}>
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => setIsNotificationsOpen(prev => !prev)}
              aria-label="View activity and notifications"
              className="relative cursor-pointer"
            >
              <Bell className="w-5 h-5 text-slate-700 dark:text-slate-200" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-eco-600 text-white text-[10px] font-extrabold flex items-center justify-center ring-2 ring-white dark:ring-[#0e1712] shadow-xs">
                  {unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}
                </span>
              )}
            </Button>

            {isNotificationsOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-88 bg-white dark:bg-[#121c16] rounded-2xl shadow-xl border border-[#e6e9e1] dark:border-[#223328] py-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="px-4 py-2.5 border-b border-[#eef0eb] dark:border-[#1d2d22] flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                      Notifications
                    </span>
                    {unreadNotificationsCount > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-eco-600 text-white">
                        {unreadNotificationsCount} new
                      </span>
                    )}
                  </div>
                  {unreadNotificationsCount > 0 && (
                    <button
                      type="button"
                      onClick={() => markAllNotificationsAsRead?.()}
                      className="text-[11px] font-medium text-eco-600 dark:text-eco-400 hover:underline cursor-pointer flex items-center gap-1"
                    >
                      <CheckCheck className="w-3 h-3" />
                      <span>Mark all read</span>
                    </button>
                  )}
                </div>

                <div className="max-h-72 overflow-y-auto py-1 divide-y divide-slate-100 dark:divide-slate-800/60 no-scrollbar">
                  {inboxNotifications.length === 0 ? (
                    <div className="py-7 px-4 text-center">
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">No notifications yet</p>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">Likes, comments, and follows will appear here</p>
                    </div>
                  ) : (
                    inboxNotifications.slice(0, 6).map(n => {
                      const details = getNotificationDetails(n);
                      return (
                        <div 
                          key={n.id} 
                          onClick={() => {
                            if (!n.is_read) markNotificationAsRead?.(n.id);
                            setIsNotificationsOpen(false);
                            if (details.targetUrl) navigate(details.targetUrl);
                          }}
                          className={`px-3.5 py-2.5 flex items-start gap-2.5 hover:bg-[#f8faf7] dark:hover:bg-[#18271e] transition-colors cursor-pointer ${
                            !n.is_read ? 'bg-eco-50/40 dark:bg-eco-950/20' : ''
                          }`}
                        >
                          <Avatar
                            src={details.actorAvatar}
                            alt={details.actorName}
                            className="w-8 h-8 rounded-full border border-slate-200 dark:border-slate-700 object-cover shrink-0 mt-0.5"
                          />
                          <div className="flex-1 min-w-0 pr-1">
                            <p className="text-xs text-slate-800 dark:text-slate-200 leading-snug">
                              <span className="font-bold text-slate-900 dark:text-white mr-1">
                                {details.actorName}
                              </span>
                              <span>{details.actionText}</span>
                            </p>
                            <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5 block">
                              {formatNotificationTime(n.created_at)}
                            </span>
                          </div>
                          {!n.is_read && (
                            <span className="w-2 h-2 rounded-full bg-eco-500 shrink-0 mt-2" />
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="px-3 pt-2 pb-1 border-t border-[#eef0eb] dark:border-[#1d2d22]">
                  <Link
                    to="/notifications"
                    onClick={() => setIsNotificationsOpen(false)}
                    className="w-full block text-center py-1.5 px-3 rounded-xl bg-eco-50 hover:bg-eco-100 dark:bg-eco-950/60 dark:hover:bg-eco-900/80 text-eco-700 dark:text-eco-300 text-xs font-semibold transition-colors"
                  >
                    View all notifications
                  </Link>
                </div>
              </div>
            )}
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

      {/* Collapsible Mobile Search Drawer */}
      {isMobileSearchOpen && (
        <div className="md:hidden px-4 py-2.5 bg-white dark:bg-[#0e1712] border-t border-[#e7eae2] dark:border-[#1e2f24] animate-in fade-in slide-in-from-top-2 duration-150 shadow-md">
          <div className="relative w-full">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-slate-400" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={handleSearchChange}
              placeholder={t('nav.search', 'Search topics, campaigns, users...')}
              className="block w-full pl-10 pr-9 py-2 border border-[#e2e6de] dark:border-[#223528] rounded-full leading-5 bg-[#f6f7f3] dark:bg-[#142018] text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-eco-500/70 focus:border-eco-600 text-sm transition-all"
              autoFocus
            />
            {searchQuery && (
              <button 
                type="button"
                onClick={handleClearSearch}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                title="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
