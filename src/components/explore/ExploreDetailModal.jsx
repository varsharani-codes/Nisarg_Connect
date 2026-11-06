import { X, MapPin, Calendar, Tag, Bookmark } from 'lucide-react';
import { formatTimeAgo } from '../../utils/formatTime';
import { useAppContext } from '../../context/AppContext';

export const ExploreDetailModal = ({ isOpen, onClose, item }) => {
  const { savedPostIds, toggleSavePost } = useAppContext();
  if (!isOpen || !item) return null;

  const isPost = item.type === 'post' || (!item.type && (item.content !== undefined || item.author !== undefined));
  const title = isPost ? (item.category || 'Community Discussion') : (item.category || 'Environmental Report');
  const dateStr = item.createdAt || item.created_at;
  const imageUrl = item.image || item.image_url;
  const authorName = isPost 
    ? (item.author?.name || 'Eco Member') 
    : (item.reporter_name || 'Community Member');
  const authorHandle = isPost ? (item.author?.username || '@member') : null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="explore-detail-title"
    >
      <div 
        className="bg-white dark:bg-[#121c16] w-full max-w-xl rounded-3xl overflow-hidden border border-[#e2e6de] dark:border-[#223528] shadow-2xl animate-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 truncate">
            <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-eco-100 dark:bg-eco-950/80 text-eco-800 dark:text-eco-300 border border-eco-200 dark:border-eco-900/60">
              {isPost ? 'Community Post' : 'Field Report'}
            </span>
            {(item.isLocalSeed || item.isDemo || (typeof item.id === 'string' && item.id.startsWith('p'))) ? (
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                Demo Fixture
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                Verified Record
              </span>
            )}
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
              {title}
            </span>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content Scrollable Area */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
          {/* Author/Reporter info */}
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800/80">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-eco-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
                {authorName.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                  {authorName}
                </p>
                {authorHandle && (
                  <p className="text-xs text-slate-400">{authorHandle}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <Calendar className="w-3.5 h-3.5" />
                <span>{formatTimeAgo(dateStr)}</span>
              </div>
              {isPost && item.id && (
                <button
                  type="button"
                  onClick={() => toggleSavePost && toggleSavePost(item.id)}
                  aria-label={savedPostIds?.has(item.id) ? 'Remove saved post' : 'Save post'}
                  title={savedPostIds?.has(item.id) ? 'Remove saved post' : 'Save post'}
                  className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus:outline-none cursor-pointer"
                >
                  <Bookmark
                    className={`w-4 h-4 transition-colors ${
                      savedPostIds?.has(item.id)
                        ? 'fill-eco-600 text-eco-600 dark:fill-eco-400 dark:text-eco-400'
                        : 'text-slate-400 hover:text-eco-600'
                    }`}
                  />
                </button>
              )}
            </div>
          </div>

          {/* Location if report */}
          {!isPost && item.location && (
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-[#18271e] text-xs text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-[#263c2e]">
              <MapPin className="w-4 h-4 text-eco-600 dark:text-eco-400 shrink-0" />
              <span className="font-medium">Observed Location:</span>
              <span className="truncate">{item.location}</span>
            </div>
          )}

          {/* Status if report */}
          {!isPost && item.status && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500">Status:</span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                {item.status}
              </span>
            </div>
          )}

          {/* Image if available */}
          {imageUrl && (
            <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 max-h-72 bg-slate-100 dark:bg-slate-900 flex items-center justify-center">
              <img 
                src={imageUrl} 
                alt={title}
                className="w-full h-full object-cover max-h-72 hover:scale-105 transition-transform duration-300" 
              />
            </div>
          )}

          {/* Main Content Description */}
          <div className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-line">
            {item.content || item.description || 'No detailed description provided.'}
          </div>

          {/* Interactive metadata tags */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span className="flex items-center gap-1">
              <Tag className="w-3.5 h-3.5 text-eco-600" />
              Category: <strong className="text-slate-700 dark:text-slate-300">{item.category || 'General'}</strong>
            </span>
            {isPost && item.likes !== undefined && (
              <span>{item.likes} likes • {item.comments || 0} comments</span>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-50 dark:bg-[#142018] border-t border-slate-100 dark:border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
