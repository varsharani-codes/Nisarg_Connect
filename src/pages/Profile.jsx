import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { 
  Settings, MapPin, Link as LinkIcon, Calendar, TreePine, LogOut, LogIn, 
  UserPlus, UserCheck, AlertCircle, Award, FileText, Activity, Bus, Ban, Droplets, 
  Recycle, Trash2, CheckCircle2, RefreshCw, Plus, ArrowLeft 
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { LanguageSelector } from '../components/ui/LanguageSelector';
import { useAppContext } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { PostCard } from '../components/feed/PostCard';
import { formatTimeAgo } from '../utils/formatTime';
import { ACTION_TYPES } from '../data/mockData';
import { EditProfileModal } from '../components/profile/EditProfileModal';
import { AuthBanner } from '../components/auth/AuthBanner';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const ACTION_ICON_MAP = {
  TreePine, Bus, Ban, Droplets, Recycle, Trash2
};

export const Profile = () => {
  const { 
    user, 
    posts, 
    ecoActions = [], 
    ecoActionsLoading, 
    ecoActionsError, 
    refreshEcoActions, 
    setActionModalOpen, 
    addNotification,
    checkIsFollowing,
    followUser,
    unfollowUser,
    fetchFollowCounts,
    userFollowCounts
  } = useAppContext();
  const { 
    profile, 
    isAuthenticated, 
    logout, 
    isConfigured, 
    refreshProfile, 
    profileLoading, 
    loading: authLoading 
  } = useAuth();
  const navigate = useNavigate();
  const { id: paramUserId } = useParams();

  // If no paramUserId is in route or it matches logged in user id, view own profile
  const isOwnProfile = !paramUserId || (user && user.id === paramUserId);

  // Own profile states
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const [activeTab, setActiveTab] = useState('posts'); // 'posts' | 'actions'

  // Public profile states (for viewing another community member)
  const [publicProfile, setPublicProfile] = useState(null);
  const [loadingPublic, setLoadingPublic] = useState(!isOwnProfile);
  const [publicError, setPublicError] = useState(null);
  const [publicCounts, setPublicCounts] = useState({ followersCount: 0, followingCount: 0 });
  const [isTogglingFollow, setIsTogglingFollow] = useState(false);

  // Fetch / refresh user profile from Supabase whenever user opens own Profile page
  useEffect(() => {
    if (isOwnProfile && isAuthenticated) {
      refreshProfile();
    }
  }, [isOwnProfile, isAuthenticated, refreshProfile]);

  // Load public profile and follow counts when viewing another user
  useEffect(() => {
    if (isOwnProfile || !paramUserId) return;
    let ignore = false;

    async function loadPublicUser() {
      setLoadingPublic(true);
      setPublicError(null);

      try {
        let prof = null;
        if (isSupabaseConfigured && supabase) {
          const { data, error } = await supabase
            .from('profiles')
            .select('id, username, full_name, avatar_url, bio, city, eco_points, badges, created_at')
            .eq('id', paramUserId)
            .maybeSingle();

          if (!error && data) {
            prof = data;
          }
        }

        // Fallback to post author matching paramUserId if not found in profiles query
        if (!prof) {
          const postMatch = posts.find(p => 
            p.authorId === paramUserId || 
            p.author?.id === paramUserId || 
            p.author?.username === paramUserId ||
            (paramUserId.startsWith('@') && p.author?.username === paramUserId)
          );

          if (postMatch?.author) {
            prof = {
              id: paramUserId,
              full_name: postMatch.author.name,
              username: (postMatch.author.username || '').replace(/^@/, '') || 'member',
              avatar_url: postMatch.author.avatar,
              bio: 'Active NisargConnect community member taking sustainable environmental action.',
              city: 'Pune Metropolitan Area',
              eco_points: 150,
              badges: ['🌱 Green Starter', '🌍 Nisarg Champion'],
              created_at: postMatch.createdAt || new Date().toISOString()
            };
          }
        }

        if (ignore) return;

        if (!prof) {
          setPublicError('Community member profile not found.');
          setPublicProfile(null);
        } else {
          setPublicProfile(prof);
          setPublicError(null);
        }

        const counts = await fetchFollowCounts(paramUserId);
        if (!ignore && counts) {
          setPublicCounts(counts);
        }
      } catch (err) {
        if (!ignore) {
          console.error('Error loading public profile:', err);
          setPublicError('Could not load community profile.');
        }
      } finally {
        if (!ignore) {
          setLoadingPublic(false);
        }
      }
    }

    loadPublicUser();

    return () => {
      ignore = true;
    };
  }, [isOwnProfile, paramUserId, posts, fetchFollowCounts]);

  const handleLogout = async () => {
    setLoggingOut(true);
    setLogoutError('');
    try {
      const { error } = await logout();
      if (error) {
        const errorMsg = error.message || 'Failed to sign out. Please check your network and try again.';
        setLogoutError(errorMsg);
        addNotification(`Sign out failed: ${errorMsg}`);
      } else {
        addNotification('Signed out successfully.');
        navigate('/login', { replace: true });
      }
    } catch (err) {
      const errorMsg = err.message || 'An unexpected error occurred during sign out.';
      setLogoutError(errorMsg);
      addNotification(`Sign out error: ${errorMsg}`);
    } finally {
      setLoggingOut(false);
    }
  };

  const isFollowing = Boolean(paramUserId && checkIsFollowing(paramUserId));

  const handleToggleFollow = async () => {
    if (!isAuthenticated || !user) {
      addNotification('Please sign in to follow community members.');
      navigate('/login');
      return;
    }

    setIsTogglingFollow(true);
    try {
      if (isFollowing) {
        const res = await unfollowUser(paramUserId);
        if (!res.error) {
          setPublicCounts(prev => ({
            ...prev,
            followersCount: Math.max(0, prev.followersCount - 1),
          }));
        }
      } else {
        const res = await followUser(paramUserId);
        if (!res.error) {
          setPublicCounts(prev => ({
            ...prev,
            followersCount: prev.followersCount + 1,
          }));
        }
      }
    } finally {
      setIsTogglingFollow(false);
    }
  };

  // Show loading skeleton while authentication session or initial profile is loading for own profile
  if (isOwnProfile && (authLoading || profileLoading) && !user) {
    return (
      <div className="animate-pulse space-y-6 max-w-4xl mx-auto pb-10">
        <div className="h-48 md:h-64 rounded-3xl bg-slate-200 dark:bg-slate-800" />
        <div className="flex items-end justify-between px-6 -mt-16">
          <div className="w-24 h-24 rounded-full bg-slate-300 dark:bg-slate-700 border-4 border-white dark:border-slate-900" />
          <div className="w-32 h-10 rounded-xl bg-slate-200 dark:bg-slate-800 mb-2" />
        </div>
        <div className="px-6 space-y-3">
          <div className="w-48 h-7 rounded-lg bg-slate-200 dark:bg-slate-800" />
          <div className="w-32 h-4 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="w-full max-w-md h-16 rounded-xl bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>
    );
  }

  // If user is not authenticated and viewing own profile, show an inviting sign-in card
  if (isOwnProfile && (!isAuthenticated || !user)) {
    return (
      <div className="py-8 animate-in fade-in duration-300 max-w-lg mx-auto">
        {!isConfigured && <AuthBanner />}

        <Card className="text-center p-8 sm:p-10 rounded-3xl border border-[#e2e6de] dark:border-[#223528] bg-white dark:bg-[#121c16] shadow-sm">
          <div className="w-16 h-16 bg-eco-100 dark:bg-eco-950/80 rounded-2xl flex items-center justify-center mx-auto mb-4 text-eco-700 dark:text-eco-400 border border-eco-200 dark:border-eco-900/60">
            <TreePine className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
            Your NisargConnect Profile
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mb-6 leading-relaxed max-w-sm mx-auto">
            Sign in to track your Eco Points, showcase your environmental actions, personalize your bio, and earn community badges.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/login" className="flex-1">
              <Button className="w-full gap-2 rounded-xl h-11 font-semibold text-xs sm:text-sm">
                <LogIn className="w-4 h-4" />
                Sign In
              </Button>
            </Link>
            <Link to="/register" className="flex-1">
              <Button variant="outline" className="w-full gap-2 rounded-xl h-11 font-semibold text-xs sm:text-sm">
                <UserPlus className="w-4 h-4" />
                Create Account
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  // Public Profile rendering when viewing another community member
  if (!isOwnProfile) {
    if (loadingPublic && !publicProfile) {
      return (
        <div className="animate-pulse space-y-6 max-w-4xl mx-auto pb-10">
          <div className="h-48 md:h-64 rounded-3xl bg-slate-200 dark:bg-slate-800" />
          <div className="flex items-end justify-between px-6 -mt-16">
            <div className="w-24 h-24 rounded-full bg-slate-300 dark:bg-slate-700 border-4 border-white dark:border-slate-900" />
            <div className="w-32 h-10 rounded-xl bg-slate-200 dark:bg-slate-800 mb-2" />
          </div>
          <div className="px-6 space-y-3">
            <div className="w-48 h-7 rounded-lg bg-slate-200 dark:bg-slate-800" />
            <div className="w-32 h-4 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="w-full max-w-md h-16 rounded-xl bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>
      );
    }

    if (publicError || !publicProfile) {
      return (
        <div className="py-12 max-w-lg mx-auto text-center space-y-4">
          <Card className="p-8 rounded-3xl border border-[#e2e6de] dark:border-[#223528] bg-white dark:bg-[#121c16]">
            <AlertCircle className="w-12 h-12 text-amber-500 mx-auto mb-3" />
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
              Community Member Not Found
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mb-6">
              The member profile you are looking for does not exist or may have been removed.
            </p>
            <Link to="/">
              <Button variant="primary" className="rounded-xl font-semibold text-xs sm:text-sm">
                <ArrowLeft className="w-4 h-4 mr-1.5" />
                Back to Community Feed
              </Button>
            </Link>
          </Card>
        </div>
      );
    }

    const targetUserPosts = posts.filter(p => 
      (p.authorId && p.authorId === paramUserId) ||
      (p.author?.id && p.author.id === paramUserId) ||
      (publicProfile.username && p.author?.username === `@${publicProfile.username}`)
    );
    const targetJoinedDate = publicProfile.created_at ? new Date(publicProfile.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : 'Recently';
    const targetBadges = publicProfile.badges && publicProfile.badges.length > 0 ? publicProfile.badges : ['🌱 Green Starter'];
    const targetName = publicProfile.full_name || publicProfile.username || 'Eco Member';
    const targetHandle = publicProfile.username ? `@${publicProfile.username}` : `@member_${(paramUserId || '').slice(0, 6)}`;
    const targetAvatar = publicProfile.avatar_url || publicProfile.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(targetName)}&background=16a34a&color=fff`;

    return (
      <div className="animate-in fade-in slide-in-from-bottom-3 duration-500 pb-12 space-y-6">
        {/* Back Link */}
        <div>
          <Link 
            to="/" 
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-eco-600 dark:hover:text-eco-400 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Feed</span>
          </Link>
        </div>

        {/* Cover & Profile Info Card */}
        <div className="bg-white dark:bg-[#121c16] rounded-3xl border border-[#e2e6de] dark:border-[#223528] overflow-hidden shadow-xs">
          <div className="h-44 sm:h-56 bg-gradient-to-r from-eco-700 via-eco-600 to-emerald-600 relative overflow-hidden">
            <img 
              src="https://images.unsplash.com/photo-1501854140801-50d01698950b?w=1200&q=80" 
              alt="Cover" 
              className="w-full h-full object-cover mix-blend-overlay opacity-50" 
            />
          </div>

          <div className="px-6 pb-6 relative">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-14 mb-4">
              <div className="p-1 bg-white dark:bg-[#121c16] rounded-full inline-block shadow-md">
                <Avatar src={targetAvatar} alt={targetName} size="xl" className="border-2 border-white dark:border-[#121c16]" />
              </div>

              <div className="flex items-center gap-2">
                {isFollowing ? (
                  <Button 
                    variant="outline" 
                    onClick={handleToggleFollow}
                    disabled={isTogglingFollow}
                    className="rounded-xl text-xs sm:text-sm font-semibold h-10 px-4 gap-1.5 border-eco-500 text-eco-700 dark:text-eco-400 hover:bg-eco-50 dark:hover:bg-eco-950/40"
                    title="Unfollow this user"
                  >
                    {isTogglingFollow ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <UserCheck className="w-4 h-4 text-eco-600" />
                    )}
                    <span>Following</span>
                  </Button>
                ) : (
                  <Button 
                    variant="primary" 
                    onClick={handleToggleFollow}
                    disabled={isTogglingFollow}
                    className="rounded-xl text-xs sm:text-sm font-semibold h-10 px-4 gap-1.5"
                    title="Follow this user"
                  >
                    {isTogglingFollow ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <UserPlus className="w-4 h-4" />
                    )}
                    <span>Follow</span>
                  </Button>
                )}
              </div>
            </div>

            <div>
              <div className="flex items-center gap-2 flex-wrap mb-0.5">
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                  {targetName}
                </h1>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 font-bold border border-emerald-300 dark:border-emerald-800">
                  Verified Citizen
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 mb-3">{targetHandle}</p>

              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 mb-4 max-w-xl leading-relaxed">
                {publicProfile.bio || 'Active NisargConnect community member taking sustainable environmental action.'}
              </p>

              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-eco-600" />
                  <span>{publicProfile.city || 'Pune Metropolitan Area'}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <LinkIcon className="w-3.5 h-3.5 text-eco-600" />
                  <a href="https://nisargconnect.app" target="_blank" rel="noopener noreferrer" className="text-eco-700 dark:text-eco-400 hover:underline">
                    nisargconnect.app
                  </a>
                </div>
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-eco-600" />
                  <span>Joined {targetJoinedDate}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          <Card className="p-4 rounded-3xl border border-[#e2e6de] dark:border-[#223528] bg-white dark:bg-[#121c16] text-center shadow-xs">
            <span className="block text-xl sm:text-2xl font-extrabold text-eco-700 dark:text-eco-400">
              {publicCounts.followersCount}
            </span>
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Followers
            </span>
          </Card>

          <Card className="p-4 rounded-3xl border border-[#e2e6de] dark:border-[#223528] bg-white dark:bg-[#121c16] text-center shadow-xs">
            <span className="block text-xl sm:text-2xl font-extrabold text-eco-700 dark:text-eco-400">
              {publicCounts.followingCount}
            </span>
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Following
            </span>
          </Card>

          <Card className="p-4 rounded-3xl border border-[#e2e6de] dark:border-[#223528] bg-white dark:bg-[#121c16] text-center shadow-xs">
            <span className="block text-xl sm:text-2xl font-extrabold text-eco-700 dark:text-eco-400">
              {publicProfile.eco_points ?? 0}
            </span>
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Eco Points
            </span>
          </Card>

          <Card className="p-4 rounded-3xl border border-[#e2e6de] dark:border-[#223528] bg-white dark:bg-[#121c16] text-center shadow-xs">
            <span className="block text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
              {targetUserPosts.length}
            </span>
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Community Posts
            </span>
          </Card>
        </div>

        {/* Badges Section */}
        <Card className="p-5 sm:p-6 rounded-3xl border border-[#e2e6de] dark:border-[#223528] bg-white dark:bg-[#121c16] shadow-xs">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white mb-3 flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-500" />
            <span>Earned Eco Badges</span>
          </h3>
          <div className="flex flex-wrap gap-2">
            {targetBadges.map(badge => (
              <span
                key={badge}
                className="px-3 py-1 rounded-full text-xs font-semibold bg-eco-50 dark:bg-eco-950/80 text-eco-800 dark:text-eco-300 border border-eco-200 dark:border-eco-900/60 shadow-2xs"
              >
                {badge}
              </span>
            ))}
          </div>
        </Card>

        {/* Target User Community Posts */}
        <div className="space-y-4">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-200/80 dark:border-slate-800 pb-3">
            <FileText className="w-4 h-4 text-eco-600" />
            <span>Community Posts ({targetUserPosts.length})</span>
          </h3>

          {targetUserPosts.length > 0 ? (
            <div className="space-y-4">
              {targetUserPosts.map(post => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 px-4 rounded-3xl bg-slate-50 dark:bg-[#142018] border border-dashed border-slate-200 dark:border-slate-800">
              <FileText className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                No community posts published yet.
              </p>
              <p className="text-[11px] text-slate-400 mt-1 max-w-sm mx-auto">
                When {targetName} shares tree plantations, cleanups, or sustainability updates, they will appear here.
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  const userPosts = posts.filter(p => 
    (p.authorId && user.id && p.authorId === user.id) ||
    (p.author?.id && user.id && p.author.id === user.id) ||
    (p.author?.username && user.username && p.author.username === user.username)
  );
  const joinedDate = user.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : 'Recently';

  return (
    <div className="animate-in fade-in slide-in-from-bottom-3 duration-500 pb-12 space-y-6">
      {/* Cover & Profile Info Card */}
      <div className="bg-white dark:bg-[#121c16] rounded-3xl border border-[#e2e6de] dark:border-[#223528] overflow-hidden shadow-xs">
        {/* Cover Photo */}
        <div className="h-44 sm:h-56 bg-gradient-to-r from-eco-700 via-eco-600 to-emerald-600 relative overflow-hidden">
          <img 
            src="https://images.unsplash.com/photo-1501854140801-50d01698950b?w=1200&q=80" 
            alt="Cover" 
            className="w-full h-full object-cover mix-blend-overlay opacity-50" 
          />
        </div>

        {/* Profile Header Bar */}
        <div className="px-6 pb-6 relative">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-14 mb-4">
            <div className="p-1 bg-white dark:bg-[#121c16] rounded-full inline-block shadow-md">
              <Avatar src={user.avatar} alt={user.name} size="xl" className="border-2 border-white dark:border-[#121c16]" />
            </div>

            <div className="flex items-center gap-2">
              <Button 
                variant="outline" 
                onClick={() => setIsEditModalOpen(true)}
                className="rounded-xl text-xs sm:text-sm font-semibold h-10 px-4 gap-1.5"
              >
                <Settings className="w-4 h-4" />
                <span>Edit Profile</span>
              </Button>

              <Button
                variant="outline"
                onClick={handleLogout}
                disabled={loggingOut}
                className="rounded-xl text-xs sm:text-sm font-semibold h-10 px-4 text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40 border-rose-200 dark:border-rose-900/50 gap-1.5"
                title="Log Out of your account"
              >
                <LogOut className="w-4 h-4" />
                <span>{loggingOut ? 'Signing out...' : 'Sign Out'}</span>
              </Button>
            </div>
          </div>

          {/* User Details */}
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-0.5">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                {user.name}
              </h1>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 font-bold border border-emerald-300 dark:border-emerald-800">
                Verified Citizen
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mb-3">{user.username}</p>

            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 mb-4 max-w-xl leading-relaxed">
              {user.bio || (
                <span className="italic text-slate-400 dark:text-slate-500">
                  No bio added yet. Click &ldquo;Edit Profile&rdquo; to share your eco mission and passions.
                </span>
              )}
            </p>

            {/* Metadata Pills */}
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-eco-600" />
                <span>{user.city || 'Pune Metropolitan Area'}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <LinkIcon className="w-3.5 h-3.5 text-eco-600" />
                <a href="https://nisargconnect.app" target="_blank" rel="noopener noreferrer" className="text-eco-700 dark:text-eco-400 hover:underline">
                  nisargconnect.app
                </a>
              </div>
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-eco-600" />
                <span>Joined {joinedDate}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {logoutError && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs sm:text-sm flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{logoutError}</span>
          </div>
          <button
            onClick={() => setLogoutError('')}
            className="text-xs font-semibold hover:underline shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Stats Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        <Card className="p-4 rounded-3xl border border-[#e2e6de] dark:border-[#223528] bg-white dark:bg-[#121c16] text-center shadow-xs">
          <span className="block text-xl sm:text-2xl font-extrabold text-eco-700 dark:text-eco-400">
            {userFollowCounts?.followersCount ?? 0}
          </span>
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Followers
          </span>
        </Card>

        <Card className="p-4 rounded-3xl border border-[#e2e6de] dark:border-[#223528] bg-white dark:bg-[#121c16] text-center shadow-xs">
          <span className="block text-xl sm:text-2xl font-extrabold text-eco-700 dark:text-eco-400">
            {userFollowCounts?.followingCount ?? 0}
          </span>
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Following
          </span>
        </Card>

        <Card className="p-4 rounded-3xl border border-[#e2e6de] dark:border-[#223528] bg-white dark:bg-[#121c16] text-center shadow-xs">
          <span className="block text-xl sm:text-2xl font-extrabold text-eco-700 dark:text-eco-400">
            {user.ecoPoints ?? 0}
          </span>
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Eco Points
          </span>
        </Card>

        <Card className="p-4 rounded-3xl border border-[#e2e6de] dark:border-[#223528] bg-white dark:bg-[#121c16] text-center shadow-xs">
          <span className="block text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            {userPosts.length}
          </span>
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Community Posts
          </span>
        </Card>

        <Card className="p-4 rounded-3xl border border-[#e2e6de] dark:border-[#223528] bg-white dark:bg-[#121c16] text-center shadow-xs col-span-2 sm:col-span-1 lg:col-span-1">
          <span className="block text-xl sm:text-2xl font-extrabold text-amber-600 dark:text-amber-400">
            {ecoActions.length}
          </span>
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Actions Recorded
          </span>
        </Card>
      </div>

      {/* Badges Section */}
      <Card className="p-5 sm:p-6 rounded-3xl border border-[#e2e6de] dark:border-[#223528] bg-white dark:bg-[#121c16] shadow-xs">
        <h3 className="font-bold text-sm text-slate-900 dark:text-white mb-3 flex items-center gap-2">
          <Award className="w-4 h-4 text-amber-500" />
          <span>Earned Eco Badges</span>
        </h3>
        <div className="flex flex-wrap gap-2">
          {user.badges && user.badges.length > 0 ? (
            user.badges.map(badge => (
              <span
                key={badge}
                className="px-3 py-1 rounded-full text-xs font-semibold bg-eco-50 dark:bg-eco-950/80 text-eco-800 dark:text-eco-300 border border-eco-200 dark:border-eco-900/60 shadow-2xs"
              >
                {badge}
              </span>
            ))
          ) : (
            <span className="text-xs text-slate-400">Complete challenges to earn your first badge!</span>
          )}
        </div>
      </Card>

      {/* Settings & Language Card */}
      <Card className="p-5 sm:p-6 rounded-3xl border border-[#e2e6de] dark:border-[#223528] bg-white dark:bg-[#121c16] shadow-xs space-y-4">
        <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
          <Settings className="w-4 h-4 text-eco-600" />
          <span>Preferences &amp; Language</span>
        </h3>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-[#18271e] border border-slate-100 dark:border-[#223528]">
          <div>
            <h4 className="font-semibold text-xs text-slate-900 dark:text-white">Interface Language</h4>
            <p className="text-[11px] text-slate-500">Switch between English, Marathi, Hindi, and 20+ languages</p>
          </div>
          <LanguageSelector />
        </div>
      </Card>

      {/* Segmented Profile Tabs: Posts vs Actions */}
      <div>
        <div className="flex items-center gap-2 border-b border-slate-200/80 dark:border-slate-800 pb-3 mb-4">
          <button
            onClick={() => setActiveTab('posts')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'posts'
                ? 'bg-eco-600 text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>My Community Posts ({userPosts.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('actions')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'actions'
                ? 'bg-eco-600 text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Action History ({ecoActions.length})</span>
          </button>
        </div>

        {activeTab === 'posts' ? (
          userPosts.length > 0 ? (
            <div className="space-y-4">
              {userPosts.map(post => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 px-4 rounded-3xl bg-slate-50 dark:bg-[#142018] border border-dashed border-slate-200 dark:border-slate-800">
              <FileText className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                You haven&apos;t published any posts yet.
              </p>
              <p className="text-[11px] text-slate-400 mt-1 max-w-sm mx-auto">
                Share your tree plantations, cleanups, or sustainability tips from the community feed.
              </p>
            </div>
          )
        ) : (
          ecoActionsLoading ? (
            <div className="rounded-3xl border border-[#e2e6de] dark:border-[#223528] bg-white dark:bg-[#121c16] overflow-hidden divide-y divide-slate-100 dark:divide-slate-800 p-4 space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="flex items-center gap-3.5 animate-pulse">
                  <div className="w-10 h-10 rounded-2xl bg-slate-100 dark:bg-slate-800" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3.5 w-1/3 bg-slate-200 dark:bg-slate-700 rounded" />
                    <div className="h-2.5 w-1/5 bg-slate-100 dark:bg-slate-800 rounded" />
                  </div>
                  <div className="w-16 h-6 bg-slate-100 dark:bg-slate-800 rounded-xl" />
                </div>
              ))}
            </div>
          ) : ecoActionsError ? (
            <div className="p-6 rounded-3xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-center space-y-3">
              <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
              <div>
                <p className="text-xs font-semibold text-rose-900 dark:text-rose-200">
                  Could not load your eco action history
                </p>
                <p className="text-[11px] text-rose-700 dark:text-rose-400 mt-0.5">
                  {ecoActionsError}
                </p>
              </div>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => refreshEcoActions?.()}
                className="inline-flex items-center gap-1.5 text-xs mx-auto"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </Button>
            </div>
          ) : ecoActions.length > 0 ? (
            <div className="rounded-3xl border border-[#e2e6de] dark:border-[#223528] bg-white dark:bg-[#121c16] overflow-hidden divide-y divide-slate-100 dark:divide-slate-800 shadow-xs">
              {ecoActions.map(action => {
                const type = ACTION_TYPES.find(t => t.id === action.actionId || t.title.toLowerCase() === (action.title || '').toLowerCase());
                const IconComponent = (type?.icon && ACTION_ICON_MAP[type.icon]) 
                  || (action.title?.toLowerCase().includes('tree') ? TreePine : null)
                  || (action.title?.toLowerCase().includes('transport') || action.title?.toLowerCase().includes('commute') ? Bus : null)
                  || (action.title?.toLowerCase().includes('plastic') ? Ban : null)
                  || (action.title?.toLowerCase().includes('water') ? Droplets : null)
                  || (action.title?.toLowerCase().includes('recycle') ? Recycle : null)
                  || (action.title?.toLowerCase().includes('clean') ? Trash2 : null)
                  || TreePine;

                const displayTitle = action.title || type?.title || 'Environmental Action';
                const displayPoints = action.points || type?.points || 15;

                return (
                  <div key={action.id} className="p-4 flex items-start sm:items-center justify-between gap-3.5 hover:bg-slate-50 dark:hover:bg-[#18271e] transition-colors">
                    <div className="flex items-start sm:items-center gap-3.5 flex-1 min-w-0">
                      <div className="w-10 h-10 rounded-2xl bg-eco-50 dark:bg-eco-950/80 flex items-center justify-center shrink-0 text-eco-700 dark:text-eco-400 border border-eco-200 dark:border-eco-900/60 mt-0.5 sm:mt-0">
                        <IconComponent className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {displayTitle}
                          </p>
                          {action.badgeType === 'system_validated' && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-sky-700 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/80 px-2 py-0.5 rounded-full border border-sky-200 dark:border-sky-800" title="Automated server catalog and rate check verified">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>System-Validated</span>
                            </span>
                          )}
                          {action.badgeType === 'self_reported' && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/80 px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-800" title="Recorded via legacy bridge during current session">
                              <span>Self-Reported</span>
                            </span>
                          )}
                          {(action.badgeType === 'unreviewed' || (!action.badgeType && action.isRealSupabase)) && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/80 px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-700" title="Historical or unreviewed record; no server validation proof">
                              <span>Unreviewed History</span>
                            </span>
                          )}
                          {(!action.isRealSupabase || action.badgeType === 'local_preview') && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/60 px-2 py-0.5 rounded-full border border-dashed border-slate-300 dark:border-slate-700">
                              <span>Local Preview</span>
                            </span>
                          )}
                        </div>
                        {action.notes && (
                          <p className="text-xs text-slate-600 dark:text-slate-300 italic mt-0.5 line-clamp-2">
                            &ldquo;{action.notes}&rdquo;
                          </p>
                        )}
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {formatTimeAgo(action.date)}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-eco-700 dark:text-eco-300 bg-eco-50 dark:bg-eco-950/80 px-2.5 py-1 rounded-xl border border-eco-200 dark:border-eco-900/60 shrink-0">
                      +{displayPoints} pts
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12 px-4 rounded-3xl bg-slate-50 dark:bg-[#142018] border border-dashed border-slate-200 dark:border-slate-800 space-y-3">
              <Activity className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
              <div>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  No eco actions recorded yet.
                </p>
                <p className="text-[11px] text-slate-400 mt-1 max-w-sm mx-auto">
                  Record your daily cycling, tree planting, or plastic-free grocery shopping to build your environmental score!
                </p>
              </div>
              <Button 
                variant="primary" 
                size="sm" 
                onClick={() => setActionModalOpen?.(true)}
                className="inline-flex items-center gap-1.5 text-xs mx-auto font-semibold px-4 py-2"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Record Your First Action</span>
              </Button>
            </div>
          )
        )}
      </div>

      {/* Edit Profile Modal */}
      <EditProfileModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        currentProfile={profile || user}
      />
    </div>
  );
};
