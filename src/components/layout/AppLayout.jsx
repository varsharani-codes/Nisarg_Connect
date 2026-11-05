import { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Leaf } from 'lucide-react';
import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';
import { MobileNav } from './MobileNav';
import { MobileDrawer } from './MobileDrawer';
import { RightSidebar } from './RightSidebar';
import { useAppContext } from '../../context/AppContext';
import { EcoActionModal } from '../eco-action/EcoActionModal';
import { ReportIssueModal } from '../report-issue/ReportIssueModal';
import { cn } from '../../utils/cn';

export const AppLayout = () => {
  const { notifications } = useAppContext();
  const location = useLocation();
  const isHome = location.pathname === '/';
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Close drawer automatically on route navigation
  useEffect(() => {
    setIsDrawerOpen(false);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-[#fbfbfa] dark:bg-[#0b130e] text-[#19231c] dark:text-[#e8eee9] font-sans pb-16 lg:pb-0 relative overflow-hidden transition-colors duration-200">
      {/* Soft Nature-inspired Ambient Glows */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-[-8%] left-[-6%] w-[45%] h-[45%] bg-eco-200/20 dark:bg-eco-950/40 rounded-full filter blur-[120px]"></div>
        <div className="absolute top-[25%] right-[-8%] w-[40%] h-[40%] bg-amber-100/25 dark:bg-eco-900/15 rounded-full filter blur-[120px]"></div>
        <div className="absolute bottom-[-10%] left-[15%] w-[45%] h-[45%] bg-teal-100/20 dark:bg-teal-950/20 rounded-full filter blur-[130px]"></div>
      </div>

      <div className="relative z-10 flex flex-col min-h-screen">
        <Navbar 
          onMenuClick={() => setIsDrawerOpen(prev => !prev)} 
          isDrawerOpen={isDrawerOpen} 
        />
        
        <MobileDrawer 
          isOpen={isDrawerOpen} 
          onClose={() => setIsDrawerOpen(false)} 
        />
        
        <main className="max-w-7xl mx-auto px-4 md:px-6 pt-6 flex gap-6 w-full">
          <Sidebar />
          
          <div className={cn(
            "flex-1 min-w-0 w-full pb-10",
            isHome ? "max-w-2xl mx-auto" : "max-w-5xl"
          )}>
            <Outlet />
          </div>
          
          {isHome && <RightSidebar />}
        </main>

        <MobileNav />
        <EcoActionModal />
        <ReportIssueModal />

        {/* Elevated Nature Toast Notifications */}
        <div className="fixed bottom-20 lg:bottom-6 right-4 z-50 flex flex-col gap-2 pointer-events-none">
          {notifications.map(notif => (
            <div 
              key={notif.id} 
              className="pointer-events-auto bg-white/95 dark:bg-[#15231b] border border-[#e2e6de] dark:border-[#223628] shadow-xl shadow-eco-950/5 dark:shadow-black/40 rounded-2xl p-3.5 text-sm font-medium flex items-center gap-2.5 min-w-[260px] max-w-md animate-in slide-in-from-right-4 fade-in duration-200 text-slate-800 dark:text-slate-100"
            >
              <div className="w-6 h-6 rounded-full bg-eco-100 dark:bg-eco-900/60 flex items-center justify-center shrink-0 text-eco-700 dark:text-eco-300">
                <Leaf className="w-3.5 h-3.5" />
              </div>
              <span className="flex-1 text-xs sm:text-sm leading-snug">{notif.message}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

