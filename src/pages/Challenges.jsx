import { Trophy } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { ChallengeCard } from '../components/challenges/ChallengeCard';

export const Challenges = () => {
  const { challenges, user } = useAppContext();

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold mb-2 flex items-center gap-2 text-slate-900 dark:text-white">
            <Trophy className="w-6 h-6 text-eco-600" />
            Eco Challenges
          </h2>
          <p className="text-slate-500 dark:text-slate-400">Complete challenges to build habits and earn Eco Points.</p>
        </div>
        
        <div className="bg-white/70 backdrop-blur-md border border-white/20 shadow-sm dark:bg-slate-900/70 dark:border-slate-800/50 px-4 py-3 rounded-xl flex items-center gap-3">
          <div className="p-2 bg-eco-100 dark:bg-eco-900/50 rounded-lg">
            <Trophy className="w-5 h-5 text-eco-600 dark:text-eco-400" />
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium uppercase tracking-wider">Your Points</p>
            <p className="text-xl font-bold text-slate-900 dark:text-white leading-none mt-0.5">{user?.ecoPoints ?? 0}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {challenges.map(challenge => (
          <ChallengeCard key={challenge.id} challenge={challenge} />
        ))}
      </div>
    </div>
  );
};
