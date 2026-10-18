import { useState } from 'react';
import { Trash2, Droplets, TreePine, Wind, VolumeX, Ban, Upload, MapPin } from 'lucide-react';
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
  const { isReportModalOpen, setReportModalOpen } = useAppContext();
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selectedCategory || !description || !location) return;

    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setIsSuccess(true);
      setTimeout(() => {
        setIsSuccess(false);
        setReportModalOpen(false);
        setSelectedCategory(null);
        setDescription('');
        setLocation('');
      }, 2000);
    }, 1000);
  };

  if (!isReportModalOpen) return null;

  return (
    <Modal 
      isOpen={isReportModalOpen} 
      onClose={() => setReportModalOpen(false)}
      title="Report an Environmental Issue"
    >
      {isSuccess ? (
        <div className="flex flex-col items-center justify-center py-8 text-center animate-in zoom-in duration-300">
          <div className="w-16 h-16 bg-eco-100 dark:bg-eco-900/50 rounded-full flex items-center justify-center mb-4">
            <span className="text-3xl">✓</span>
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Issue reported successfully</h3>
          <p className="text-slate-500 dark:text-slate-400">
            Thank you for bringing this to our attention. Let's create change together.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
              Issue Type
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {ISSUE_CATEGORIES.map(category => {
                const Icon = category.icon;
                const isSelected = selectedCategory === category.id;
                return (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => setSelectedCategory(category.id)}
                    className={`flex flex-col items-center justify-center p-3 rounded-xl border-2 transition-all duration-200 ${
                      isSelected 
                        ? 'border-earth-500 bg-earth-50 dark:bg-earth-900/20 text-earth-700 dark:text-earth-400' 
                        : 'border-slate-200 dark:border-slate-700 hover:border-earth-300 dark:hover:border-earth-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-6 h-6 mb-2" />
                    <span className="text-xs font-semibold text-center leading-tight">{category.title}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Location
            </label>
            <div className="relative">
              <MapPin className="absolute left-3 top-2.5 w-5 h-5 text-slate-400" />
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Where is this issue?"
                className="w-full pl-10 pr-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-earth-500 outline-none transition-all"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the environmental issue..."
              rows={3}
              className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-earth-500 outline-none transition-all resize-none"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Optional Image
            </label>
            <div className="w-full border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-4 flex flex-col items-center justify-center text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition-colors">
              <Upload className="w-6 h-6 mb-2" />
              <span className="text-xs">Click to upload photo</span>
            </div>
          </div>

          <Button 
            type="submit" 
            disabled={!selectedCategory || !description || !location || isSubmitting}
            className="w-full bg-earth-600 hover:bg-earth-700 text-white"
          >
            {isSubmitting ? 'Submitting...' : 'Submit Report'}
          </Button>
        </form>
      )}
    </Modal>
  );
};
