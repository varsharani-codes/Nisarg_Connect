import { cn } from '../../utils/cn';

export const PageHeader = ({
  category,
  title,
  description,
  icon: Icon,
  actions,
  className,
}) => {
  return (
    <div
      className={cn(
        'bg-white dark:bg-[#121c16] rounded-3xl p-6 sm:p-7 border border-[#e2e6de] dark:border-[#223528] shadow-xs relative overflow-hidden mb-6 transition-all',
        className
      )}
    >
      {/* Decorative ambient flare */}
      <div className="absolute top-0 right-0 w-72 h-36 bg-gradient-to-bl from-eco-500/10 via-emerald-500/5 to-transparent rounded-bl-full pointer-events-none" />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
        <div className="max-w-2xl">
          {category && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-eco-50 dark:bg-eco-950/60 text-eco-700 dark:text-eco-400 border border-eco-200/80 dark:border-eco-900/60 mb-2.5">
              {category}
            </div>
          )}

          <div className="flex items-center gap-2.5">
            {Icon && (
              <div className="w-8 h-8 rounded-xl bg-eco-100 dark:bg-eco-950/80 text-eco-700 dark:text-eco-400 flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4" />
              </div>
            )}
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              {title}
            </h1>
          </div>

          {description && (
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
              {description}
            </p>
          )}
        </div>

        {actions && (
          <div className="flex items-center gap-2.5 shrink-0 self-start sm:self-auto">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
};
