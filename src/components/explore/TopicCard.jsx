import { ArrowRight } from 'lucide-react';
import { Card } from '../ui/Card';
import { useAppContext } from '../../context/AppContext';

export const TopicCard = ({ topic }) => {
  const { addNotification } = useAppContext();

  return (
    <Card 
      className="overflow-hidden group cursor-pointer p-0 md:p-0 relative h-48 border-0"
      onClick={() => addNotification(`Exploring ${topic.name}... (Demo)`)}
    >
      <img src={topic.image} alt={topic.name} className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
      <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/40 to-transparent"></div>
      
      <div className="absolute inset-0 p-4 flex flex-col justify-end">
        <h3 className="text-xl font-bold text-white mb-1 group-hover:text-eco-400 transition-colors">{topic.name}</h3>
        <p className="text-slate-200 text-sm line-clamp-2 mb-3">{topic.description}</p>
        
        <div className="flex items-center justify-between mt-auto">
          <span className="text-xs font-medium text-slate-300 bg-white/20 backdrop-blur-md px-2 py-1 rounded-full">
            {topic.postCount.toLocaleString()} posts
          </span>
          <div className="w-8 h-8 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center text-white group-hover:bg-eco-500 transition-colors">
            <ArrowRight className="w-4 h-4" />
          </div>
        </div>
      </div>
    </Card>
  );
};
