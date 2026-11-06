import { useState } from 'react';
import { Card } from '../ui/Card';
import { Avatar } from '../ui/Avatar';
import { LEADERBOARD_DATA, INITIAL_CAMPAIGNS } from '../../data/mockData';
import {
  TrendingUp,
  Award,
  Leaf,
  Users,
  Hash,
  ArrowRight,
  CheckCircle2
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAppContext } from '../../context/AppContext';

const SUGGESTED_MEMBERS = [
  {
    id: 'u-aarya',
    name: 'Aarya Shinde',
    username: '@aarya_green',
    bio: '🌳 Urban Reforestation',
    avatar: 'https://ui-avatars.com/api/?name=Aarya&background=059669&color=fff'
  },
  {
    id: 'u-rohan',
    name: 'Rohan Joshi',
    username: '@rohan_saves',
    bio: '⚡ Solar Micro-Grids',
    avatar: 'https://ui-avatars.com/api/?name=Rohan&background=2563eb&color=fff'
  },
  {
    id: 'u-meera',
    name: 'Meera Nair',
    username: '@meera_nature',
    bio: '💧 Pavana River Cleanups',
    avatar: 'https://ui-avatars.com/api/?name=Meera&background=db2777&color=fff'
  },
  {
    id: 'u-sneha',
    name: 'Dr. Sneha Patil',
    username: '@sneha_bio',
    bio: '🌱 Native Biodiversity',
    avatar: 'https://ui-avatars.com/api/?name=Sneha&background=16a34a&color=fff'
  }
];

const TRENDING_HASHTAGS = [
  { tag: '#TreePlantationPune', posts: '1.4k posts', category: 'Forestry' },
  { tag: '#BeatPlasticPollution', posts: '980 posts', category: 'Cleanliness' },
  { tag: '#PavanaRiverCleanup', posts: '620 posts', category: 'Water' },
  { tag: '#SolarEnergyBaner', posts: '450 posts', category: 'Energy' },
  { tag: '#वृक्षसंवर्धन', posts: '390 posts', category: 'Conservation' },
  { tag: '#CleanAirPune', posts: '280 posts', category: 'Telemetry' }
];

export const RightSidebar = () => {
  const {
    user,
    activeUser,
    ecoPoints,
    followingUserIds,
    followUser,
    unfollowUser,
    setSearchQuery,
    addNotification
  } = useAppContext();

  const [togglingFollowId, setTogglingFollowId] = useState(null);

  const currentUser = activeUser || user;
  const trendingCampaigns = INITIAL_CAMPAIGNS.slice(0, 2);

  const handleFollowToggle = async (member) => {
    if (togglingFollowId) return;
    setTogglingFollowId(member.id);

    try {
      const isCurrentlyFollowing = followingUserIds?.has(member.id);
      if (isCurrentlyFollowing) {
        await unfollowUser(member.id);
      } else {
        await followUser(member.id);
      }
    } finally {
      setTogglingFollowId(null);
    }
  };

  const handleHashtagClick = (tag) => {
    setSearchQuery(tag);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    addNotification(`Filtering feed by ${tag}`);
  };

  return (
    <aside className="w-72 xl:w-80 hidden lg:block flex-shrink-0 sticky top-20 h-[calc(100vh-5rem)] overflow-y-auto space-y-4 pb-8 no-scrollbar">
      {/* 1. Current User Mini Profile & Eco Points Widget */}
      {currentUser && (
        <Card className="rounded-3xl p-4 border border-[#e2e6de] dark:border-[#223528] bg-white dark:bg-[#121c16] shadow-xs">
          <div className="flex items-center justify-between">
            <Link
              to={currentUser.id ? `/profile/${currentUser.id}` : '/profile'}
              className="flex items-center gap-3 min-w-0 group hover:opacity-90 transition-opacity"
            >
              <div className="p-0.5 rounded-full bg-gradient-to-tr from-emerald-600 via-eco-400 to-teal-400 shrink-0">
                <div className="p-0.5 rounded-full bg-white dark:bg-[#121c16]">
                  <Avatar
                    src={currentUser.avatar}
                    alt={currentUser.name}
                    size="sm"
                    className="w-10 h-10 rounded-full object-cover"
                  />
                </div>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate group-hover:text-eco-600 dark:group-hover:text-eco-400 transition-colors">
                    {currentUser.name}
                  </span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-eco-600 shrink-0" />
                </div>
                <span className="text-[11px] text-slate-400 truncate block">
                  {currentUser.username || '@user'}
                </span>
              </div>
            </Link>

            <Link
              to="/profile"
              className="text-[11px] font-bold text-eco-600 dark:text-eco-400 hover:underline shrink-0"
            >
              Profile
            </Link>
          </div>

          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
              <Leaf className="w-3.5 h-3.5 text-eco-600 shrink-0" />
              <span>Eco Points:</span>
            </div>
            <span className="font-bold text-xs px-2.5 py-0.5 rounded-full bg-eco-50 dark:bg-eco-950/60 border border-eco-200/60 dark:border-eco-900 text-eco-700 dark:text-eco-300">
              {ecoPoints || 0} pts
            </span>
          </div>
        </Card>
      )}

      {/* 2. Suggested Community Members */}
      <Card className="rounded-3xl p-4.5 border border-[#e2e6de] dark:border-[#223528] bg-white dark:bg-[#121c16] shadow-xs">
        <div className="flex items-center justify-between mb-3.5">
          <h3 className="font-bold text-xs sm:text-sm flex items-center gap-1.5 text-slate-900 dark:text-white">
            <Users className="w-4 h-4 text-eco-600 dark:text-eco-400" />
            <span>Suggested for You</span>
          </h3>
          <Link
            to="/explore"
            className="text-[11px] text-eco-600 dark:text-eco-400 font-semibold hover:underline"
          >
            See all
          </Link>
        </div>

        <div className="space-y-3">
          {SUGGESTED_MEMBERS.map(member => {
            const isFollowing = followingUserIds?.has(member.id);
            const isToggling = togglingFollowId === member.id;

            return (
              <div key={member.id} className="flex items-center justify-between gap-2 py-0.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="p-0.5 rounded-full bg-gradient-to-tr from-emerald-600 via-eco-400 to-teal-400 shrink-0">
                    <div className="p-0.5 rounded-full bg-white dark:bg-[#121c16]">
                      <Avatar
                        src={member.avatar}
                        alt={member.name}
                        size="xs"
                        className="w-8 h-8 rounded-full object-cover"
                      />
                    </div>
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-xs text-slate-900 dark:text-white truncate leading-tight">
                      {member.name}
                    </h4>
                    <p className="text-[10px] text-slate-400 truncate">
                      {member.bio}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleFollowToggle(member)}
                  disabled={isToggling}
                  className={`text-xs font-semibold px-2.5 py-1 rounded-full transition-all shrink-0 cursor-pointer ${isFollowing
                      ? 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-600 hover:border-red-300'
                      : 'bg-eco-600 hover:bg-eco-700 text-white shadow-2xs'
                    }`}
                >
                  {isToggling ? '...' : isFollowing ? 'Following' : 'Follow'}
                </button>
              </div>
            );
          })}
        </div>
      </Card>

      {/* 3. Trending Environmental Hashtags */}
      <Card className="rounded-3xl p-4.5 border border-[#e2e6de] dark:border-[#223528] bg-white dark:bg-[#121c16] shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-xs sm:text-sm flex items-center gap-1.5 text-slate-900 dark:text-white">
            <Hash className="w-4 h-4 text-eco-600 dark:text-eco-400" />
            <span>Trending Eco Topics</span>
          </h3>
          <span className="text-[10px] text-slate-400">Pune Region</span>
        </div>

        <div className="space-y-2">
          {TRENDING_HASHTAGS.map(item => (
            <button
              key={item.tag}
              type="button"
              onClick={() => handleHashtagClick(item.tag)}
              className="w-full text-left p-1.5 -mx-1.5 rounded-xl hover:bg-eco-50/70 dark:hover:bg-[#17241c] transition-colors flex items-center justify-between group cursor-pointer"
            >
              <div className="min-w-0">
                <span className="font-semibold text-xs text-slate-800 dark:text-slate-200 group-hover:text-eco-600 dark:group-hover:text-eco-400 transition-colors block truncate">
                  {item.tag}
                </span>
                <span className="text-[10px] text-slate-400">
                  {item.category} • {item.posts}
                </span>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 group-hover:text-eco-600 group-hover:translate-x-0.5 transition-all shrink-0" />
            </button>
          ))}
        </div>
      </Card>

      {/* 4. Leaderboard */}
      <Card className="rounded-3xl p-4.5 border border-[#e2e6de] dark:border-[#223528] bg-white dark:bg-[#121c16] shadow-xs">
        <div className="flex items-center justify-between mb-3.5">
          <h3 className="font-bold text-xs sm:text-sm flex items-center gap-1.5 text-slate-900 dark:text-white">
            <Award className="w-4 h-4 text-amber-500" />
            <span>Eco Leaderboard</span>
          </h3>
          <Link to="/explore" className="text-[11px] text-eco-600 dark:text-eco-400 font-semibold hover:underline">
            See all
          </Link>
        </div>
        <div className="space-y-2.5">
          {LEADERBOARD_DATA.slice(0, 4).map((itemUser, index) => (
            <div key={itemUser.id} className="flex items-center justify-between py-0.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className={`text-[10px] font-bold w-4.5 h-4.5 rounded-full flex items-center justify-center shrink-0 ${index === 0 ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' :
                    index === 1 ? 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-300' :
                      index === 2 ? 'bg-amber-900/15 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200' :
                        'text-slate-400'
                  }`}>
                  {index + 1}
                </span>
                <Avatar src={itemUser.avatar} alt={itemUser.name} size="xs" className="w-6 h-6 rounded-full" />
                <span className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">{itemUser.name}</span>
              </div>
              <span className="text-[10px] font-semibold text-eco-700 dark:text-eco-300 bg-eco-50 dark:bg-eco-950/70 border border-eco-200/70 dark:border-eco-900/60 px-2 py-0.5 rounded-full shrink-0">
                {itemUser.points} pts
              </span>
            </div>
          ))}
        </div>
      </Card>

      {/* 5. Trending Campaigns */}
      <Card className="rounded-3xl p-4.5 border border-[#e2e6de] dark:border-[#223528] bg-white dark:bg-[#121c16] shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-xs sm:text-sm flex items-center gap-1.5 text-slate-900 dark:text-white">
            <TrendingUp className="w-4 h-4 text-eco-600 dark:text-eco-400" />
            <span>Trending Campaigns</span>
          </h3>
        </div>
        <div className="space-y-2">
          {trendingCampaigns.map(campaign => (
            <Link
              to="/campaigns"
              key={campaign.id}
              className="group cursor-pointer block p-1.5 -mx-1.5 rounded-xl hover:bg-eco-50/70 dark:hover:bg-[#17241c] transition-colors"
            >
              <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200 group-hover:text-eco-600 dark:group-hover:text-eco-400 transition-colors line-clamp-1">
                {campaign.title}
              </h4>
              <p className="text-[10px] text-slate-400 mt-0.5">
                {(campaign.participants / 1000).toFixed(1)}k participants
              </p>
            </Link>
          ))}
        </div>
      </Card>

      {/* 6. Nature Fact Card */}
      <Card className="bg-gradient-to-br from-earth-50 via-[#fdfaf5] to-earth-100/50 dark:from-[#241912] dark:to-[#131e17] border-earth-200/80 dark:border-earth-900/50 rounded-3xl p-4 shadow-xs">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-earth-200/80 dark:bg-[#38261b] rounded-xl text-earth-800 dark:text-earth-200 shrink-0">
            <Leaf className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-semibold text-earth-900 dark:text-earth-100 mb-0.5 text-xs">
              Did you know?
            </h4>
            <p className="text-[11px] text-earth-800/90 dark:text-earth-300 leading-relaxed">
              Recycling one aluminum can saves enough energy to power a laptop for several hours.
            </p>
          </div>
        </div>
      </Card>

      {/* 7. Footer links */}
      <div className="text-[11px] text-slate-400 dark:text-slate-500 text-center px-4 leading-relaxed pt-1">
        <p className="font-medium text-slate-500 dark:text-slate-400">NisargConnect — Connect. Care. Create Change.</p>
        <div className="flex justify-center gap-3 mt-1.5 text-slate-400 dark:text-slate-500 text-[10px]">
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