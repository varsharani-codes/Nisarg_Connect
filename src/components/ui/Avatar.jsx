import { useState } from 'react';
import { cn } from '../../utils/cn';

export const Avatar = ({ src, alt, size = 'md', className }) => {
  const [hasError, setHasError] = useState(false);

  const sizes = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-xs sm:text-sm',
    lg: 'w-14 h-14 text-base font-semibold',
    xl: 'w-24 h-24 text-2xl font-bold'
  };

  const initials = (alt || '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase())
    .join('') || '🌱';

  return (
    <div className={cn(
      'relative rounded-full overflow-hidden shrink-0 border border-eco-200/80 dark:border-eco-900/60 bg-eco-50/90 dark:bg-[#18271e] select-none transition-transform',
      sizes[size],
      className
    )}>
      {src && !hasError ? (
        <img 
          src={src} 
          alt={alt || 'Avatar'} 
          onError={() => setHasError(true)}
          className="w-full h-full object-cover" 
          loading="lazy"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center font-medium text-eco-700 dark:text-eco-300">
          <span>{initials}</span>
        </div>
      )}
    </div>
  );
};

