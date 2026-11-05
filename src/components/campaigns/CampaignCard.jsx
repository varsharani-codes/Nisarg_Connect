import { Users, CheckCircle2, Target } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { useAppContext } from '../../context/AppContext';

export const CampaignCard = ({ campaign }) => {
  const { joinCampaign, leaveCampaign } = useAppContext();
  const progressPercent = Math.min(100, Math.round((campaign.participants / campaign.goal) * 100));

  return (
    <Card className="overflow-hidden p-0 border border-[#e2e6de] dark:border-[#223528] rounded-3xl group flex flex-col justify-between shadow-xs hover:shadow-md transition-all duration-300 bg-white dark:bg-[#121c16]">
      <div>
        {/* Cover Image & Category Pill */}
        <div className="h-44 w-full relative overflow-hidden bg-slate-100 dark:bg-slate-800">
          <img
            src={campaign.image}
            alt={campaign.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent" />
          
          <div className="absolute top-3 left-3 flex items-center gap-1.5">
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-white/90 dark:bg-slate-900/90 text-slate-900 dark:text-white backdrop-blur-md shadow-xs border border-white/20">
              {campaign.category || 'Environmental Action'}
            </span>
            {campaign.isJoined && (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500 text-white shadow-xs">
                Active Member
              </span>
            )}
          </div>

          <div className="absolute bottom-3.5 left-4 right-4">
            <h3 className="text-lg font-bold text-white tracking-tight leading-snug line-clamp-1">
              {campaign.title}
            </h3>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-5">
          <p className="text-slate-600 dark:text-slate-300 text-xs sm:text-sm mb-4 line-clamp-2 leading-relaxed">
            {campaign.description}
          </p>

          {/* Progress Bar & Stats */}
          <div className="space-y-1.5 mb-5 p-3 rounded-2xl bg-slate-50 dark:bg-[#18271e] border border-slate-100 dark:border-[#223528]">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-eco-600 dark:text-eco-400" />
                {campaign.participants.toLocaleString()} / {campaign.goal.toLocaleString()}
              </span>
              <span className="text-eco-700 dark:text-eco-400 font-bold">
                {progressPercent}% Goal
              </span>
            </div>
            
            <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-2 overflow-hidden" role="progressbar" aria-valuenow={progressPercent} aria-valuemin="0" aria-valuemax="100">
              <div
                className="bg-gradient-to-r from-eco-500 to-eco-600 h-2 rounded-full transition-all duration-700 ease-out"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Action Footer */}
      <div className="px-5 pb-5 pt-0">
        {campaign.isJoined ? (
          <div className="flex items-center gap-2 w-full">
            <Button
              variant="secondary"
              className="flex-1 gap-2 rounded-xl text-xs sm:text-sm font-semibold h-11 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 cursor-default"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Joined Movement</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => leaveCampaign(campaign.id)}
              className="h-11 px-3.5 rounded-xl text-xs font-semibold text-slate-500 hover:text-rose-600 hover:border-rose-300 dark:hover:border-rose-900 transition-colors cursor-pointer"
              title="Leave campaign"
              aria-label={`Leave ${campaign.title}`}
            >
              Leave
            </Button>
          </div>
        ) : (
          <Button
            variant="primary"
            className="w-full gap-2 rounded-xl text-xs sm:text-sm font-semibold h-11 cursor-pointer"
            onClick={() => joinCampaign(campaign.id)}
          >
            <Target className="w-4 h-4" />
            <span>Join Campaign</span>
          </Button>
        )}
      </div>
    </Card>
  );
};
