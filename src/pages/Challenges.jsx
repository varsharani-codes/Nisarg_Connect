import { useState, useMemo } from 'react';
import { Trophy, CheckCircle2 } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { ChallengeCard } from '../components/challenges/ChallengeCard';
import { PageHeader } from '../components/ui/PageHeader';

export const Challenges = () => {
  const { challenges = [], ecoPoints = 0 } = useAppContext();
  const [filterTab, setFilterTab] = useState('all'); // 'all' | 'active' | 'daily' | 'weekly' | 'completed'

  const completedCount = useMemo(() => {
    return challenges.filter(c => c.isCompleted).length;
  }, [challenges]);

  const activeCount = useMemo(() => {
    return challenges.filter(c => (c.isJoined || c.progress > 0) && !c.isCompleted).length;
  }, [challenges]);

  const filteredChallenges = useMemo(() => {
    if (filterTab === 'active') {
      return challenges.filter(c => (c.isJoined || c.progress > 0) && !c.isCompleted);
    }
    if (filterTab === 'completed') {
      return challenges.filter(c => c.isCompleted);
    }
    if (filterTab === 'daily') {
      return challenges.filter(c => (c.duration || '').toLowerCase().includes('day') || (c.difficulty || '').toLowerCase() === 'easy');
    }
    if (filterTab === 'weekly') {
      return challenges.filter(c => (c.duration || '').toLowerCase().includes('week') || (c.difficulty || '').toLowerCase() !== 'easy');
    }
    return challenges;
  }, [challenges, filterTab]);

  return (
    <div className="animate-in fade-in slide-in-from-bottom-3 duration-500 space-y-6 pb-12">
      <PageHeader
        category="Habit Formation & Self-Reported Goals"
        title="Eco Challenges"
        icon={Trophy}
        description="Build daily sustainable habits and track self-reported eco goals. Note: Authoritative Eco Points are awarded exclusively through verified Environmental Actions."
        actions={
          <div className="bg-white dark:bg-[#18271e] p-3 rounded-2xl border border-slate-200 dark:border-[#263c2e] shadow-xs flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950/80 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                Verified Eco Points
              </span>
              <span className="text-lg font-extrabold text-slate-900 dark:text-white leading-none">
                {ecoPoints ?? 0} <span className="text-xs font-normal text-slate-400">pts</span>
              </span>
            </div>
          </div>
        }
      />

      {/* Self-Reported Habit Notice Banner */}
      <div className="bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-900/60 rounded-2xl p-3.5 px-4 flex items-start gap-3 text-xs text-emerald-900 dark:text-emerald-200">
        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold">Self-Reported Habit Tracking: </span>
          <span>
            Challenges encourage healthy environmental routines. Progress and completion are self-reported by design and do not directly award or inflate authoritative Eco Points. To earn verified Eco Points, log activities through the Record Action flow.
          </span>
        </div>
      </div>

      {/* Segmented Filter Pills */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center bg-slate-100 dark:bg-[#18271e] p-1 rounded-2xl border border-slate-200 dark:border-[#263c2e] text-xs font-semibold overflow-x-auto max-w-full no-scrollbar">
          {[
            { id: 'all', label: `All (${challenges.length})` },
            { id: 'active', label: `In Progress (${activeCount})` },
            { id: 'daily', label: 'Daily Habits' },
            { id: 'weekly', label: 'Weekly Goals' },
            { id: 'completed', label: `Completed (${completedCount})` },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setFilterTab(tab.id)}
              className={`px-3 py-1.5 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                filterTab === tab.id
                  ? 'bg-white dark:bg-[#101712] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          <span>{completedCount} of {challenges.length} completed</span>
        </div>
      </div>

      {/* Challenges List */}
      {filteredChallenges.length === 0 ? (
        <div className="py-12 text-center rounded-3xl bg-slate-50 dark:bg-[#142018] border border-dashed border-slate-200 dark:border-slate-800 p-6">
          <Trophy className="w-10 h-10 text-slate-400 mx-auto mb-3 opacity-60" />
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200 mb-1">
            No challenges in this view
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mb-4">
            {filterTab === 'completed'
              ? 'You have not completed any challenges yet. Start with a daily habit to earn your first points!'
              : filterTab === 'active'
              ? 'You have no active challenges in progress. Join a challenge below to start tracking your habit!'
              : 'Try selecting a different filter category to find available challenges.'}
          </p>
          <button
            onClick={() => setFilterTab('all')}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-eco-600 hover:bg-eco-700 text-white transition-colors cursor-pointer"
          >
            Show All Challenges
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredChallenges.map(challenge => (
            <ChallengeCard key={challenge.id} challenge={challenge} />
          ))}
        </div>
      )}
    </div>
  );
};
