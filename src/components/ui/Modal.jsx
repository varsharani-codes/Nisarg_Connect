import { useEffect, useCallback } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Button } from './Button';

export const Modal = ({ isOpen, onClose, title, children, className }) => {
  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Escape' && onClose) {
      onClose();
    }
  }, [onClose]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      document.addEventListener('keydown', handleKeyDown);
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { 
      document.body.style.overflow = 'unset'; 
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, handleKeyDown]);

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div 
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />
      
      <div className={cn(
        "relative w-full max-w-lg bg-white dark:bg-[#121c16] rounded-3xl shadow-2xl overflow-hidden border border-[#e6e9e1] dark:border-[#223328] flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200",
        className
      )}>
        <div className="flex items-center justify-between p-4 sm:p-6 border-b border-[#eef0eb] dark:border-[#1d2d22]">
          <h2 id="modal-title" className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">{title}</h2>
          <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full hover:bg-slate-100 dark:hover:bg-[#1a2b20]" aria-label="Close modal">
            <X className="w-5 h-5" />
          </Button>
        </div>
        
        <div className="p-4 sm:p-6 overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
};

