import { Leaf } from 'lucide-react';
import { Link } from 'react-router-dom';

export const Logo = ({ className = "" }) => {
  return (
    <Link to="/" className={`flex items-center gap-2.5 group ${className}`} aria-label="NisargConnect Home">
      <div className="relative flex items-center justify-center w-8 h-8 rounded-xl bg-gradient-to-br from-eco-600 to-eco-800 shadow-sm shadow-eco-900/20 shrink-0 transition-transform group-hover:scale-105">
        <Leaf className="w-4 h-4 text-white absolute -rotate-6" />
        <div className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-amber-400 rounded-full border border-white dark:border-[#0e1712]"></div>
        <div className="absolute -bottom-0.5 -left-0.5 w-2 h-2 bg-teal-300 rounded-full border border-white dark:border-[#0e1712]"></div>
      </div>
      <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-white hidden sm:block">
        Nisarg<span className="text-eco-600 dark:text-eco-400 font-extrabold">Connect</span>
      </span>
    </Link>
  );
};

