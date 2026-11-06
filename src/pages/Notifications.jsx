import { useState, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Bell, 
  BellOff, 
  Heart, 
  MessageCircle, 
  UserPlus, 
  UserCheck, 
  AtSign, 
  Target, 
  Trophy, 
  CheckCheck, 
  Sparkles,
  ExternalLink,
  LogIn
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { 
  NOTIFICATION_TABS, 
  getNotificationDetails, 
  formatNotificationTime 
} from '../services/notificationService';

const TYPE_ICONS = {
  like: { icon: Heart, bg: 'bg-rose-500', text: 'text-white' },
  comment: { icon: MessageCircle, bg: 'bg-emerald-500', text: 'text-white' },
  comment_reply: { icon: MessageCircle, bg: 'bg-teal-500', text: 'text-white' },
  follow: { icon: UserPlus, bg: 'bg-blue-500', text: 'text-white' },
  mention: { icon: AtSign, bg: 'bg-purple-500', text: 'text-white' },
  campaign: { icon: Target, bg: 'bg-amber-500', text: 'text-white' },
  challenge: { icon: Trophy, bg: 'bg-yellow-500', text: 'text-white' },
};

export const Notifications = () => {
  const { 
    user, 
    inboxNotifications, 
    unreadNotificationsCount, 
    notificationsLoading, 
    markNotificationAsRead, 
    markAllNotificationsAsRead,
    followingUserIds,
    followUser,
    unfollowUser,
  } = useAppContext();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('all');

  // Filter notifications based on selected tab
  const filteredNotifications = useMemo(() => {
    if (!Array.isArray(inboxNotifications)) return [];
    if (activeTab === 'all') return inboxNotifications;

    const currentTabConfig = NOTIFICATION_TABS.find(t => t.id === activeTab);
    if (!currentTabConfig || currentTabConfig.types.length === 0) {
      return inboxNotifications;
    }
    return inboxNotifications.filter(n => currentTabConfig.types.includes(n.type));
  }, [inboxNotifications, activeTab]);

  // Compute tab counts
  const tabCounts = useMemo(() => {
    const counts = { all: inboxNotifications.length };
    NOTIFICATION_TABS.forEach(tab => {
      if (tab.id !== 'all') {
        counts[tab.id] = inboxNotifications.filter(n => tab.types.includes(n.type)).length;
      }
    });
    return counts;
  }, [inboxNotifications]);

  // Handle clicking a notification
  const handleNotificationClick = async (notif) => {
    if (!notif.is_read) {
      await markNotificationAsRead(notif.id);
    }
    const details = getNotificationDetails(notif);
    if (details.targetUrl) {
      navigate(details.targetUrl);
    }
  };

  // Follow back toggle
  const handleFollowToggle = async (e, actorId) => {
    e.stopPropagation();
    if (!actorId) return;
    if (followingUserIds.has(actorId)) {
      await unfollowUser(actorId);
    } else {
      await followUser(actorId);
    }
  };

  if (!isAuthenticated && !user) {
    return (
      <div className="max-w-2xl mx-auto py-12 px-4 text-center">
        <div className="w-16 h-16 rounded-full bg-eco-100 dark:bg-eco-900/40 text-eco-600 dark:text-eco-400 flex items-center justify-center mx-auto mb-4">
          <Bell className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
          Stay Updated on NisargConnect
        </h2>
        <p className="text-slate-600 dark:text-slate-400 text-sm max-w-md mx-auto mb-6">
          Sign in to receive instant notifications when community members like your posts, leave comments, mention you, or follow your environmental journey.
        </p>
        <Link to="/login">
          <Button className="bg-eco-600 hover:bg-eco-700 text-white gap-2">
            <LogIn className="w-4 h-4" />
            <span>Sign in to view notifications</span>
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 px-1">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-eco-100 dark:bg-eco-950/80 text-eco-700 dark:text-eco-400 border border-eco-200/80 dark:border-eco-900/60 shadow-xs">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
                Notifications
                {unreadNotificationsCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-eco-600 text-white shadow-xs animate-in zoom-in-75">
                    {unreadNotificationsCount} new
                  </span>
                )}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Interactions, community updates, and alerts from your network.
              </p>
            </div>
          </div>
        </div>

        {unreadNotificationsCount > 0 && (
          <button
            type="button"
            onClick={markAllNotificationsAsRead}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-eco-700 dark:text-eco-300 bg-eco-50 hover:bg-eco-100 dark:bg-eco-950/60 dark:hover:bg-eco-900/80 border border-eco-200 dark:border-eco-900/60 rounded-xl transition-all cursor-pointer self-start sm:self-auto shadow-xs active:scale-95"
            aria-label="Mark all notifications as read"
          >
            <CheckCheck className="w-4 h-4 text-eco-600 dark:text-eco-400" />
            <span>Mark all read</span>
          </button>
        )}
      </div>

      {/* Tabs / Filters Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-3 mb-3 px-1">
        {NOTIFICATION_TABS.map((tab) => {
          const isSelected = activeTab === tab.id;
          const count = tabCounts[tab.id] || 0;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-xs ${
                isSelected
                  ? 'bg-eco-600 text-white shadow-eco-900/10 ring-2 ring-eco-500/20'
                  : 'bg-white dark:bg-[#121c16] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/80 border border-[#e2e6de] dark:border-[#223528]'
              }`}
            >
              <span>{tab.label}</span>
              {count > 0 && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                    isSelected
                      ? 'bg-white/25 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Notifications List */}
      <div className="bg-white dark:bg-[#121c16] rounded-3xl border border-[#e6e9e1] dark:border-[#223528] shadow-sm overflow-hidden divide-y divide-[#f0f2ed] dark:divide-[#1c2c22]">
        {notificationsLoading && inboxNotifications.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <div className="w-8 h-8 border-3 border-eco-500/30 border-t-eco-600 rounded-full animate-spin mx-auto" />
            <p className="text-xs text-slate-500 dark:text-slate-400">Loading your notifications...</p>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <div className="w-14 h-14 rounded-full bg-slate-100 dark:bg-slate-800/80 text-slate-400 dark:text-slate-500 flex items-center justify-center mx-auto mb-3">
              <BellOff className="w-7 h-7" />
            </div>
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-200 mb-1">
              {activeTab === 'all' ? "You're all caught up!" : `No ${activeTab} notifications`}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
              {activeTab === 'all'
                ? 'When community members like your posts, comment, or start following you, you will see them right here.'
                : `There are currently no notifications under the ${activeTab} category.`}
            </p>
          </div>
        ) : (
          filteredNotifications.map((notif) => {
            const details = getNotificationDetails(notif);
            const typeConfig = TYPE_ICONS[notif.type] || { icon: Sparkles, bg: 'bg-eco-600', text: 'text-white' };
            const IconComponent = typeConfig.icon;
            const isFollowType = notif.type === 'follow';
            const isFollowingActor = followingUserIds.has(notif.actor_id);

            return (
              <div
                key={notif.id}
                onClick={() => handleNotificationClick(notif)}
                className={`p-3.5 sm:p-4 flex items-center justify-between gap-3 sm:gap-4 transition-colors cursor-pointer group hover:bg-[#f8faf7] dark:hover:bg-[#18271e]/70 relative ${
                  !notif.is_read
                    ? 'bg-eco-50/50 dark:bg-eco-950/20'
                    : ''
                }`}
              >
                {/* Unread Indicator Bar / Dot */}
                {!notif.is_read && (
                  <span className="absolute left-1.5 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-eco-500" />
                )}

                {/* Left: Avatar with Type Badge */}
                <div className="relative shrink-0 ml-1">
                  <Avatar
                    src={details.actorAvatar}
                    alt={details.actorName}
                    className="w-11 h-11 sm:w-12 sm:h-12 rounded-full border border-[#e2e6de] dark:border-[#223528] object-cover ring-2 ring-transparent group-hover:ring-eco-500/30 transition-all"
                  />
                  <div
                    className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full ${typeConfig.bg} ${typeConfig.text} flex items-center justify-center shadow-md ring-2 ring-white dark:ring-[#121c16]`}
                  >
                    <IconComponent className="w-2.5 h-2.5" />
                  </div>
                </div>

                {/* Middle: Content & Timestamp */}
                <div className="flex-1 min-w-0 pr-1">
                  <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-snug">
                    <span className="font-bold text-slate-900 dark:text-white mr-1 hover:underline">
                      {details.actorName}
                    </span>
                    <span className="text-slate-600 dark:text-slate-300">
                      {details.actionText}
                    </span>
                  </p>
                  <span className="text-[11px] text-slate-400 dark:text-slate-500 mt-1 block">
                    {formatNotificationTime(notif.created_at)}
                  </span>
                </div>

                {/* Right: Action Button or Post Thumbnail */}
                <div className="shrink-0 flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                  {/* Follow Back Button for follow notifications */}
                  {isFollowType && (
                    <button
                      type="button"
                      onClick={(e) => handleFollowToggle(e, notif.actor_id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1 cursor-pointer shadow-xs active:scale-95 ${
                        isFollowingActor
                          ? 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                          : 'bg-eco-600 hover:bg-eco-700 text-white'
                      }`}
                    >
                      {isFollowingActor ? (
                        <>
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>Following</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>Follow Back</span>
                        </>
                      )}
                    </button>
                  )}

                  {/* Post Image Thumbnail if available */}
                  {details.postThumbnail && (
                    <div
                      onClick={() => handleNotificationClick(notif)}
                      className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl overflow-hidden border border-[#e2e6de] dark:border-[#223528] shrink-0 hover:opacity-90 transition-opacity"
                    >
                      <img
                        src={details.postThumbnail}
                        alt="Post media preview"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  {/* External link indicator if not follow and no thumbnail */}
                  {!isFollowType && !details.postThumbnail && (
                    <div
                      onClick={() => handleNotificationClick(notif)}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 group-hover:text-eco-600 dark:group-hover:text-eco-400 transition-colors"
                      title="View details"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default Notifications;

