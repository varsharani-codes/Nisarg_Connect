import { ArrowRight, Check } from 'lucide-react';
import { Card } from '../ui/Card';

export const TopicCard = ({ topic, count, isSelected = false, onSelect }) => {
  const handleClick = () => {
    if (onSelect) {
      onSelect(topic);
    }
  };

  const displayCount = typeof count === 'number' ? count : (topic.postCount || 0);

  return (
    <Card 
      className={`overflow-hidden group cursor-pointer p-0 md:p-0 relative h-44 rounded-3xl border transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-eco-500 ${
        isSelected 
          ? 'border-eco-500 ring-2 ring-eco-500 shadow-md' 
          : 'border-slate-200 dark:border-slate-800 hover:border-eco-400 dark:hover:border-eco-600'
      }`}
      onClick={handleClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleClick();
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`Filter by topic ${topic.name}`}
      aria-pressed={isSelected}
    >
      <img 
        src={topic.image} 
        alt={topic.name} 
        className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" 
      />
      <div className={`absolute inset-0 transition-opacity duration-300 ${
        isSelected 
          ? 'bg-gradient-to-t from-eco-950/95 via-slate-900/60 to-eco-900/20' 
          : 'bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent'
      }`} />
      
      <div className="absolute inset-0 p-4 sm:p-5 flex flex-col justify-end text-white">
        {isSelected && (
          <div className="absolute top-3 right-3 flex items-center gap-1 bg-eco-500 text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full shadow-xs">
            <Check className="w-3 h-3" />
            <span>Active Filter</span>
          </div>
        )}

        <h3 className="text-base sm:text-lg font-bold mb-1 group-hover:text-eco-400 transition-colors line-clamp-1">
          {topic.name}
        </h3>
        <p className="text-slate-200/90 text-xs line-clamp-2 mb-3">
          {topic.description}
        </p>
        
        <div className="flex items-center justify-between mt-auto">
          <span className="text-xs font-semibold text-slate-100 bg-white/20 dark:bg-black/40 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/20">
            {displayCount} {displayCount === 1 ? 'item' : 'items'}
          </span>
          <div className={`w-7 h-7 rounded-full backdrop-blur-md flex items-center justify-center transition-all ${
            isSelected 
              ? 'bg-eco-500 text-white scale-110' 
              : 'bg-white/20 text-white group-hover:bg-eco-500 group-hover:scale-105'
          }`}>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </div>
      </div>
    </Card>
  );
};
