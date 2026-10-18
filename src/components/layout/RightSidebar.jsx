import { Card } from '../ui/Card';
import { Avatar } from '../ui/Avatar';
import { LEADERBOARD_DATA, INITIAL_CAMPAIGNS } from '../../data/mockData';
import { TrendingUp, Award, Leaf } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAppContext } from '../../context/AppContext';

export const RightSidebar = () => {
  const { addNotification } = useAppContext();
  const trendingCampaigns = INITIAL_CAMPAIGNS.slice(0, 2);

  return (
    <aside className="w-80 hidden xl:block flex-shrink-0 sticky top-20 h-[calc(100vh-5rem)] overflow-y-auto space-y-5 pb-6">
      
      {/* Fact Card */}
      <Card className="bg-gradient-to-br from-earth-50 via-[#fdfaf5] to-earth-100/50 dark:from-[#241912] dark:to-[#131e17] border-earth-200/80 dark:border-earth-900/50 rounded-3xl p-5 shadow-xs">
        <div className="flex items-start gap-3.5">
          <div className="p-2.5 bg-earth-200/80 dark:bg-[#38261b] rounded-2xl text-earth-800 dark:text-earth-200 shrink-0 shadow-2xs">
            <Leaf className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-semibold text-earth-900 dark:text-earth-100 mb-1 text-sm tracking-tight">Did you know?</h4>
            <p className="text-xs text-earth-800/90 dark:text-earth-300 leading-relaxed">
              Recycling one aluminum can saves enough energy to power a laptop for several hours.
            </p>
          </div>
        </div>
      </Card>

      {/* Leaderboard */}
      <Card className="rounded-3xl p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-sm flex items-center gap-2 text-slate-900 dark:text-white">
            <Award className="w-4 h-4 text-amber-500" />
            Eco Leaderboard
          </h3>
          <Link to="/explore" className="text-xs text-eco-700 dark:text-eco-400 font-medium hover:underline">See all</Link>
        </div>
        <div className="space-y-3.5">
          {LEADERBOARD_DATA.map((itemUser, index) => (
            <div key={itemUser.id} className="flex items-center justify-between py-0.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className={`text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                  index === 0 ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' :
                  index === 1 ? 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-300' :
                  index === 2 ? 'bg-amber-900/10 text-amber-900 dark:bg-amber-900/30 dark:text-amber-200' :
                  'text-slate-400'
                }`}>
                  {index + 1}
                </span>
                <Avatar src={itemUser.avatar} alt={itemUser.name} size="sm" />
                <span className="text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 truncate">{itemUser.name}</span>
              </div>
              <span className="text-[11px] font-semibold text-eco-700 dark:text-eco-300 bg-eco-50 dark:bg-eco-950/70 border border-eco-200/70 dark:border-eco-900/60 px-2 py-0.5 rounded-full shrink-0">
                {itemUser.points} pts
              </span>
            </div>
          ))}
        </div>
      </Card>

      {/* Trending Campaigns */}
      <Card className="rounded-3xl p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-sm flex items-center gap-2 text-slate-900 dark:text-white">
            <TrendingUp className="w-4 h-4 text-eco-600 dark:text-eco-400" />
            Trending Campaigns
          </h3>
        </div>
        <div className="space-y-3.5">
          {trendingCampaigns.map(campaign => (
            <Link to="/campaigns" key={campaign.id} className="group cursor-pointer block p-2 -mx-2 rounded-2xl hover:bg-eco-50/60 dark:hover:bg-[#18271e] transition-colors">
              <h4 className="text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 group-hover:text-eco-700 dark:group-hover:text-eco-300 transition-colors line-clamp-1">
                {campaign.title}
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {(campaign.participants / 1000).toFixed(1)}k participants
              </p>
            </Link>
          ))}
        </div>
      </Card>
      
      {/* Footer links */}
      <div className="text-[11px] text-slate-400 dark:text-slate-500 text-center px-4 leading-relaxed">
        <p className="font-medium text-slate-500 dark:text-slate-400">NisargConnect — Connect. Care. Create Change.</p>
        <p className="mt-0.5">Built for environmental awareness & collective action.</p>
        <div className="flex justify-center gap-3 mt-2 text-slate-400 dark:text-slate-500">
          <button 
            type="button" 
            onClick={() => addNotification('Privacy: NisargConnect respects your privacy and stores only essential preferences.')} 
            className="hover:text-eco-600 dark:hover:text-eco-400 transition-colors cursor-pointer"
          >
            Privacy
          </button>
          <span>•</span>
          <button 
            type="button" 
            onClick={() => addNotification('Terms: NisargConnect is dedicated to community collaboration for a greener tomorrow.')} 
            className="hover:text-eco-600 dark:hover:text-eco-400 transition-colors cursor-pointer"
          >
            Terms
          </button>
          <span>•</span>
          <button 
            type="button" 
            onClick={() => addNotification('Cookies: Used exclusively for theme and language preference retention.')} 
            className="hover:text-eco-600 dark:hover:text-eco-400 transition-colors cursor-pointer"
          >
            Cookies
          </button>
        </div>
      </div>
    </aside>
  );
};
