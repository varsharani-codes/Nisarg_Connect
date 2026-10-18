import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Settings, MapPin, Link as LinkIcon, Calendar, TreePine, LogOut, LogIn, UserPlus, AlertCircle } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { LanguageSelector } from '../components/ui/LanguageSelector';
import { useAppContext } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { PostCard } from '../components/feed/PostCard';
import { formatTimeAgo } from '../utils/formatTime';
import { ACTION_TYPES } from '../data/mockData';
import { EditProfileModal } from '../components/profile/EditProfileModal';
import { AuthBanner } from '../components/auth/AuthBanner';

export const Profile = () => {
  const { user, posts, ecoActions, addNotification } = useAppContext();
  const { 
    user: authUser, 
    profile, 
    isAuthenticated, 
    logout, 
    isConfigured, 
    refreshProfile, 
    profileLoading, 
    loading: authLoading 
  } = useAuth();
  const navigate = useNavigate();

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  // Fetch / refresh user profile from Supabase whenever user opens Profile page
  useEffect(() => {
    if (isAuthenticated) {
      refreshProfile();
    }
  }, [isAuthenticated, refreshProfile]);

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

  // Show loading skeleton while authentication session or initial profile is loading
  if ((authLoading || profileLoading) && !user) {
    return (
      <div className="animate-pulse space-y-6 max-w-4xl mx-auto pb-10">
        <div className="h-48 md:h-64 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        <div className="flex items-end justify-between px-6 -mt-16">
          <div className="w-28 h-28 rounded-full bg-slate-300 dark:bg-slate-700 border-4 border-white dark:border-slate-900" />
          <div className="w-32 h-9 rounded-xl bg-slate-200 dark:bg-slate-800 mb-2" />
        </div>
        <div className="px-6 space-y-3">
          <div className="w-48 h-7 rounded-lg bg-slate-200 dark:bg-slate-800" />
          <div className="w-32 h-4 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="w-full max-w-md h-16 rounded-xl bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>
    );
  }

  // If user is not authenticated, show an inviting sign-in card
  if (!isAuthenticated || !user) {
    return (
      <div className="py-8 animate-in fade-in duration-300 max-w-lg mx-auto">
        {!isConfigured && <AuthBanner />}

        <Card className="text-center p-8 sm:p-10 shadow-lg">
          <div className="w-16 h-16 bg-eco-100 dark:bg-eco-900/50 rounded-full flex items-center justify-center mx-auto mb-4">
            <TreePine className="w-8 h-8 text-eco-600 dark:text-eco-400" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
            Your NisargConnect Profile
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-6 leading-relaxed">
            Sign in to track your Eco Points, showcase your environmental actions, personalize your bio, and earn community badges.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/login" className="flex-1">
              <Button className="w-full gap-2">
                <LogIn className="w-4 h-4" />
                Sign In
              </Button>
            </Link>
            <Link to="/register" className="flex-1">
              <Button variant="outline" className="w-full gap-2">
                <UserPlus className="w-4 h-4" />
                Create Account
              </Button>
            </Link>
          </div>
        </Card>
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
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 pb-8">
      {/* Cover & Profile Info */}
      <div className="relative mb-20">
        <div className="h-48 md:h-64 rounded-2xl bg-gradient-to-r from-eco-600 to-earth-500 overflow-hidden relative">
          <img 
            src="https://images.unsplash.com/photo-1501854140801-50d01698950b?w=1200&q=80" 
            alt="Cover" 
            className="w-full h-full object-cover mix-blend-overlay opacity-60" 
          />
        </div>
        
        <div className="absolute -bottom-16 left-6 md:left-8 flex items-end justify-between w-[calc(100%-3rem)] md:w-[calc(100%-4rem)]">
          <div className="p-1.5 bg-slate-50 dark:bg-slate-950 rounded-full inline-block">
            <Avatar src={user.avatar} alt={user.name} size="xl" className="border-4 border-slate-50 dark:border-slate-950" />
          </div>
          
          <div className="flex items-center gap-2 mb-4">
            <Button 
              variant="outline" 
              onClick={() => setIsEditModalOpen(true)}
              className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md text-xs sm:text-sm"
            >
              <Settings className="w-4 h-4 mr-1.5" />
              Edit Profile
            </Button>

            <Button
              variant="outline"
              onClick={handleLogout}
              disabled={loggingOut}
              className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md text-xs sm:text-sm text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40 border-red-200 dark:border-red-900/50 gap-1.5"
              title="Log Out of your account"
            >
              <LogOut className="w-4 h-4" />
              <span>{loggingOut ? 'Logging out...' : 'Log Out'}</span>
            </Button>
          </div>
        </div>
      </div>

      <div className="px-4 md:px-8">
        {logoutError && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-sm flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{logoutError}</span>
            </div>
            <button
              onClick={() => setLogoutError('')}
              className="text-xs font-semibold hover:underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="flex items-baseline gap-2">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{user.name}</h1>
          <span className="text-xs px-2 py-0.5 rounded-full bg-eco-100 text-eco-700 dark:bg-eco-900/50 dark:text-eco-300 font-medium">
            Verified
          </span>
        </div>
        <p className="text-slate-500 mb-4">{user.username}</p>
        
        <p className="text-slate-700 dark:text-slate-300 mb-4 max-w-lg leading-relaxed">
          {user.bio || (
            <span className="italic text-slate-400 dark:text-slate-500 text-sm">
              No bio added yet. Click &quot;Edit Profile&quot; to share your eco mission and passions.
            </span>
          )}
        </p>
        
        <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500 dark:text-slate-400 mb-6">
          <div className="flex items-center gap-1.5">
            <MapPin className="w-4 h-4" />
            {user.city || 'Earth'}
          </div>
          <div className="flex items-center gap-1.5">
            <LinkIcon className="w-4 h-4" />
            <a href="https://nisargconnect.app" target="_blank" rel="noopener noreferrer" className="text-eco-600 dark:text-eco-400 hover:underline">
              nisargconnect.app
            </a>
          </div>
          <div className="flex items-center gap-1.5">
            <Calendar className="w-4 h-4" />
            Joined {joinedDate}
          </div>
        </div>
        
        <div className="flex gap-6 mb-8 border-b border-slate-200 dark:border-slate-800 pb-6">
          <div>
            <span className="font-bold text-slate-900 dark:text-white">{user.ecoPoints}</span>
            <span className="text-slate-500 ml-1">Eco Points</span>
          </div>
          <div>
            <span className="font-bold text-slate-900 dark:text-white">{userPosts.length}</span>
            <span className="text-slate-500 ml-1">Posts</span>
          </div>
        </div>

        <div className="mb-8">
          <h3 className="font-bold text-lg mb-3">Badges</h3>
          <div className="flex flex-wrap gap-2">
            {user.badges && user.badges.map(badge => (
              <Badge key={badge} className="px-3 py-1.5 text-sm bg-gradient-to-r from-eco-100 to-eco-50 dark:from-eco-900 dark:to-eco-800 border border-eco-200 dark:border-eco-700 shadow-sm">
                {badge}
              </Badge>
            ))}
          </div>
        </div>

        <div className="mb-8">
          <h3 className="font-bold text-lg mb-3">Settings & Account</h3>
          <div className="space-y-4">
            <Card className="p-4 shadow-sm border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-slate-900 dark:text-slate-100">Language</h4>
                  <p className="text-sm text-slate-500">Select your preferred interface language</p>
                </div>
                <LanguageSelector />
              </div>
            </Card>

            <Card className="p-4 shadow-sm border-slate-200 dark:border-slate-800">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h4 className="font-medium text-slate-900 dark:text-slate-100">Account Session</h4>
                  <p className="text-sm text-slate-500">
                    Signed in as <span className="font-semibold text-slate-700 dark:text-slate-300">{user.name}</span> ({user.username})
                  </p>
                  {authUser?.email && (
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                      Email: {authUser.email}
                    </p>
                  )}
                </div>
                <Button
                  variant="outline"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40 border-red-200 dark:border-red-900/50 gap-2 w-full sm:w-auto"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{loggingOut ? 'Logging out...' : 'Log Out'}</span>
                </Button>
              </div>
            </Card>
          </div>
        </div>

        {/* Activity Timeline */}
        {ecoActions && ecoActions.length > 0 && (
          <div className="mb-8">
            <h3 className="font-bold text-lg mb-4">Activity Timeline</h3>
            <Card className="p-0 overflow-hidden border-none shadow-sm">
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {ecoActions.map(action => {
                  const type = ACTION_TYPES.find(t => t.id === action.actionId);
                  if (!type) return null;
                  
                  return (
                    <div key={action.id} className="p-4 flex gap-4 items-center bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                      <div className="w-10 h-10 rounded-full bg-eco-50 dark:bg-eco-900/30 flex items-center justify-center flex-shrink-0 text-eco-600 dark:text-eco-400">
                        <TreePine className="w-5 h-5" />
                      </div>
                      <div className="flex-1">
                        <p className="text-slate-900 dark:text-slate-100 text-sm">
                          <span className="font-semibold">{user.name}</span> recorded:{' '}
                          <span className="text-eco-600 dark:text-eco-400 font-medium">{type.title}</span>
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {formatTimeAgo(action.date)}
                        </p>
                      </div>
                      <div className="flex-shrink-0">
                        <Badge variant="secondary" className="bg-eco-100 text-eco-700 dark:bg-eco-900/50 dark:text-eco-300">
                          +{type.points} pts
                        </Badge>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        )}

        <div>
          <h3 className="font-bold text-lg mb-4">Your Posts</h3>
          {userPosts.length > 0 ? (
            <div className="space-y-4">
              {userPosts.map(post => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>
          ) : (
            <Card className="text-center py-12 text-slate-500">
              You haven't posted anything yet. Share your first eco action or thoughts from the home feed!
            </Card>
          )}
        </div>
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
