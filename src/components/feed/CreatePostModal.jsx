import { useState, useRef, useEffect } from 'react';
import {
  X,
  Image as ImageIcon,
  Leaf,
  MapPin,
  AlertCircle,
  Send
} from 'lucide-react';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { useAppContext } from '../../context/AppContext';

const PUNE_PRESET_LOCATIONS = [
  'Vetal Tekdi, Pune',
  'Pashan Lake, Pune',
  'Kothrud, Pune',
  'Baner, Pune',
  'PCMC, Pune',
  'Taljai Hills, Pune'
];

const CATEGORIES = [
  'General',
  'Tree Plantation',
  'Water Conservation',
  'Plastic Pollution',
  'Renewable Energy',
  'Waste Management',
  'Climate Change',
  'Wildlife Protection',
  'Eco Tips'
];

const NATURE_EMOJIS = ['🌱', '🌳', '🍃', '🌊', '☀️', '♻️', '🚴', '🔋'];

export const CreatePostModal = ({ isOpen, onClose }) => {
  const { 
    user, 
    activeUser, 
    addPost, 
    setSelectedCategory, 
    setSearchQuery 
  } = useAppContext();

  const [content, setContent] = useState('');
  const [category, setCategory] = useState('Tree Plantation');
  const [location, setLocation] = useState('Pune, Maharashtra');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fileInputRef = useRef(null);
  const captionRef = useRef(null);

  const currentUser = activeUser || user;

  // Cleanup object URL
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  // Keyboard close
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg('');

    const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!file || !ALLOWED_TYPES.includes(file.type)) {
      setErrorMsg('Please select a valid photo (JPEG, PNG, WEBP, GIF). SVG files are not supported.');
      return;
    }

    const MAX_SIZE = 10 * 1024 * 1024; // 10 MB
    if (file.size > MAX_SIZE) {
      setErrorMsg('Selected image exceeds 10 MB. Please pick a smaller photo.');
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setSelectedFile(file);
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
  };

  const handleRemoveImage = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleEmojiInsert = (emoji) => {
    setContent(prev => `${prev}${emoji}`);
    captionRef.current?.focus();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return; // Prevent double clicks and duplicate submissions

    setErrorMsg('');

    const trimmed = content.trim();
    if (!trimmed) {
      setErrorMsg('Please write an environmental caption for your post.');
      captionRef.current?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      const { data, error } = await addPost({
        content: trimmed,
        category,
        imageFile: selectedFile,
        location: location.trim() || 'Pune, Maharashtra'
      });

      if (error) {
        // Keep modal open, preserve user input, display clear failure message
        setErrorMsg(error.message || 'Your post could not be published. Please try again.');
        return;
      }

      if (data) {
        // Success verified from database
        setContent('');
        setCategory('Tree Plantation');
        setLocation('Pune, Maharashtra');
        handleRemoveImage();
        setErrorMsg('');

        // Reset feed filters to ensure the new post is immediately visible on top
        if (setSelectedCategory) setSelectedCategory('All');
        if (setSearchQuery) setSearchQuery('');

        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }

        onClose();
      }
    } catch (err) {
      setErrorMsg(err.message || 'An unexpected error occurred while publishing. Your post was not published.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Create New Environmental Post"
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-2xl rounded-3xl bg-white dark:bg-[#121c16] border border-[#e2e6de] dark:border-[#223528] shadow-2xl overflow-hidden my-6">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-emerald-600 via-eco-400 to-teal-400 p-0.5 flex items-center justify-center">
              <div className="w-full h-full rounded-full bg-white dark:bg-[#121c16] flex items-center justify-center text-eco-600 dark:text-eco-400">
                <Leaf className="w-4 h-4" />
              </div>
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                Create New Post
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Share an eco-action, sapling planted, or environmental update
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close create post modal"
            className="w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4">
          {/* Author info snippet */}
          <div className="flex items-center gap-3">
            <div className="p-0.5 rounded-full bg-gradient-to-tr from-emerald-600 via-eco-400 to-teal-400">
              <div className="p-0.5 rounded-full bg-white dark:bg-[#121c16]">
                <Avatar
                  src={currentUser?.avatar}
                  alt={currentUser?.name || 'You'}
                  size="sm"
                  className="w-8 h-8 rounded-full object-cover"
                />
              </div>
            </div>
            <div>
              <span className="font-semibold text-xs sm:text-sm text-slate-900 dark:text-white">
                {currentUser?.name || 'Eco Champion'}
              </span>
              <span className="text-[11px] text-slate-400 block">
                Posting to Community Feed
              </span>
            </div>
          </div>

          {/* Photo Preview or Dropzone */}
          <div>
            {previewUrl ? (
              <div className="relative w-full h-56 sm:h-64 rounded-2xl overflow-hidden bg-slate-950 border border-slate-200 dark:border-slate-800 group">
                <img
                  src={previewUrl}
                  alt="Selected upload preview"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  disabled={isSubmitting}
                  className="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-black/70 hover:bg-black text-white transition-all shadow-md cursor-pointer"
                  title="Remove photo"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="absolute bottom-2 left-2 px-2.5 py-1 rounded-md bg-black/70 text-white text-[11px] backdrop-blur-sm truncate max-w-[80%]">
                  {selectedFile?.name} ({(selectedFile?.size / 1024).toFixed(0)} KB)
                </div>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-36 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800 hover:border-eco-500 dark:hover:border-eco-500 bg-slate-50/50 dark:bg-slate-900/40 hover:bg-eco-50/20 dark:hover:bg-eco-950/20 transition-all flex flex-col items-center justify-center gap-2 cursor-pointer group"
              >
                <div className="w-10 h-10 rounded-full bg-eco-100 dark:bg-eco-900/40 text-eco-600 dark:text-eco-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <ImageIcon className="w-5 h-5" />
                </div>
                <div className="text-center">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 group-hover:text-eco-600">
                    Add photos or drag & drop
                  </span>
                  <p className="text-[11px] text-slate-400">
                    PNG, JPG, WEBP up to 10 MB
                  </p>
                </div>
              </div>
            )}

            <input
              type="file"
              ref={fileInputRef}
              onChange={handleImageSelect}
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
            />
          </div>

          {/* Caption Area */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Caption *
              </label>
              <span className="text-[11px] text-slate-400">
                {content.length}/500
              </span>
            </div>
            <textarea
              ref={captionRef}
              rows={3}
              value={content}
              maxLength={500}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Describe your environmental action, saplings planted, clean energy milestone, or eco tip..."
              className="w-full text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-eco-500 resize-none leading-relaxed"
              required
            />

            {/* Quick Emoji Bar */}
            <div className="flex items-center gap-1.5 mt-1.5">
              <span className="text-[10px] text-slate-400 mr-1">Quick Emojis:</span>
              {NATURE_EMOJIS.map(emoji => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => handleEmojiInsert(emoji)}
                  className="text-sm hover:scale-125 transition-transform cursor-pointer p-0.5"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          {/* Category & Location Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Eco Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-eco-500 cursor-pointer"
              >
                {CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Location
              </label>
              <div className="relative">
                <MapPin className="w-3.5 h-3.5 absolute left-2.5 top-3 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Vetal Tekdi, Pune"
                  className="w-full text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-8 pr-2.5 py-2.5 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-eco-500"
                />
              </div>
            </div>
          </div>

          {/* Quick Pune Location Suggestions */}
          <div>
            <span className="text-[10px] text-slate-400 block mb-1">
              Suggested Pune locations:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {PUNE_PRESET_LOCATIONS.map(loc => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => setLocation(loc)}
                  className={`text-[11px] px-2.5 py-0.5 rounded-full border transition-all cursor-pointer ${
                    location === loc
                      ? 'bg-eco-600 text-white border-eco-600'
                      : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-eco-500'
                  }`}
                >
                  {loc}
                </button>
              ))}
            </div>
          </div>

          {/* Error Message */}
          {errorMsg && (
            <div className="p-3 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-xs text-red-600 dark:text-red-400 flex items-start gap-2.5 animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="flex-1 leading-relaxed">
                <span className="font-semibold block text-red-700 dark:text-red-300">
                  Post not published
                </span>
                <span>{errorMsg}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorMsg('')}
                className="text-[11px] font-semibold text-red-700 dark:text-red-300 hover:underline cursor-pointer shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
            <Button
              type="button"
              variant="ghost"
              size="md"
              onClick={onClose}
              disabled={isSubmitting}
              className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 w-full sm:w-auto cursor-pointer"
            >
              Cancel
            </Button>
            <button
              type="submit"
              disabled={isSubmitting || !content.trim()}
              aria-label="Post to Community Feed"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-eco-600 hover:bg-eco-700 active:bg-eco-800 text-white font-semibold text-xs sm:text-sm rounded-full px-7 py-2.5 min-h-[44px] shadow-sm hover:shadow-md transition-all focus:outline-none focus:ring-2 focus:ring-eco-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Publishing...</span>
                </>
              ) : (
                <>
                  <span>Post</span>
                  <Send className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
