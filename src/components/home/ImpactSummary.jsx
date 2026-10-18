import { Users, Target, CheckCircle2 } from 'lucide-react';
import { Card } from '../ui/Card';
import { useAppContext } from '../../context/AppContext';

export const ImpactSummary = () => {
  const { ecoActions, challenges } = useAppContext();

  const totalActions = 3421 + (ecoActions?.length || 0);
  const activeUsers = 8942;
  const completedChallenges = challenges?.filter(c => c.completed)?.length || 0;

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
      <Card className="p-4 flex items-center gap-4 bg-white/60 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">
        <div className="w-12 h-12 rounded-full bg-eco-100 dark:bg-eco-900/50 flex items-center justify-center flex-shrink-0 text-eco-600 dark:text-eco-400">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white leading-tight">{totalActions.toLocaleString()}</p>
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mt-0.5">Today's Actions</p>
        </div>
      </Card>

      <Card className="p-4 flex items-center gap-4 bg-white/60 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">
        <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center flex-shrink-0 text-blue-600 dark:text-blue-400">
          <Users className="w-6 h-6" />
        </div>
        <div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white leading-tight">{activeUsers.toLocaleString()}</p>
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mt-0.5">Active Users</p>
        </div>
      </Card>

      <Card className="p-4 items-center gap-4 bg-white/60 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow hidden md:flex">
        <div className="w-12 h-12 rounded-full bg-amber-100 dark:bg-amber-900/50 flex items-center justify-center flex-shrink-0 text-amber-600 dark:text-amber-400">
          <Target className="w-6 h-6" />
        </div>
        <div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white leading-tight">{completedChallenges}</p>
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mt-0.5">Goals Reached</p>
        </div>
      </Card>
    </div>
  );
};
