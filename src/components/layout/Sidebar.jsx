import { NavLink, Link } from 'react-router-dom';
import { Home, Activity, Compass, Target, Trophy, BarChart2, Bookmark, Bell, User, Plus, AlertTriangle, Film } from 'lucide-react';
import { cn } from '../../utils/cn';
import { useAppContext } from '../../context/AppContext';
import { useTranslation } from 'react-i18next';

export const Sidebar = ({ className }) => {
  const { setActionModalOpen, setReportModalOpen, unreadNotificationsCount } = useAppContext();
  const { t } = useTranslation();

  const navItems = [
    { icon: Home, label: t('sidebar.home', 'Home'), path: '/' },
    { icon: Film, label: t('sidebar.ecovibes', 'EcoVibes'), path: '/ecovibes' },
    { icon: Activity, label: t('sidebar.pulse', 'Nisarg Pulse'), path: '/pulse', isPulse: true },
    { icon: Compass, label: t('sidebar.explore', 'Explore'), path: '/explore' },
    { icon: Target, label: t('sidebar.campaigns', 'Campaigns'), path: '/campaigns' },
    { icon: Trophy, label: t('sidebar.challenges', 'Challenges'), path: '/challenges' },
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

  return (
    <aside className={cn('w-64 flex-shrink-0 hidden lg:block sticky top-20 h-[calc(100vh-5rem)] overflow-y-auto', className)}>
      <nav className="space-y-1.5 pr-4">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-4 py-2.5 rounded-2xl font-medium transition-all duration-200 group',
                isActive
                  ? 'bg-eco-100/90 text-eco-800 dark:bg-eco-950/70 dark:text-eco-300 font-semibold shadow-xs'
                  : 'text-slate-600 hover:bg-eco-50/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-[#15231b] dark:hover:text-slate-200'
              )
            }
          >
            <item.icon className="w-5 h-5 shrink-0" />
            <span className="text-sm flex-1">{item.label}</span>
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
      
      <div className="mt-7 pr-4">
        <button 
          onClick={() => setActionModalOpen(true)}
          className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-eco-600 to-eco-700 hover:from-eco-700 hover:to-eco-800 text-white font-medium py-3 rounded-2xl shadow-sm shadow-eco-900/15 hover:shadow-md transition-all active:scale-[0.98] mb-3 cursor-pointer"
        >
          <Plus className="w-5 h-5" />
          <span className="text-sm font-semibold">{t('sidebar.record_action', 'Record Action')}</span>
        </button>

        <button 
          onClick={() => setReportModalOpen(true)}
          className="w-full flex items-center justify-center gap-2 bg-white dark:bg-[#131f18] hover:bg-[#f6f8f4] dark:hover:bg-[#192b21] text-slate-700 dark:text-slate-200 border border-[#e2e6de] dark:border-[#223528] font-medium py-3 rounded-2xl shadow-xs transition-all active:scale-[0.98] mb-6 cursor-pointer"
        >
          <AlertTriangle className="w-4 h-4 text-amber-500" />
          <span className="text-sm font-medium">{t('sidebar.report_issue', 'Report Issue')}</span>
        </button>

        <div className="bg-gradient-to-br from-eco-700 to-eco-900 rounded-3xl p-5 text-white shadow-md relative overflow-hidden">
          <div className="absolute top-0 right-0 -mt-2 -mr-2 w-16 h-16 bg-white/10 rounded-full blur-xl"></div>
          <h4 className="font-semibold text-sm mb-1">{t('sidebar.impact_title', 'Your Impact Matters')}</h4>
          <p className="text-eco-100/90 text-xs mb-3 leading-relaxed">{t('sidebar.impact_desc', 'Every small action contributes to a greener planet.')}</p>
          <Link to="/impact" className="w-full block text-center bg-white/15 hover:bg-white/25 transition-colors text-white text-xs font-semibold py-2 rounded-xl">
            {t('sidebar.view_stats', 'View My Stats')}
          </Link>
        </div>
      </div>
    </aside>
  );
};

