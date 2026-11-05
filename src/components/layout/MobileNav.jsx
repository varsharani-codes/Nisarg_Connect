import { NavLink } from 'react-router-dom';
import { Home, Activity, Target, User, Plus, AlertTriangle } from 'lucide-react';
import { cn } from '../../utils/cn';
import { useAppContext } from '../../context/AppContext';
import { useTranslation } from 'react-i18next';

export const MobileNav = () => {
  const { setActionModalOpen, setReportModalOpen } = useAppContext();
  const { t } = useTranslation();

  const mobileNavItems = [
    { icon: Home, label: t('sidebar.home', 'Home'), path: '/' },
    { icon: Activity, label: t('sidebar.pulse', 'Pulse'), path: '/pulse', isPulse: true },
    { icon: Target, label: t('sidebar.campaigns', 'Campaigns'), path: '/campaigns' },
    { icon: User, label: t('sidebar.profile', 'Profile'), path: '/profile' },
    { icon: AlertTriangle, label: t('sidebar.report_issue', 'Report'), action: 'report' },
  ];

  return (
    <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/90 dark:bg-[#0e1712]/90 backdrop-blur-md border-t border-[#e6e9e1] dark:border-[#1e2f24] shadow-lg pb-safe transition-colors duration-200">
      <nav className="flex items-center justify-around h-16 px-2 relative">
        {mobileNavItems.slice(0, 2).map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              cn(
                'flex flex-col items-center justify-center w-full h-full space-y-1 transition-colors',
                isActive
                  ? 'text-eco-700 dark:text-eco-300 font-semibold'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              )
            }
          >
            <div className="relative">
              <item.icon className="w-5 h-5" />
              {item.isPulse && (
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              )}
            </div>
            <span className="text-[10px] font-medium">{item.label}</span>
          </NavLink>
        ))}

        {/* Floating Action Button */}
        <div className="flex flex-col items-center justify-center h-full relative -top-5">
          <button 
            onClick={() => setActionModalOpen(true)}
            className="w-12 h-12 rounded-full bg-gradient-to-r from-eco-600 to-eco-700 text-white flex items-center justify-center shadow-lg shadow-eco-900/25 border-4 border-[#fbfbfa] dark:border-[#0b130e] transition-transform active:scale-95 cursor-pointer"
            aria-label="Record Eco Action"
          >
            <Plus className="w-6 h-6" />
          </button>
        </div>

        {mobileNavItems.slice(2).map((item) => (
          item.path ? (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center w-full h-full space-y-1 transition-colors',
                  isActive
                    ? 'text-eco-700 dark:text-eco-300 font-semibold'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                )
              }
            >
              <item.icon className="w-5 h-5" />
              <span className="text-[10px] font-medium">{item.label}</span>
            </NavLink>
          ) : (
            <button
              key={item.label}
              onClick={() => {
                if (item.action === 'report') setReportModalOpen(true);
              }}
              className="flex flex-col items-center justify-center w-full h-full space-y-1 transition-colors text-slate-500 hover:text-amber-600 dark:text-slate-400 dark:hover:text-amber-400 cursor-pointer"
            >
              <item.icon className="w-5 h-5" />
              <span className="text-[10px] font-medium">{item.label}</span>
            </button>
          )
        ))}
      </nav>
    </div>
  );
};

