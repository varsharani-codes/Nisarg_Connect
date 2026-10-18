import { cn } from '../../utils/cn';

export const Badge = ({ children, variant = 'default', className }) => {
  const variants = {
    default: 'bg-eco-50 text-eco-800 border border-eco-200/80 dark:bg-eco-950/60 dark:text-eco-300 dark:border-eco-800/60',
    eco: 'bg-eco-50 text-eco-800 border border-eco-200/80 dark:bg-eco-950/60 dark:text-eco-300 dark:border-eco-800/60',
    secondary: 'bg-slate-100/90 text-slate-700 border border-slate-200/70 dark:bg-[#18271e] dark:text-slate-300 dark:border-[#263a2d]',
    earth: 'bg-earth-50 text-earth-800 border border-earth-200/80 dark:bg-earth-950/60 dark:text-earth-300 dark:border-earth-800/60',
    forest: 'bg-eco-700 text-white shadow-xs',
    amber: 'bg-amber-50 text-amber-800 border border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60',
    outline: 'border border-eco-600/70 text-eco-700 dark:border-eco-400 dark:text-eco-300 bg-transparent'
  };

  return (
    <span className={cn(
      'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold tracking-wide transition-colors',
      variants[variant] || variants.default,
      className
    )}>
      {children}
    </span>
  );
};

