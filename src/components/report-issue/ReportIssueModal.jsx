import { useState, useRef } from 'react';
import { Trash2, Droplets, TreePine, Wind, VolumeX, Ban, Upload, MapPin, X, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { useAppContext } from '../../context/AppContext';

const ISSUE_CATEGORIES = [
  { id: 'i1', title: 'Garbage Dump', icon: Trash2 },
  { id: 'i2', title: 'Water Pollution', icon: Droplets },
  { id: 'i3', title: 'Tree Cutting', icon: TreePine },
  { id: 'i4', title: 'Air Pollution', icon: Wind },
  { id: 'i5', title: 'Noise Pollution', icon: VolumeX },
  { id: 'i6', title: 'Plastic Waste', icon: Ban },
];

export const ReportIssueModal = () => {
  const { isReportModalOpen, setReportModalOpen, reportIssue } = useAppContext();
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fileInputRef = useRef(null);

  const resetForm = () => {
    setSelectedCategory(null);
    setDescription('');
    setLocation('');
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImageFile(null);
    setPreviewUrl(null);
    setErrorMsg('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleClose = () => {
    setReportModalOpen(false);
    resetForm();
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg('');

    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid image file (PNG, JPG, WEBP, GIF).');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('Image size exceeds 10 MB. Please choose a smaller photo.');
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
    if (!selectedCategory || !description.trim() || !location.trim()) {
      setErrorMsg('Please select an issue type and fill in all required fields.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');

    const categoryObj = ISSUE_CATEGORIES.find(c => c.id === selectedCategory);
    const categoryTitle = categoryObj?.title || 'General';

    try {
      await reportIssue({
        category: categoryTitle,
        description: description.trim(),
        location: location.trim(),
        imageFile,
      });

      setIsSuccess(true);
      setTimeout(() => {
        setIsSuccess(false);
        handleClose();
      }, 2000);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to submit report. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isReportModalOpen) return null;

  return (
    <Modal 
      isOpen={isReportModalOpen} 
      onClose={handleClose}
      title="Report an Environmental Issue"
    >
      {isSuccess ? (
        <div className="flex flex-col items-center justify-center py-8 text-center animate-in zoom-in duration-300">
          <div className="w-16 h-16 bg-eco-100 dark:bg-eco-900/50 rounded-full flex items-center justify-center mb-4 text-eco-600 dark:text-eco-400">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Issue Reported Successfully</h3>
          <p className="text-slate-500 dark:text-slate-400 text-sm max-w-sm mx-auto">
            Thank you for bringing this to our attention. Your report has been recorded to help track and resolve environmental issues.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2.5">
              Issue Type <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {ISSUE_CATEGORIES.map(category => {
                const Icon = category.icon;
                const isSelected = selectedCategory === category.id;
                return (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(category.id);
                      setErrorMsg('');
                    }}
                    className={`flex flex-col items-center justify-center p-3 rounded-xl border-2 transition-all duration-200 cursor-pointer ${
                      isSelected 
                        ? 'border-earth-500 bg-earth-50 dark:bg-earth-900/25 text-earth-800 dark:text-earth-300 shadow-xs' 
                        : 'border-slate-200 dark:border-slate-800 hover:border-earth-300 dark:hover:border-earth-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900/60'
                    }`}
                  >
                    <Icon className="w-5 h-5 mb-1.5" />
                    <span className="text-xs font-medium text-center leading-tight">{category.title}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Location <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <MapPin className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="City, locality, or landmark (e.g., Pune Riverside)"
                className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#121c16] text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-earth-500/70 transition-all"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Description <span className="text-red-500">*</span>
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the severity, duration, and details of the environmental issue..."
              rows={3}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#121c16] text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-earth-500/70 transition-all resize-none"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Attach Photo (Optional)
            </label>
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleImageChange} 
              accept="image/*" 
              className="hidden" 
            />

            {previewUrl ? (
              <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 h-36">
                <img src={previewUrl} alt="Issue preview" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  className="absolute top-2 right-2 p-1.5 rounded-full bg-slate-900/80 text-white hover:bg-red-600 transition-colors cursor-pointer"
                  title="Remove image"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="w-full border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-4 flex flex-col items-center justify-center text-slate-500 hover:text-earth-600 dark:hover:text-earth-400 hover:bg-earth-50/50 dark:hover:bg-earth-950/20 cursor-pointer transition-colors"
              >
                <Upload className="w-5 h-5 mb-1.5 text-slate-400" />
                <span className="text-xs font-medium">Click to upload photo evidence</span>
                <span className="text-[10px] text-slate-400 mt-0.5">PNG, JPG, WEBP up to 10 MB</span>
              </div>
            )}
          </div>

          <div className="pt-2">
            <Button 
              type="submit" 
              disabled={!selectedCategory || !description.trim() || !location.trim() || isSubmitting}
              className="w-full bg-gradient-to-r from-earth-600 to-earth-700 hover:from-earth-700 hover:to-earth-800 text-white font-medium py-2.5 rounded-xl shadow-xs disabled:opacity-50"
            >
              {isSubmitting ? 'Submitting Report...' : 'Submit Report'}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
};
