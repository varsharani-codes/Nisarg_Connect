import { useState, useRef } from 'react';
import { TreePine, Bus, Ban, Droplets, Recycle, Trash2, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { useAppContext } from '../../context/AppContext';
import { ACTION_TYPES } from '../../data/mockData';
import { cn } from '../../utils/cn';

const ICONS = {
  TreePine, Bus, Ban, Droplets, Recycle, Trash2
};

export const EcoActionModal = () => {
  const { isActionModalOpen, setActionModalOpen, recordAction, user } = useAppContext();
  const [selectedActionId, setSelectedActionId] = useState(null);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [successFeedback, setSuccessFeedback] = useState(null);
  
  // Scoped submission intent token: preserved on retry, reset on deliberate new submission
  const submissionAttemptIdRef = useRef(null);

  const resetState = () => {
    setSelectedActionId(null);
    setNotes('');
    setErrorMessage(null);
    setSuccessFeedback(null);
    setIsSubmitting(false);
    submissionAttemptIdRef.current = null;
  };

  const handleClose = () => {
    if (isSubmitting) return;
    setActionModalOpen(false);
    setTimeout(resetState, 200);
  };

  const handleRecord = async () => {
    const action = ACTION_TYPES.find(a => a.id === selectedActionId);
    if (!action || isSubmitting) return;

    if (!user) {
      setErrorMessage('Please sign in or create an account to record your eco actions and earn points.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    // If this is a new submission attempt, generate fresh token; if retrying after error, retain existing
    if (!submissionAttemptIdRef.current) {
      submissionAttemptIdRef.current = `sub_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    }

    try {
      const payload = {
        ...action,
        notes: notes.trim(),
        clientSubmissionId: submissionAttemptIdRef.current,
      };

      const result = await recordAction(payload, { clientSubmissionId: submissionAttemptIdRef.current });

      if (result?.error) {
        setErrorMessage(result.error.message || 'Failed to record eco action. Please try again.');
        setIsSubmitting(false);
        // Do NOT reset submissionAttemptIdRef here so clicking Record/Retry reuses the exact same key
        return;
      }

      setSuccessFeedback({
        title: action.title,
        points: action.points,
      });

      // Brief pause to display the success confirmation before modal closes
      setTimeout(() => {
        setActionModalOpen(false);
        setTimeout(resetState, 250);
      }, 900);
    } catch (err) {
      setErrorMessage(err.message || 'An unexpected error occurred while saving your action.');
      setIsSubmitting(false);
      // Retain submissionAttemptIdRef for retry
    }
  };

  const selectedAction = ACTION_TYPES.find(a => a.id === selectedActionId);

  return (
    <Modal 
      isOpen={isActionModalOpen} 
      onClose={handleClose}
      title="Record EcoAction"
    >
      {/* Success banner confirmation */}
      {successFeedback ? (
        <div className="py-8 flex flex-col items-center justify-center text-center space-y-3">
          <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-800 flex items-center justify-center text-emerald-600 dark:text-emerald-400 animate-in zoom-in-75 duration-200">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <div>
            <h4 className="text-base font-bold text-slate-900 dark:text-white">
              Action Recorded!
            </h4>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              {successFeedback.title}
            </p>
            <span className="inline-block mt-2 text-xs font-bold bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 px-3 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
              +{successFeedback.points} Eco Points Earned
            </span>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Unauthenticated notice */}
          {!user && (
            <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <span>You are viewing in guest mode. Sign in to sync your verified actions and build your environmental impact score.</span>
            </div>
          )}

          {/* Error banner */}
          {errorMessage && (
            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
              <div className="flex-1">
                <p className="font-semibold">Submission failed</p>
                <p className="mt-0.5">{errorMessage}</p>
              </div>
            </div>
          )}

          <div>
            <p className="text-slate-600 dark:text-slate-400 mb-3 text-sm">
              What positive impact did you make for the environment today?
            </p>
            
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {ACTION_TYPES.map((action) => {
                const Icon = ICONS[action.icon] || TreePine;
                const isSelected = selectedActionId === action.id;
                
                return (
                  <button
                    key={action.id}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => {
                      setSelectedActionId(action.id);
                      setErrorMessage(null);
                    }}
                    className={cn(
                      "flex flex-col items-center justify-center p-3.5 rounded-2xl border-2 transition-all duration-200 text-center gap-2 cursor-pointer disabled:opacity-50",
                      isSelected 
                        ? "border-eco-600 bg-eco-50/80 dark:bg-eco-950/40 text-eco-900 dark:text-eco-200 shadow-xs scale-[0.98]"
                        : "border-[#e4e7df] dark:border-[#223528] bg-white dark:bg-[#121c16] hover:bg-slate-50 dark:hover:bg-[#152219] text-slate-600 dark:text-slate-400 hover:border-eco-300 dark:hover:border-eco-800"
                    )}
                  >
                    <Icon className={cn("w-6 h-6", isSelected ? "text-eco-600 dark:text-eco-400" : "text-slate-500 dark:text-slate-400")} />
                    <span className="text-xs font-semibold leading-tight">{action.title}</span>
                    <span className="text-[10px] bg-eco-100 dark:bg-eco-950/70 text-eco-800 dark:text-eco-300 px-2.5 py-0.5 rounded-full font-bold">
                      +{action.points} pts
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional notes input */}
          {selectedAction && (
            <div className="space-y-1.5 animate-in fade-in-50 duration-150">
              <label htmlFor="action-notes" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Action Details & Location <span className="font-normal text-slate-400">(Optional)</span>
              </label>
              <input
                id="action-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={100}
                placeholder="e.g. 2 neem saplings near Vetal Tekdi, Pune"
                disabled={isSubmitting}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#16231a] text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-eco-500"
              />
              <div className="flex justify-between text-[10px] text-slate-400 px-1">
                <span>Earns +{selectedAction.points} verified eco points</span>
                <span>{notes.length}/100</span>
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-[#eef0eb] dark:border-[#1d2d22] flex justify-end gap-3">
            <Button variant="ghost" onClick={handleClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button 
              variant="primary" 
              disabled={!selectedActionId || isSubmitting}
              onClick={handleRecord}
              className="px-6 font-semibold flex items-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Recording...</span>
                </>
              ) : (
                'Record Action'
              )}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
};
