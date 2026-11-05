import { useState, useMemo } from 'react';
import { Target, Award, ArrowRight, CheckCircle2, ShieldCheck, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAppContext } from '../../context/AppContext';
import { generatePulseMissions } from '../../services/pulseService';

export const PulseMissionsCard = ({ pulseData }) => {
  const {
    issues,
    recordAction,
    completeChallenge,
    challenges,
    isAuthenticated,
  } = useAppContext();

  const [completedMissionIds, setCompletedMissionIds] = useState(() => {
    try {
      const saved = localStorage.getItem('eco_pulse_completed_missions');
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch {
      return new Set();
    }
  });

  const [loadingMissionId, setLoadingMissionId] = useState(null);

  // Generate contextual missions based on live readings and community issues
  const missions = useMemo(() => {
    return generatePulseMissions(pulseData, issues);
  }, [pulseData, issues]);

  const handleClaimMission = async (mission) => {
    if (completedMissionIds.has(mission.id)) return;

    setLoadingMissionId(mission.id);
    try {
      // 1. Record the eco action via AppContext (which syncs to Supabase if authed)
      await recordAction({
        id: mission.actionId || `pulse-act-${mission.id}`,
        actionId: mission.actionId || `pulse-act-${mission.id}`,
        title: mission.title,
        points: mission.points,
      });

      // 2. If matching challenge exists, advance or complete it
      const matchingChallenge = challenges?.find(c => 
        c.title?.toLowerCase().includes(mission.category?.toLowerCase()) ||
        c.id === mission.challengeId
      );
      if (matchingChallenge && !matchingChallenge.isCompleted) {
        completeChallenge(matchingChallenge.id);
      }

      // 3. Mark mission as completed idempotently
      setCompletedMissionIds(prev => {
        const next = new Set(prev);
        next.add(mission.id);
        try {
          localStorage.setItem('eco_pulse_completed_missions', JSON.stringify(Array.from(next)));
        } catch (e) {
          console.warn('Could not persist completed missions', e);
        }
        return next;
      });
    } catch (err) {
      console.error('Failed to claim mission action:', err);
    } finally {
      setLoadingMissionId(null);
    }
  };

  return (
    <div className="bg-white dark:bg-[#121c16] rounded-3xl p-6 border border-[#e6e9e1] dark:border-[#223328] shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-purple-100 dark:bg-purple-950/80 text-purple-700 dark:text-purple-400 flex items-center justify-center">
            <Target className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Pulse-to-Action Missions
            </h2>
            <span className="text-[11px] text-slate-400">
              Community initiatives triggered by observed environmental conditions
            </span>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-900/60 self-start sm:self-auto">
          <Sparkles className="w-3.5 h-3.5 text-purple-500" />
          {missions.length} Available Missions
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        {missions.map((m) => {
          const isDone = completedMissionIds.has(m.id);
          const isLoading = loadingMissionId === m.id;

          return (
            <div
              key={m.id}
              className={`p-4 rounded-2xl border transition-all flex flex-col justify-between ${
                isDone
                  ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/60'
                  : 'bg-slate-50 dark:bg-[#16241c] border-slate-200/80 dark:border-[#223528]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-white dark:bg-[#1a2d21] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800">
                    {m.category}
                  </span>
                  <span className="text-xs font-black text-eco-600 dark:text-eco-400 flex items-center gap-1">
                    <Award className="w-3.5 h-3.5" />
                    +{m.points} pts
                  </span>
                </div>

                <h3 className="font-bold text-slate-900 dark:text-white text-sm mb-1">
                  {m.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-3">
                  {m.description}
                </p>
              </div>

              <div>
                <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between gap-2">
                  <span className="text-[10px] text-slate-400 italic">
                    Reason: {m.reason}
                  </span>

                  <button
                    onClick={() => handleClaimMission(m)}
                    disabled={isDone || isLoading}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer ${
                      isDone
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300 cursor-default'
                        : 'bg-eco-600 hover:bg-eco-700 active:scale-95 text-white'
                    }`}
                  >
                    {isDone ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Completed</span>
                      </>
                    ) : isLoading ? (
                      <span>Recording...</span>
                    ) : (
                      <>
                        <span>Record Action</span>
                        <ArrowRight className="w-3 h-3" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Transparent Persistence Note */}
      <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-[#f0f2eb] dark:border-[#1d2d22] gap-2">
        <div className="flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-eco-600 dark:text-eco-400" />
          <span>
            {isAuthenticated
              ? 'Points permanently synchronized to your Supabase account profiles.'
              : 'Guest Mode: points stored locally in browser state. Sign in to permanently save your impact.'}
          </span>
        </div>

        <Link
          to="/challenges"
          className="font-semibold text-eco-600 dark:text-eco-400 hover:underline flex items-center gap-1"
        >
          <span>Explore All 5 Challenges</span>
          <ArrowRight className="w-3 h-3" />
        </Link>
      </div>
    </div>
  );
};
