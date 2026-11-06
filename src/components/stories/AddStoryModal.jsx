import { useState, useRef } from 'react';
import { X, Upload, Sparkles, MapPin, AlertCircle, CheckCircle } from 'lucide-react';
import { Button } from '../ui/Button';
import { useAppContext } from '../../context/AppContext';

const PRESET_STORY_IMAGES = [
  {
    label: '🌳 Urban Tree Care',
    url: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=900&q=85',
    category: '🌳 Reforestation',
    location: 'Vetal Tekdi, Pune'
  },
  {
    label: '🚴 Clean Commute',
    url: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=900&q=85',
    category: '🚌 Green Transit',
    location: 'Shivajinagar, Pune'
  },
  {
    label: '⚡ Clean Solar Energy',
    url: 'https://images.unsplash.com/photo-1509391366360-1f9509e92eff?w=900&q=85',
    category: '⚡ Solar Energy',
    location: 'Baner, Pune'
  },
  {
    label: '🌊 River Cleanup',
    url: 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=900&q=85',
    category: '💧 Water Conservation',
    location: 'Mula-Mutha Riverbank, Pune'
  }
];

const CATEGORIES = [
  '🌳 Reforestation',
  '💧 Water Conservation',
  '⚡ Solar Energy',
  '🚌 Green Transit',
  '♻️ Waste Segregation',
  '🍃 Clean Air Dispatch',
  '🌱 Terrace Gardening'
];

export const AddStoryModal = ({ isOpen, onClose }) => {
  const { addStory, addNotification } = useAppContext();

  const [imageUrl, setImageUrl] = useState(PRESET_STORY_IMAGES[0].url);
  const [caption, setCaption] = useState('');
  const [location, setLocation] = useState(PRESET_STORY_IMAGES[0].location);
  const [category, setCategory] = useState(PRESET_STORY_IMAGES[0].category);
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select an image file (PNG, JPG, WEBP).');
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      setError('Image must be under 8 MB.');
      return;
    }

    setError(null);
    const objectUrl = URL.createObjectURL(file);
    setImageUrl(objectUrl);
  };

  const handleSelectPreset = (preset) => {
    setImageUrl(preset.url);
    setCategory(preset.category);
    setLocation(preset.location);
    setError(null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError(null);

    if (!imageUrl) {
      setError('Please choose or upload a story photo.');
      return;
    }

    if (!caption.trim()) {
      setError('Please write a short caption for your eco story.');
      return;
    }

    setIsSubmitting(true);
    try {
      addStory({
        imageUrl,
        caption: caption.trim(),
        location: location.trim() || 'Pune, Maharashtra',
        category: category || '🌱 Eco Action'
      });

      addNotification('Story added to community stories bar!');
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not add story.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add Environmental Story"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-lg rounded-3xl bg-white dark:bg-[#121c16] border border-[#e2e6de] dark:border-[#223528] shadow-2xl overflow-hidden my-6">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-emerald-600 via-eco-400 to-teal-400 p-0.5 flex items-center justify-center">
              <div className="w-full h-full rounded-full bg-white dark:bg-[#121c16] flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-eco-600 dark:text-eco-400" />
              </div>
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                Add to Your Story
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                24-Hour Environmental Visual Update
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close add story modal"
            className="w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Informative Note Badge: Transparent and clear */}
        <div className="mx-4 sm:mx-5 mt-4 p-2.5 rounded-xl bg-eco-50 dark:bg-eco-950/30 border border-eco-200/80 dark:border-eco-900/50 flex items-start gap-2 text-xs text-eco-900 dark:text-eco-200">
          <CheckCircle className="w-4 h-4 text-eco-600 shrink-0 mt-0.5" />
          <span>
            <strong>Session Story:</strong> Your story appears instantly at the front of the community stories bar for this browser session.
          </span>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4">
          {/* Photo Preview & Upload */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Story Photo
            </label>

            {/* Image Preview Window */}
            <div className="relative w-full h-48 rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 group">
              <img
                src={imageUrl}
                alt="Story preview"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs gap-1.5 bg-white/90 text-slate-900 hover:bg-white"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Replace Photo</span>
                </Button>
              </div>
            </div>

            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/*"
              className="hidden"
            />

            {/* Quick Nature Presets */}
            <div className="mt-2.5">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block mb-1">
                Or pick a community topic preset:
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {PRESET_STORY_IMAGES.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={`text-left p-1.5 rounded-lg text-xs transition-all border cursor-pointer truncate ${
                      imageUrl === preset.url
                        ? 'border-eco-500 bg-eco-50 dark:bg-eco-950/40 text-eco-800 dark:text-eco-300 font-semibold'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Caption Textarea */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Story Caption *
            </label>
            <textarea
              rows={2}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="What environmental action are you sharing today? 🌱"
              className="w-full text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 p-2.5 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-eco-500 resize-none"
              required
            />
          </div>

          {/* Location & Category Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Location
              </label>
              <div className="relative">
                <MapPin className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Pashan, Pune"
                  className="w-full text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 pl-8 pr-2.5 py-2 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-eco-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 p-2 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-eco-500 cursor-pointer"
              >
                {CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 text-xs text-red-600 dark:text-red-400 flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClose}
              disabled={isSubmitting}
              className="text-xs text-slate-600 dark:text-slate-400"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={isSubmitting || !caption.trim()}
              className="text-xs font-semibold px-4"
            >
              {isSubmitting ? 'Publishing...' : 'Share to Story'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
