import { BarChart2, TreePine, Ban, Activity, Users, TrendingUp } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Card } from '../components/ui/Card';
import { PageHeader } from '../components/ui/PageHeader';
import { useAppContext } from '../context/AppContext';
import { ACTION_TYPES } from '../data/mockData';

const data = [
  { name: 'Jan', actions: 400, trees: 120, plasticKg: 650 },
  { name: 'Feb', actions: 300, trees: 95, plasticKg: 780 },
  { name: 'Mar', actions: 550, trees: 190, plasticKg: 1100 },
  { name: 'Apr', actions: 450, trees: 140, plasticKg: 950 },
  { name: 'May', actions: 700, trees: 260, plasticKg: 1450 },
  { name: 'Jun', actions: 950, trees: 380, plasticKg: 1920 },
];

export const Impact = () => {
  const { theme, ecoActions = [] } = useAppContext();
  const isDark = theme === 'dark';

  const treesPlanted = 1284 + (ecoActions.filter(a => {
    const t = ACTION_TYPES.find(type => type.id === a.actionId);
    return t?.type === 'tree' || a.title?.toLowerCase().includes('tree') || a.title?.toLowerCase().includes('plant');
  }).length || 0);

  const plasticAvoided = 8520 + (ecoActions.filter(a => {
    const t = ACTION_TYPES.find(type => type.id === a.actionId);
    return t?.type === 'plastic' || a.title?.toLowerCase().includes('plastic') || a.title?.toLowerCase().includes('recycle');
  }).length || 0) * 2;
  const totalActions = 3421 + (ecoActions.length || 0);
  const activeMembers = 742;

  const statCards = [
    {
      title: 'Trees Planted',
      value: treesPlanted.toLocaleString(),
      unit: 'Saplings',
      icon: TreePine,
      color: 'text-emerald-700 dark:text-emerald-400',
      bgColor: 'bg-emerald-50 dark:bg-emerald-950/60',
      borderColor: 'border-emerald-200/80 dark:border-emerald-900/60',
      description: 'Urban reforestation across Pune hills & PCMC parks',
    },
    {
      title: 'Plastic Diverted',
      value: plasticAvoided.toLocaleString(),
      unit: 'kg',
      icon: Ban,
      color: 'text-blue-700 dark:text-blue-400',
      bgColor: 'bg-blue-50 dark:bg-blue-950/60',
      borderColor: 'border-blue-200/80 dark:border-blue-900/60',
      description: 'Single-use plastic bottles, covers & packaging saved',
    },
    {
      title: 'Eco Actions Logged',
      value: totalActions.toLocaleString(),
      unit: 'Actions',
      icon: Activity,
      color: 'text-amber-700 dark:text-amber-400',
      bgColor: 'bg-amber-50 dark:bg-amber-950/60',
      borderColor: 'border-amber-200/80 dark:border-amber-900/60',
      description: 'Public transit, tree care, solar use & cleanups',
    },
    {
      title: 'Active Community',
      value: activeMembers.toLocaleString(),
      unit: 'Members',
      icon: Users,
      color: 'text-purple-700 dark:text-purple-400',
      bgColor: 'bg-purple-50 dark:bg-purple-950/60',
      borderColor: 'border-purple-200/80 dark:border-purple-900/60',
      description: 'Registered citizen volunteers across 8 municipal zones',
    },
  ];

  return (
    <div className="animate-in fade-in slide-in-from-bottom-3 duration-500 space-y-6 pb-12">
      <PageHeader
        category="Collective Environmental Metrics"
        title="Community Impact"
        icon={BarChart2}
        description="Transparent record of collective environmental actions, plastic reduction drives, and tree planting initiatives across Maharashtra."
      />

      {/* 4 Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat) => (
          <Card
            key={stat.title}
            className="border border-[#e2e6de] dark:border-[#223528] rounded-3xl p-5 bg-white dark:bg-[#121c16] shadow-xs flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 border ${stat.bgColor} ${stat.color} ${stat.borderColor}`}
                >
                  <stat.icon className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                  {stat.unit}
                </span>
              </div>

              <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-none mb-1">
                {stat.value}
              </h3>
              <p className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                {stat.title}
              </p>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed pt-2 border-t border-slate-100 dark:border-slate-800">
              {stat.description}
            </p>
          </Card>
        ))}
      </div>

      {/* Main Growth Chart Card */}
      <Card className="p-6 rounded-3xl border border-[#e2e6de] dark:border-[#223528] bg-white dark:bg-[#121c16] shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-eco-600" />
              <span>Collective Eco Actions Over Time</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Monthly progression of verified citizen sustainability activities
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-eco-50 dark:bg-eco-950/80 text-eco-700 dark:text-eco-400 border border-eco-200 dark:border-eco-900/60 self-start sm:self-auto">
            +38% vs Previous Quarter
          </span>
        </div>

        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorActions" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#206d40" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#206d40" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="name" stroke={isDark ? '#475569' : '#94a3b8'} fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke={isDark ? '#475569' : '#94a3b8'} fontSize={11} tickLine={false} axisLine={false} />
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? '#1e293b' : '#f1f5f9'} />
              <Tooltip
                contentStyle={{
                  backgroundColor: isDark ? '#121c16' : '#fff',
                  borderColor: isDark ? '#223528' : '#e2e6de',
                  borderRadius: '16px',
                  boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
                  fontSize: '12px',
                }}
              />
              <Area type="monotone" dataKey="actions" name="Eco Actions" stroke="#206d40" strokeWidth={2.5} fillOpacity={1} fill="url(#colorActions)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
};
