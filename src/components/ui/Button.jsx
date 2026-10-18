import { forwardRef } from 'react';
import { cn } from '../../utils/cn';

export const Button = forwardRef(({ className, variant = 'primary', size = 'md', children, ...props }, ref) => {
  const variants = {
    primary: 'bg-gradient-to-r from-eco-600 to-eco-700 hover:from-eco-700 hover:to-eco-800 text-white shadow-sm shadow-eco-900/15 hover:shadow-md hover:shadow-eco-900/25',
    secondary: 'bg-eco-50 text-eco-900 hover:bg-eco-100/90 dark:bg-[#1a2c21] dark:text-eco-200 dark:hover:bg-[#233a2c] border border-eco-200/80 dark:border-eco-800/70 shadow-xs',
    outline: 'border border-eco-600/80 text-eco-700 hover:bg-eco-50/70 hover:border-eco-700 dark:border-eco-500/80 dark:text-eco-300 dark:hover:bg-eco-950/40',
    ghost: 'text-slate-700 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#18271e] dark:hover:text-white',
    danger: 'bg-red-600 text-white hover:bg-red-700 shadow-sm shadow-red-900/15',
    earth: 'bg-earth-100 text-earth-900 hover:bg-earth-200/90 dark:bg-[#2b1f18] dark:text-earth-200 dark:hover:bg-[#392a20] border border-earth-200/70 dark:border-earth-800/70 shadow-xs'
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-xs sm:text-sm font-medium min-h-[34px]',
    md: 'px-4 py-2 text-sm font-medium min-h-[40px]',
    lg: 'px-6 py-2.5 text-base font-semibold min-h-[46px]',
    icon: 'p-2 min-w-[36px] min-h-[36px]'
  };

  return (
    <button
      ref={ref}
      className={cn(
        'inline-flex items-center justify-center rounded-full font-medium transition-all duration-200 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-eco-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0b130e] disabled:opacity-50 disabled:pointer-events-none cursor-pointer',
        variants[variant] || variants.primary,
        sizes[size] || sizes.md,
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
});
Button.displayName = 'Button';

