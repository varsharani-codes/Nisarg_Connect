import { useState } from 'react';
import { TreePine, Bus, Ban, Droplets, Recycle, Trash2 } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { useAppContext } from '../../context/AppContext';
import { ACTION_TYPES } from '../../data/mockData';
import { cn } from '../../utils/cn';

const ICONS = {
  TreePine, Bus, Ban, Droplets, Recycle, Trash2
};

export const EcoActionModal = () => {
  const { isActionModalOpen, setActionModalOpen, recordAction } = useAppContext();
  const [selectedActionId, setSelectedActionId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleClose = () => {
    if (isSubmitting) return;
    setActionModalOpen(false);
    setTimeout(() => setSelectedActionId(null), 200);
  };

  const handleRecord = async () => {
    const action = ACTION_TYPES.find(a => a.id === selectedActionId);
    if (action && !isSubmitting) {
      setIsSubmitting(true);
      try {
        await recordAction(action);
      } finally {
        setIsSubmitting(false);
        setTimeout(() => setSelectedActionId(null), 200);
      }
    }
  };

  return (
    <Modal 
      isOpen={isActionModalOpen} 
      onClose={handleClose}
      title="Record EcoAction"
    >
      <div className="mb-6">
        <p className="text-slate-500 dark:text-slate-400 mb-4 text-sm">
          What positive impact did you make for the environment today?
        </p>
        
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {ACTION_TYPES.map((action) => {
            const Icon = ICONS[action.icon] || TreePine;
            const isSelected = selectedActionId === action.id;
            
            return (
              <button
                key={action.id}
                onClick={() => setSelectedActionId(action.id)}
                className={cn(
                  "flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all duration-200 text-center gap-2",
                  isSelected 
                    ? "border-eco-500 bg-eco-50 dark:bg-eco-900/30 text-eco-700 dark:text-eco-300 shadow-sm scale-[0.98]"
                    : "border-slate-100 dark:border-slate-800 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-200 dark:hover:border-slate-700"
                )}
              >
                <Icon className={cn("w-6 h-6", isSelected ? "text-eco-600 dark:text-eco-400" : "")} />
                <span className="text-xs font-semibold leading-tight">{action.title}</span>
                <span className="text-[10px] bg-slate-200/50 dark:bg-slate-700/50 px-2 py-0.5 rounded-full font-medium">+{action.points} pts</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-3">
        <Button variant="ghost" onClick={handleClose}>
          Cancel
        </Button>
        <Button 
          variant="primary" 
          disabled={!selectedActionId || isSubmitting}
          onClick={handleRecord}
          className="bg-gradient-to-r from-eco-500 to-eco-600 hover:from-eco-600 hover:to-eco-700 shadow-md shadow-eco-500/20 px-6"
        >
          {isSubmitting ? 'Recording...' : 'Record Action'}
        </Button>
      </div>
    </Modal>
  );
};
