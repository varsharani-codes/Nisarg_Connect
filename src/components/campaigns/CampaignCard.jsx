import { Users, CheckCircle2 } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { useAppContext } from '../../context/AppContext';

export const CampaignCard = ({ campaign }) => {
  const { joinCampaign } = useAppContext();
  const progressPercent = Math.min(100, Math.round((campaign.participants / campaign.goal) * 100));

  return (
    <Card className="overflow-hidden p-0 md:p-0 border-none group">
      <div className="h-40 w-full relative overflow-hidden">
        <img src={campaign.image} alt={campaign.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 to-transparent"></div>
        <div className="absolute bottom-4 left-4 right-4">
          <h3 className="text-xl font-bold text-white mb-1">{campaign.title}</h3>
        </div>
      </div>
      
      <div className="p-5">
        <p className="text-slate-600 dark:text-slate-300 text-sm mb-4 line-clamp-2">
          {campaign.description}
        </p>
        
        <div className="mb-4">
          <div className="flex justify-between text-xs font-medium mb-1.5">
            <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              {campaign.participants.toLocaleString()} joined
            </span>
            <span className="text-eco-600 dark:text-eco-400">{progressPercent}% of goal</span>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
            <div 
              className="bg-eco-500 h-2 rounded-full transition-all duration-1000 ease-out" 
              style={{ width: `${progressPercent}%` }}
            ></div>
          </div>
        </div>
        
        <Button 
          variant={campaign.isJoined ? 'secondary' : 'primary'} 
          className="w-full gap-2"
          onClick={() => joinCampaign(campaign.id)}
          disabled={campaign.isJoined}
        >
          {campaign.isJoined ? (
            <>
              <CheckCircle2 className="w-4 h-4 text-eco-600" />
              Joined
            </>
          ) : (
            'Join Campaign'
          )}
        </Button>
      </div>
    </Card>
  );
};
