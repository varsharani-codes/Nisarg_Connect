import { useState, useRef } from 'react';
import { Target, Image as ImageIcon, X, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { useAppContext } from '../../context/AppContext';

const CAMPAIGN_CATEGORIES = [
  'Reforestation',
  'Cleanups',
  'Conservation',
  'Renewable Energy',
  'Waste Reduction'
];

export const CreateCampaignModal = ({ isOpen, onClose }) => {
  const { createCampaign, user, isDemoMode } = useAppContext();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CAMPAIGN_CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [goal, setGoal] = useState(1000);
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [imageUrl, setImageUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);

  const fileInputRef = useRef(null);

  const resetForm = () => {
    setTitle('');
    setCategory(CAMPAIGN_CATEGORIES[0]);
    setDescription('');
    setGoal(1000);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImageFile(null);
    setPreviewUrl(null);
    setImageUrl('');
    setErrorMsg('');
    setIsSuccess(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleClose = () => {
    if (isSubmitting) return;
    resetForm();
    onClose();
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg('');

    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid image file (PNG, JPG, WEBP, GIF).');
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      setErrorMsg('Image size exceeds 8 MB. Please choose a smaller photo.');
      return;
    }

    setImageFile(file);
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
  };

  const handleRemoveImage = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImageFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!user && !isDemoMode) {
      setErrorMsg('Please sign in to launch an environmental campaign.');
      return;
    }

    const trimmedTitle = title.trim();
    if (!trimmedTitle || trimmedTitle.length < 3) {
      setErrorMsg('Please provide a descriptive title for your campaign (minimum 3 characters).');
      return;
    }

    const trimmedDesc = description.trim();
    if (!trimmedDesc || trimmedDesc.length < 10) {
      setErrorMsg('Please provide a detailed campaign description (minimum 10 characters).');
      return;
    }

    const parsedGoal = Number(goal);
    if (isNaN(parsedGoal) || parsedGoal < 10) {
      setErrorMsg('Please set a participant goal of at least 10 people.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');

    try {
      await createCampaign({
        title: trimmedTitle,
        category,
        description: trimmedDesc,
        goal: parsedGoal,
        imageFile,
        imageUrl: imageUrl.trim() || undefined
      });

      setIsSuccess(true);
      setTimeout(() => {
        handleClose();
      }, 900);
    } catch (err) {
      console.error('[CreateCampaignModal] Error creating campaign:', err);
      setErrorMsg(err.message || 'Failed to create campaign. Please check your connection and retry.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Launch Environmental Campaign"
      className="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Error Notification */}
        {errorMsg && (
          <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900/80 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2.5 animate-in fade-in">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
            <span className="leading-relaxed">{errorMsg}</span>
          </div>
        )}

        {/* Success Confirmation */}
        {isSuccess && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-900/80 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2.5 animate-in fade-in">
            <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
            <span className="font-semibold">Campaign launched successfully! Adding to movements...</span>
          </div>
        )}

        {/* Campaign Title */}
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
            Campaign Title <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., #BeatPlasticPollution Pune"
            maxLength={100}
            disabled={isSubmitting}
            className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-[#223528] bg-slate-50 dark:bg-[#18271e] text-slate-900 dark:text-white placeholder:text-slate-400 text-sm focus:outline-hidden focus:ring-2 focus:ring-eco-500 transition-all disabled:opacity-60"
            required
          />
        </div>

        {/* Category Selector */}
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
            Action Category
          </label>
          <div className="flex flex-wrap gap-2">
            {CAMPAIGN_CATEGORIES.map(cat => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                disabled={isSubmitting}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  category === cat
                    ? 'bg-eco-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-[#18271e] text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-[#203328]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
            Description & Movement Mission <span className="text-rose-500">*</span>
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the campaign objectives, timelines, and how citizens across Maharashtra can participate..."
            rows={4}
            maxLength={1000}
            disabled={isSubmitting}
            className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-[#223528] bg-slate-50 dark:bg-[#18271e] text-slate-900 dark:text-white placeholder:text-slate-400 text-sm focus:outline-hidden focus:ring-2 focus:ring-eco-500 transition-all resize-none disabled:opacity-60"
            required
          />
          <div className="flex justify-end text-[11px] text-slate-400 mt-1">
            {description.length}/1000
          </div>
        </div>

        {/* Target Goal */}
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
            Participant Target Goal <span className="text-rose-500">*</span>
          </label>
          <div className="flex items-center gap-3">
            <input
              type="number"
              min={10}
              max={1000000}
              step={50}
              value={goal}
              onChange={(e) => setGoal(Number(e.target.value))}
              disabled={isSubmitting}
              className="w-40 px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-[#223528] bg-slate-50 dark:bg-[#18271e] text-slate-900 dark:text-white text-sm focus:outline-hidden focus:ring-2 focus:ring-eco-500 transition-all disabled:opacity-60"
              required
            />
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              active participants to reach the collective target
            </span>
          </div>
        </div>

        {/* Cover Photo Upload */}
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
            Cover Photo (Optional)
          </label>
          
          {previewUrl ? (
            <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 h-36 bg-slate-100 dark:bg-slate-900">
              <img
                src={previewUrl}
                alt="Campaign preview"
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={handleRemoveImage}
                disabled={isSubmitting}
                className="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-slate-950/70 text-white hover:bg-slate-950 transition-colors cursor-pointer"
                aria-label="Remove image"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-200 dark:border-[#223528] hover:border-eco-500 dark:hover:border-eco-500 rounded-2xl p-4 text-center cursor-pointer transition-colors bg-slate-50/50 dark:bg-[#18271e]/50"
              >
                <ImageIcon className="w-6 h-6 mx-auto mb-1.5 text-slate-400" />
                <span className="text-xs font-semibold text-eco-700 dark:text-eco-400">
                  Upload cover photo
                </span>
                <span className="block text-[11px] text-slate-400 mt-0.5">
                  PNG, JPG, WEBP up to 8 MB
                </span>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                disabled={isSubmitting}
                className="hidden"
              />
            </div>
          )}
        </div>

        {/* Actions Footer */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            disabled={isSubmitting}
            className="rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
          >
            Cancel
          </Button>

          <Button
            type="submit"
            variant="primary"
            disabled={isSubmitting || isSuccess}
            className="rounded-xl px-5 py-2.5 text-xs font-semibold gap-2 shadow-xs cursor-pointer min-h-[40px]"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Launching...</span>
              </>
            ) : (
              <>
                <Target className="w-4 h-4" />
                <span>Launch Movement</span>
              </>
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

