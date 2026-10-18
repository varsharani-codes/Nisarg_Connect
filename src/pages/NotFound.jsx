import React from 'react';
import { Link } from 'react-router-dom';
import { Leaf, ArrowLeft } from 'lucide-react';
import { Button } from '../components/ui/Button';

export const NotFound = () => {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4 animate-in fade-in zoom-in duration-500">
      <div className="w-24 h-24 bg-eco-100 dark:bg-eco-900/30 rounded-full flex items-center justify-center mb-6 text-eco-600 dark:text-eco-400">
        <Leaf className="w-12 h-12" />
      </div>
      <h1 className="text-4xl md:text-5xl font-bold text-slate-900 dark:text-white mb-4">
        404
      </h1>
      <h2 className="text-xl md:text-2xl font-semibold text-slate-700 dark:text-slate-300 mb-4">
        Page Not Found
      </h2>
      <p className="text-slate-500 dark:text-slate-400 max-w-md mx-auto mb-8">
        Oops! It looks like you've wandered off the trail. The page you are looking for doesn't exist or has been moved.
      </p>
      
      <Link to="/">
        <Button size="lg" className="bg-eco-600 hover:bg-eco-700 text-white rounded-full flex items-center gap-2">
          <ArrowLeft className="w-5 h-5" />
          Back to Home
        </Button>
      </Link>
    </div>
  );
};
