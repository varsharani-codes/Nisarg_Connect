import { BarChart2, TreePine, Ban, Activity, Users } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Card } from '../components/ui/Card';
import { useAppContext } from '../context/AppContext';
import { ACTION_TYPES } from '../data/mockData';

const data = [
  { name: 'Jan', actions: 400 },
  { name: 'Feb', actions: 300 },
  { name: 'Mar', actions: 550 },
  { name: 'Apr', actions: 450 },
  { name: 'May', actions: 700 },
  { name: 'Jun', actions: 950 },
];

export const Impact = () => {
  const { theme, ecoActions } = useAppContext();
  const isDark = theme === 'dark';

  const treesPlanted = 1284 + (ecoActions?.filter(a => ACTION_TYPES.find(t => t.id === a.actionId)?.type === 'tree').length || 0);
  const plasticAvoided = 8520 + (ecoActions?.filter(a => ACTION_TYPES.find(t => t.id === a.actionId)?.type === 'plastic').length || 0) * 2;
  const totalActions = 3421 + (ecoActions?.length || 0);

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8">
      <div>
        <h2 className="text-2xl font-bold mb-2 flex items-center gap-2 text-slate-900 dark:text-white">
          <BarChart2 className="w-6 h-6 text-eco-600" />
          Global Impact
        </h2>
        <p className="text-slate-500 dark:text-slate-400">See the collective difference we are making together.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="flex flex-col items-center justify-center p-6 text-center">
          <div className="w-12 h-12 bg-eco-100 dark:bg-eco-900/50 rounded-full flex items-center justify-center mb-3">
            <TreePine className="w-6 h-6 text-eco-600 dark:text-eco-400" />
          </div>
          <h4 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">{treesPlanted.toLocaleString()}</h4>
          <p className="text-sm text-slate-500">Trees Planted</p>
        </Card>
        
        <Card className="flex flex-col items-center justify-center p-6 text-center">
          <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/50 rounded-full flex items-center justify-center mb-3">
            <Ban className="w-6 h-6 text-blue-600 dark:text-blue-400" />
          </div>
          <h4 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">{plasticAvoided.toLocaleString()} kg</h4>
          <p className="text-sm text-slate-500">Plastic Avoided</p>
        </Card>

        <Card className="flex flex-col items-center justify-center p-6 text-center">
          <div className="w-12 h-12 bg-amber-100 dark:bg-amber-900/50 rounded-full flex items-center justify-center mb-3">
            <Activity className="w-6 h-6 text-amber-600 dark:text-amber-400" />
          </div>
          <h4 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">{totalActions.toLocaleString()}</h4>
          <p className="text-sm text-slate-500">Eco Actions</p>
        </Card>

        <Card className="flex flex-col items-center justify-center p-6 text-center">
          <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/50 rounded-full flex items-center justify-center mb-3">
            <Users className="w-6 h-6 text-purple-600 dark:text-purple-400" />
          </div>
          <h4 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">742</h4>
          <p className="text-sm text-slate-500">Active Members</p>
        </Card>
      </div>

      <Card className="p-6">
        <h3 className="font-bold text-lg mb-6 text-slate-900 dark:text-white">Eco Actions Over Time</h3>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorActions" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#206d40" stopOpacity={0.4}/>
                  <stop offset="95%" stopColor="#206d40" stopOpacity={0.02}/>
                </linearGradient>
              </defs>
              <XAxis dataKey="name" stroke={isDark ? '#475569' : '#94a3b8'} fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke={isDark ? '#475569' : '#94a3b8'} fontSize={12} tickLine={false} axisLine={false} />
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? '#1e293b' : '#f1f5f9'} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: isDark ? '#121c16' : '#fff', 
                  borderColor: isDark ? '#223528' : '#e2e6de',
                  borderRadius: '12px',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                }} 
              />
              <Area type="monotone" dataKey="actions" stroke="#206d40" strokeWidth={3} fillOpacity={1} fill="url(#colorActions)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
};
