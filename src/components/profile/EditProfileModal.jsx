import { useState, useRef } from 'react';
import { User, AtSign, MapPin, FileText, Check, Upload, AlertCircle, Sparkles, Image as ImageIcon } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Avatar } from '../ui/Avatar';
import { useAuth } from '../../context/AuthContext';
import { useAppContext } from '../../context/AppContext';

const AVATAR_PRESETS = [
  { name: 'Forest', color: '16a34a' },
  { name: 'Ocean', color: '2563eb' },
  { name: 'Earth', color: '977669' },
  { name: 'Flora', color: 'db2777' },
  { name: 'Sun', color: 'f59e0b' },
  { name: 'Mountain', color: '0d9488' },
];

const EditProfileForm = ({ currentProfile, onClose }) => {
  const { updateProfile, uploadAvatar } = useAuth();
  const { addNotification } = useAppContext();

  // Initialize fields safely from profile row or activeUser fallback
  const initialName = currentProfile?.full_name || currentProfile?.name || '';
  const initialUsername = (currentProfile?.username || '').replace(/^@+/, '');
  const initialBio = currentProfile?.bio || '';
  const initialCity = currentProfile?.city || '';
  const initialAvatar = currentProfile?.avatar_url || currentProfile?.avatar || '';

  const [fullName, setFullName] = useState(initialName);
  const [username, setUsername] = useState(initialUsername);
  const [bio, setBio] = useState(initialBio);
  const [city, setCity] = useState(initialCity);
  const [avatarUrl, setAvatarUrl] = useState(initialAvatar);

  const [showUrlInput, setShowUrlInput] = useState(false);
  const [loading, setLoading] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [uploadSuccessMsg, setUploadSuccessMsg] = useState('');

  const fileInputRef = useRef(null);

  const handleSelectPreset = (presetColor) => {
    const name = fullName.trim() || username || 'Eco Member';
    const newAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=${presetColor}&color=fff`;
    setAvatarUrl(newAvatar);
    setUploadSuccessMsg('Preset avatar selected!');
    setTimeout(() => setUploadSuccessMsg(''), 3000);
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg('');
    setUploadSuccessMsg('');

    // Pre-validate file type
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid image file (JPEG, PNG, WEBP, GIF, SVG).');
      return;
    }

    // Pre-validate file size (max 5MB)
    const MAX_SIZE = 5 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      setErrorMsg('Image size exceeds 5 MB. Please select a smaller photo.');
      return;
    }

    setUploadingAvatar(true);

    try {
      const { data, error } = await uploadAvatar(file);
      if (error) {
        setErrorMsg(error.message || 'Failed to upload image to Supabase Storage.');
      } else if (data?.publicUrl) {
        setAvatarUrl(data.publicUrl);
        setUploadSuccessMsg('Avatar uploaded to Supabase Storage successfully!');
        setTimeout(() => setUploadSuccessMsg(''), 4000);
      }
    } catch (err) {
      setErrorMsg(err.message || 'An unexpected error occurred during image upload.');
    } finally {
      setUploadingAvatar(false);
      // Reset file input so the same file can be re-selected if desired
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedFullName = fullName.trim();
    if (!trimmedFullName) {
      setErrorMsg('Display name is required.');
      return;
    }

    const cleanUsername = username.trim().toLowerCase().replace(/^@+/, '');
    if (!cleanUsername) {
      setErrorMsg('Username is required.');
      return;
    }

    if (cleanUsername.length < 3 || cleanUsername.length > 30) {
      setErrorMsg('Username must be between 3 and 30 characters.');
      return;
    }

    if (!/^[a-z0-9_]+$/.test(cleanUsername)) {
      setErrorMsg('Username can only contain lowercase letters, numbers, and underscores.');
      return;
    }

    setLoading(true);

    try {
      const { error } = await updateProfile({
        full_name: trimmedFullName,
        username: cleanUsername,
        bio: bio.trim(),
        city: city.trim(),
        avatar_url: avatarUrl.trim() || undefined,
      });

      if (error) {
        setErrorMsg(error.message || 'Failed to update profile.');
      } else {
        addNotification('Profile updated successfully!');
        onClose();
      }
    } catch (err) {
      setErrorMsg(err.message || 'An error occurred while saving your profile.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Error alert banner */}
      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-sm flex items-start justify-between gap-3 animate-in fade-in">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 mt-0.5 shrink-0" />
            <span className="leading-snug">{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg('')}
            className="text-xs font-semibold hover:underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Upload success banner */}
      {uploadSuccessMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2 animate-in fade-in">
          <Check className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{uploadSuccessMsg}</span>
        </div>
      )}

      {/* Avatar Section */}
      <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 space-y-3">
        <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
          Profile Photo
        </label>
        
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <div className="relative group">
            <Avatar 
              src={avatarUrl} 
              alt={fullName} 
              size="xl" 
              className="border-2 border-eco-500 shadow-md ring-4 ring-eco-50 dark:ring-eco-950/40" 
            />
            {uploadingAvatar && (
              <div className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center">
                <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              </div>
            )}
          </div>

          <div className="flex-1 w-full space-y-2 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                className="hidden"
                disabled={uploadingAvatar || loading}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingAvatar || loading}
                className="gap-1.5 text-xs font-semibold"
              >
                <Upload className="w-3.5 h-3.5 text-eco-600 dark:text-eco-400" />
                <span>{uploadingAvatar ? 'Uploading...' : 'Upload Photo'}</span>
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowUrlInput(prev => !prev)}
                className="text-xs text-slate-600 dark:text-slate-400 gap-1.5"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>{showUrlInput ? 'Hide URL' : 'Image URL'}</span>
              </Button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              JPG, PNG, WEBP, or SVG up to 5 MB. Stored securely in Supabase.
            </p>
          </div>
        </div>

        {/* Optional Direct URL Input */}
        {showUrlInput && (
          <div className="pt-2 animate-in fade-in">
            <div className="relative">
              <ImageIcon className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
              <input
                type="url"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="https://example.com/avatar.jpg"
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-eco-500"
              />
            </div>
          </div>
        )}

        {/* Quick Style Presets */}
        <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mb-2">
            <Sparkles className="w-3 h-3 text-eco-600 dark:text-eco-400" />
            <span>Or pick a vibrant color theme:</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {AVATAR_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => handleSelectPreset(preset.color)}
                className="w-7 h-7 rounded-full border-2 border-white dark:border-slate-800 shadow-sm transition-transform hover:scale-115 focus:outline-none focus:ring-2 focus:ring-eco-500 cursor-pointer"
                style={{ backgroundColor: `#${preset.color}` }}
                title={`${preset.name} theme`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Display Name */}
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
          Display Name <span className="text-red-500">*</span>
        </label>
        <div className="relative">
          <User className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Your full name"
            required
            maxLength={100}
            disabled={loading}
            className="w-full pl-10 pr-3.5 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-eco-500 text-sm disabled:opacity-60"
          />
        </div>
      </div>

      {/* Username */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
            Username <span className="text-red-500">*</span>
          </label>
          <span className="text-xs text-slate-400">3-30 characters</span>
        </div>
        <div className="relative">
          <AtSign className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
            placeholder="unique_username"
            required
            minLength={3}
            maxLength={30}
            disabled={loading}
            className="w-full pl-10 pr-3.5 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-eco-500 text-sm disabled:opacity-60"
          />
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Your public NisargConnect handle: @{username || 'username'}
        </p>
      </div>

      {/* City / Location */}
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
          City / Region
        </label>
        <div className="relative">
          <MapPin className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="e.g. Pune, Maharashtra"
            maxLength={100}
            disabled={loading}
            className="w-full pl-10 pr-3.5 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-eco-500 text-sm disabled:opacity-60"
          />
        </div>
      </div>

      {/* Bio */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
            Bio
          </label>
          <span className="text-xs text-slate-400">{bio.length}/250</span>
        </div>
        <div className="relative">
          <FileText className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value.slice(0, 250))}
            placeholder="Tell the community about your environmental activities, interests, and eco initiatives..."
            rows={3}
            disabled={loading}
            className="w-full pl-10 pr-3.5 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-eco-500 text-sm resize-none disabled:opacity-60"
          />
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
        <Button 
          type="button" 
          variant="ghost" 
          onClick={onClose} 
          disabled={loading || uploadingAvatar}
        >
          Cancel
        </Button>
        <Button 
          type="submit" 
          disabled={loading || uploadingAvatar} 
          className="gap-2 px-6"
        >
          {loading ? (
            <>
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>Saving...</span>
            </>
          ) : (
            <>
              <Check className="w-4 h-4" />
              <span>Save Changes</span>
            </>
          )}
        </Button>
      </div>
    </form>
  );
};

export const EditProfileModal = ({ isOpen, onClose, currentProfile }) => {
  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Edit Profile">
      <EditProfileForm currentProfile={currentProfile} onClose={onClose} />
    </Modal>
  );
};
