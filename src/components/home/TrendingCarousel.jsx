import { Compass, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { INITIAL_TOPICS } from '../../data/mockData';
import { useAppContext } from '../../context/AppContext';

export const TrendingCarousel = () => {
  const { campaigns = [] } = useAppContext();
  
  // Use first 3 topics for trending
  const trendingTopics = INITIAL_TOPICS.slice(0, 3);
  const topCampaigns = campaigns.slice(0, 2);

  return (
    <div className="mb-8 animate-in slide-in-from-bottom-5 duration-700">
      <div className="flex items-center justify-between mb-3.5">
        <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
          <Compass className="w-4 h-4 text-eco-600 dark:text-eco-400" />
          <span>Trending Discoveries</span>
        </h3>
        <Link to="/explore" className="text-xs font-semibold text-eco-700 dark:text-eco-400 hover:underline flex items-center">
          Explore All <ArrowUpRight className="w-3.5 h-3.5 ml-0.5" />
        </Link>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-2 snap-x no-scrollbar">
        {/* Trending Tags/Topics */}
        {trendingTopics.map(topic => (
          <Link
            key={topic.id}
            to="/explore"
            className="snap-start shrink-0 w-60 group cursor-pointer relative rounded-3xl overflow-hidden h-36 border border-[#e2e6de] dark:border-[#223528] shadow-xs"
          >
            <img
              src={topic.image}
              alt={topic.name}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent" />
            <div className="absolute bottom-3.5 left-4 right-4">
              <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-bold bg-white/20 text-white backdrop-blur-md mb-1.5 border border-white/20">
                Trending Focus
              </span>
              <h4 className="font-bold text-white text-xs sm:text-sm leading-tight line-clamp-1">
                {topic.name}
              </h4>
            </div>
          </Link>
        ))}

        {/* Active Campaign highlight */}
        {topCampaigns.map(campaign => (
          <Card
            key={campaign.id}
            className="snap-start shrink-0 w-64 p-4 rounded-3xl border border-[#e2e6de] dark:border-[#223528] bg-white dark:bg-[#121c16] shadow-xs flex flex-col justify-between h-36"
          >
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <Badge variant="earth" className="text-[10px] font-semibold py-0.5 px-2">
                  Campaign
                </Badge>
                <span className="text-[11px] font-bold text-eco-700 dark:text-eco-400">
                  {campaign.participants.toLocaleString()} joined
                </span>
              </div>
              <h4 className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm mb-1 line-clamp-1">
                {campaign.title}
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                {campaign.description}
              </p>
            </div>
            <Link
              to="/campaigns"
              className="text-xs font-semibold text-eco-700 dark:text-eco-400 hover:underline block mt-2"
            >
              View Campaign &rarr;
            </Link>
          </Card>
        ))}
      </div>
    </div>
  );
};
