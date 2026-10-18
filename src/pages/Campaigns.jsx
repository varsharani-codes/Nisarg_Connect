import { Target } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { CampaignCard } from '../components/campaigns/CampaignCard';

export const Campaigns = () => {
  const { campaigns } = useAppContext();

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8">
      <div>
        <h2 className="text-2xl font-bold mb-2 flex items-center gap-2 text-slate-900 dark:text-white">
          <Target className="w-6 h-6 text-eco-600" />
          Active Campaigns
        </h2>
        <p className="text-slate-500 dark:text-slate-400">Join global movements and make a real difference together.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
        {campaigns.map(campaign => (
          <CampaignCard key={campaign.id} campaign={campaign} />
        ))}
      </div>
    </div>
  );
};
