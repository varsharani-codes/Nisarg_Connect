import { AlertCircle, ExternalLink } from 'lucide-react';
import { Card } from '../ui/Card';

export const AuthBanner = () => {
  return (
    <Card className="mb-6 border-amber-300 bg-amber-50/90 dark:bg-amber-950/40 dark:border-amber-800 p-4">
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <div className="text-sm">
          <h4 className="font-semibold text-amber-900 dark:text-amber-200">
            Supabase Connection Required
          </h4>
          <p className="text-amber-800 dark:text-amber-300 mt-1 leading-relaxed">
            Live authentication requires your project credentials. Add your Supabase project URL and anon public key to a <code className="px-1.5 py-0.5 bg-amber-100 dark:bg-amber-900 rounded font-mono text-xs">.env.local</code> file:
          </p>
          <pre className="mt-2 p-2 bg-amber-100/70 dark:bg-amber-900/60 rounded text-xs font-mono overflow-x-auto text-amber-950 dark:text-amber-200">
{`VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key`}
          </pre>
          <div className="mt-2">
            <a 
              href="https://supabase.com/dashboard" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="inline-flex items-center gap-1 text-xs font-medium text-amber-900 dark:text-amber-300 hover:underline"
            >
              Open Supabase Dashboard
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>
    </Card>
  );
};
