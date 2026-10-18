import { forwardRef } from 'react';
import { cn } from '../../utils/cn';

export const Card = forwardRef(({ className, children, hoverable = false, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn(
        'bg-white/95 dark:bg-[#121c16]/95 backdrop-blur-md border border-[#e6e9e1] dark:border-[#1e2f24] shadow-[0_2px_12px_rgba(20,40,25,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.35)] rounded-2xl p-4 md:p-6 transition-all duration-200',
        hoverable && 'hover:shadow-[0_8px_24px_rgba(20,40,25,0.08)] hover:-translate-y-0.5 dark:hover:shadow-[0_8px_28px_rgba(0,0,0,0.5)] hover:border-eco-300/80 dark:hover:border-eco-700/60',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
});
Card.displayName = 'Card';

