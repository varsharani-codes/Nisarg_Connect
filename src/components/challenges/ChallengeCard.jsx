import { CheckCircle, Trophy, Droplets, Ban, TreePine, Bus, Leaf as LeafIcon, Award, Target, Plus } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { useAppContext } from '../../context/AppContext';
import { cn } from '../../utils/cn';

const ICONS = {
  Droplets, Ban, TreePine, Bus, Leaf: LeafIcon
};

export const ChallengeCard = ({ challenge }) => {
  const { joinChallenge, leaveChallenge, progressChallenge, completeChallenge } = useAppContext();
  const Icon = ICONS[challenge.icon] || Trophy;
  const progressRatio = challenge.isCompleted ? 1 : Math.min(1, (challenge.progress || 0) / (challenge.target || 1));
  const progressPercent = Math.round(progressRatio * 100);

  const isJoined = challenge.isJoined || challenge.isCompleted;
  const isInactive = challenge.isActive === false;

  return (
    <Card
      className={cn(
        "border rounded-3xl p-5 sm:p-6 transition-all duration-300 relative overflow-hidden bg-white dark:bg-[#121c16]",
        challenge.isCompleted
          ? "border-emerald-300 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20 shadow-xs"
          : isInactive
          ? "border-slate-200 dark:border-slate-800 opacity-80"
          : "border-[#e2e6de] dark:border-[#223528] hover:border-eco-300 dark:hover:border-eco-800 shadow-xs hover:shadow-md"
      )}
    >
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        {/* Left Side: Icon & Details */}
        <div className="flex items-start gap-4 flex-1 min-w-0">
          <div
            className={cn(
              "w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-colors shadow-2xs",
              challenge.isCompleted
                ? "bg-emerald-500 text-white"
                : isInactive
                ? "bg-slate-100 dark:bg-slate-800 text-slate-400 border border-slate-200 dark:border-slate-700"
                : "bg-eco-50 dark:bg-[#1a2c20] text-eco-700 dark:text-eco-400 border border-eco-200/80 dark:border-eco-900/60"
            )}
          >
            <Icon className="w-6 h-6" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <Badge variant="secondary" className="text-[11px] font-semibold py-0.5 px-2.5">
                {challenge.difficulty}
              </Badge>
              <Badge variant="earth" className="text-[11px] font-semibold py-0.5 px-2.5">
                {challenge.duration}
              </Badge>
              {isInactive && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/80 px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-700">
                  <Ban className="w-3 h-3 text-slate-400" />
                  Inactive
                </span>
              )}
              {isJoined && !challenge.isCompleted && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-eco-700 dark:text-eco-300 bg-eco-100 dark:bg-eco-950/80 px-2 py-0.5 rounded-full">
                  In Progress
                </span>
              )}
              {challenge.isCompleted && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950/80 px-2 py-0.5 rounded-full">
                  <CheckCircle className="w-3 h-3" />
                  Completed (Self-Reported)
                </span>
              )}
            </div>

            <h3 className="font-bold text-base text-slate-900 dark:text-white leading-snug tracking-tight">
              {challenge.title}
            </h3>

            {challenge.description && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                {challenge.description}
              </p>
            )}

            {/* Progress Bar & Counter */}
            <div className="mt-3.5 max-w-sm">
              <div className="flex items-center justify-between text-xs font-semibold mb-1 text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-1">
                  <span>Habit Progress</span>
                  <span className="text-[10px] font-normal text-slate-400 dark:text-slate-500">(Self-Reported)</span>
                </span>
                <span className="text-slate-700 dark:text-slate-300 font-bold">
                  {challenge.isCompleted ? challenge.target : (challenge.progress || 0)} / {challenge.target}
                </span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-eco-600 h-2 rounded-full transition-all duration-700 ease-out"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Points & Actions */}
        <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-3 shrink-0 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800">
          <div className="text-left sm:text-right">
            <span className={cn(
              "inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-bold border",
              challenge.isCompleted
                ? "text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700"
                : "text-eco-800 dark:text-eco-300 bg-eco-100 dark:bg-eco-950/80 border-eco-200 dark:border-eco-900/60"
            )}>
              <Award className="w-3.5 h-3.5 text-eco-600" />
              Habit Goal: {challenge.ecoPoints} pts
            </span>
            <span className="block text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
              {challenge.isCompleted ? "Self-reported goal reached" : "Self-reported • Unverified"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {challenge.isCompleted ? (
              <Button
                size="sm"
                variant="secondary"
                disabled
                className="rounded-xl text-xs font-semibold px-4 py-2 min-h-[38px] text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800 cursor-default"
              >
                <CheckCircle className="w-4 h-4 mr-1 text-emerald-600" />
                Done (Self-Reported)
              </Button>
            ) : isJoined ? (
              <>
                <Button
                  size="sm"
                  variant="primary"
                  className="rounded-xl text-xs font-semibold px-3.5 py-2 min-h-[38px] cursor-pointer"
                  onClick={() => progressChallenge(challenge.id, 1)}
                  title="Log one step towards completing this habit (Self-reported)"
                >
                  <Plus className="w-3.5 h-3.5 mr-1" />
                  <span>{challenge.target === 1 ? 'Complete Action' : 'Log Habit (+1)'}</span>
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => leaveChallenge(challenge.id)}
                  className="rounded-xl text-xs font-medium px-2.5 py-2 min-h-[38px] text-slate-500 hover:text-rose-600 hover:border-rose-300 dark:hover:border-rose-900 transition-colors cursor-pointer"
                  title="Leave challenge"
                  aria-label={`Leave ${challenge.title}`}
                >
                  Leave
                </Button>
              </>
            ) : isInactive ? (
              <Button
                size="sm"
                variant="secondary"
                disabled
                className="rounded-xl text-xs font-semibold px-4 py-2 min-h-[38px] opacity-60 cursor-not-allowed text-slate-400 border-slate-200 dark:border-slate-800"
                title="This challenge is currently inactive and cannot be joined"
              >
                <Ban className="w-3.5 h-3.5 mr-1" />
                <span>Unavailable</span>
              </Button>
            ) : (
              <Button
                size="sm"
                variant="primary"
                className="rounded-xl text-xs font-semibold px-4 py-2 min-h-[38px] cursor-pointer"
                onClick={() => joinChallenge(challenge.id)}
              >
                <Target className="w-3.5 h-3.5 mr-1" />
                <span>Join Challenge</span>
              </Button>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
};
