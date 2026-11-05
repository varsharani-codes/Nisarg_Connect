import { Users, Target, CheckCircle2 } from 'lucide-react';
import { Card } from '../ui/Card';
import { useAppContext } from '../../context/AppContext';

export const ImpactSummary = () => {
  const { ecoActions = [], challenges = [] } = useAppContext();

  const totalActions = 3421 + (ecoActions.length || 0);
  const activeUsers = 8942;
  const completedChallenges = challenges.filter(c => c.isCompleted || c.completed).length || 0;

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4 mb-8">
      <Card className="p-4 sm:p-5 flex items-center gap-3.5 rounded-3xl border border-[#e2e6de] dark:border-[#223528] bg-white dark:bg-[#121c16] shadow-xs hover:shadow-md transition-all">
        <div className="w-11 h-11 rounded-2xl bg-eco-50 dark:bg-eco-950/80 flex items-center justify-center shrink-0 text-eco-700 dark:text-eco-400 border border-eco-200 dark:border-eco-900/60 shadow-2xs">
          <CheckCircle2 className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <p className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white leading-tight truncate">
            {totalActions.toLocaleString()}
          </p>
          <p className="text-[10px] sm:text-[11px] font-semibold text-slate-400 uppercase tracking-wider mt-0.5 truncate">
            Actions Logged
          </p>
        </div>
      </Card>

      <Card className="p-4 sm:p-5 flex items-center gap-3.5 rounded-3xl border border-[#e2e6de] dark:border-[#223528] bg-white dark:bg-[#121c16] shadow-xs hover:shadow-md transition-all">
        <div className="w-11 h-11 rounded-2xl bg-blue-50 dark:bg-blue-950/80 flex items-center justify-center shrink-0 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-900/60 shadow-2xs">
          <Users className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <p className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white leading-tight truncate">
            {activeUsers.toLocaleString()}
          </p>
          <p className="text-[10px] sm:text-[11px] font-semibold text-slate-400 uppercase tracking-wider mt-0.5 truncate">
            Active Citizens
          </p>
        </div>
      </Card>

      <Card className="p-4 sm:p-5 items-center gap-3.5 rounded-3xl border border-[#e2e6de] dark:border-[#223528] bg-white dark:bg-[#121c16] shadow-xs hover:shadow-md transition-all hidden md:flex col-span-2 md:col-span-1">
        <div className="w-11 h-11 rounded-2xl bg-amber-50 dark:bg-amber-950/80 flex items-center justify-center shrink-0 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-900/60 shadow-2xs">
          <Target className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <p className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white leading-tight truncate">
            {completedChallenges}
          </p>
          <p className="text-[10px] sm:text-[11px] font-semibold text-slate-400 uppercase tracking-wider mt-0.5 truncate">
            Goals Reached
          </p>
        </div>
      </Card>
    </div>
  );
};
