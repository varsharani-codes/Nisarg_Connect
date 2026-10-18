import { useNavigate } from 'react-router-dom';
import { INITIAL_TOPICS } from '../data/mockData';
import { TopicCard } from '../components/explore/TopicCard';
import { Compass, TrendingUp } from 'lucide-react';
import { useAppContext } from '../context/AppContext';

export const Explore = () => {
  const { setSearchQuery, setSelectedCategory } = useAppContext();
  const navigate = useNavigate();

  const handleTagClick = (tag) => {
    const query = tag.replace(/^#/, '');
    setSelectedCategory('All');
    setSearchQuery(query);
    navigate('/');
  };

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8">
      <div>
        <h2 className="text-2xl font-bold mb-2 flex items-center gap-2 text-slate-900 dark:text-white">
          <Compass className="w-6 h-6 text-eco-600" />
          Explore Topics
        </h2>
        <p className="text-slate-500 dark:text-slate-400">Discover what the community is talking about.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
        {INITIAL_TOPICS.map(topic => (
          <TopicCard key={topic.id} topic={topic} />
        ))}
      </div>

      <div className="mt-12">
        <h3 className="text-xl font-bold mb-4 flex items-center gap-2 text-slate-900 dark:text-white">
          <TrendingUp className="w-5 h-5 text-amber-500" />
          Trending Now
        </h3>
        <div className="flex flex-wrap gap-2">
          {['#ClimateAction', '#ZeroWaste', '#SaveTheOceans', '#SolarPower', '#Upcycling', '#GoGreen'].map(tag => (
            <button
              key={tag}
              type="button"
              onClick={() => handleTagClick(tag)}
              className="px-4 py-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium text-sm cursor-pointer hover:bg-eco-100 dark:hover:bg-eco-900/50 hover:text-eco-700 dark:hover:text-eco-400 transition-colors"
            >
              {tag}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
