import { Compass, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { INITIAL_TOPICS } from '../../data/mockData';
import { useAppContext } from '../../context/AppContext';

export const TrendingCarousel = () => {
  const { campaigns } = useAppContext();
  
  // Use first 3 topics for trending
  const trendingTopics = INITIAL_TOPICS.slice(0, 3);
  const topCampaigns = campaigns.slice(0, 2);

  return (
    <div className="mb-10 animate-in slide-in-from-bottom-6 duration-700">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
          <Compass className="w-5 h-5 text-eco-500" />
          Trending Now
        </h3>
        <Link to="/explore" className="text-sm font-medium text-eco-600 dark:text-eco-400 hover:underline flex items-center">
          Explore All <ArrowUpRight className="w-4 h-4 ml-1" />
        </Link>
      </div>

      <div 
        className="flex gap-4 overflow-x-auto pb-4 snap-x"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {/* Trending Tags/Topics */}
        {trendingTopics.map(topic => (
          <div key={topic.id} className="snap-start shrink-0 w-64 group cursor-pointer relative rounded-2xl overflow-hidden h-36">
            <img src={topic.image} alt={topic.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/40 to-transparent"></div>
            <div className="absolute bottom-4 left-4 right-4">
              <Badge variant="eco" className="mb-2 bg-eco-500/20 text-eco-200 border-eco-500/30 backdrop-blur-md">
                Trending
              </Badge>
              <h4 className="font-bold text-white text-sm leading-tight">{topic.name}</h4>
            </div>
          </div>
        ))}

        {/* Active Campaign highlight */}
        {topCampaigns.map(campaign => (
          <Card key={campaign.id} className="snap-start shrink-0 w-72 p-4 border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-earth-50 to-white dark:from-earth-900/20 dark:to-slate-900 shadow-sm flex flex-col justify-between h-36">
            <div>
              <div className="flex justify-between items-start mb-2">
                <Badge className="bg-earth-100 text-earth-700 dark:bg-earth-900/50 dark:text-earth-300">Campaign</Badge>
                <span className="text-xs font-bold text-slate-900 dark:text-white">{campaign.participants.toLocaleString()} joined</span>
              </div>
              <h4 className="font-bold text-slate-900 dark:text-white mb-1 line-clamp-1">{campaign.title}</h4>
              <p className="text-xs text-slate-500 line-clamp-2">{campaign.description}</p>
            </div>
            <Link to="/campaigns" className="text-sm font-medium text-earth-600 dark:text-earth-400 hover:underline block mt-2">
              View Campaign &rarr;
            </Link>
          </Card>
        ))}
      </div>
    </div>
  );
};
