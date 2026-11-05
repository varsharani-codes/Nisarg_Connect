import { useState, useMemo } from 'react';
import { TrendingUp, Info, CheckCircle2, AlertCircle } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useAppContext } from '../../context/AppContext';
import { explainTrendInsight } from '../../services/pulseService';

export const PulseTrendChart = ({ pulseData, loading }) => {
  const { theme } = useAppContext();
  const isDark = theme === 'dark';

  const [activeMetric, setActiveMetric] = useState('usAqi');
  const [timeWindowHours, setTimeWindowHours] = useState(24);

  const metrics = [
    { id: 'usAqi', label: 'Air Quality Index', unit: 'AQI', color: '#10b981' },
    { id: 'pm2_5', label: 'PM2.5 (Fine)', unit: 'µg/m³', color: '#f59e0b' },
    { id: 'pm10', label: 'PM10 (Coarse)', unit: 'µg/m³', color: '#8b5cf6' },
    { id: 'temperature', label: 'Temperature', unit: '°C', color: '#0ea5e9' },
  ];

  const currentMetricConfig = metrics.find(m => m.id === activeMetric) || metrics[0];

  // Process and slice trend series based on time window
  const chartData = useMemo(() => {
    if (!pulseData?.hourly || !Array.isArray(pulseData.hourly)) return [];

    const slice = pulseData.hourly.slice(-timeWindowHours);
    return slice.map((item) => {
      const d = new Date(item.time);
      const hourStr = isNaN(d.getTime()) ? (item.time || '').slice(-5) : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
      const dayLabel = isNaN(d.getTime()) ? '' : d.toLocaleDateString([], { month: 'short', day: 'numeric' });
      const timeLabel = (timeWindowHours > 24 && dayLabel) ? `${dayLabel} ${hourStr}` : hourStr;

      return {
        timestamp: item.time,
        time: timeLabel,
        fullLabel: dayLabel ? `${dayLabel} ${hourStr}` : hourStr,
        value: item[activeMetric] != null ? Number(item[activeMetric].toFixed(1)) : null,
      };
    });
  }, [pulseData, activeMetric, timeWindowHours]);

  // Assess data sufficiency
  const dataSufficiency = useMemo(() => {
    if (!chartData || chartData.length === 0) {
      return { status: 'empty', percent: 0, text: 'No historical points available' };
    }
    const validCount = chartData.filter(d => d.value !== null && !isNaN(d.value)).length;
    const ratio = validCount / timeWindowHours;

    if (ratio >= 0.85) {
      return {
        status: 'high',
        percent: Math.round(ratio * 100),
        text: `Data completeness: ${validCount}/${timeWindowHours} hourly readings (Sufficient for statistical trend)`,
      };
    } else if (ratio >= 0.4) {
      return {
        status: 'moderate',
        percent: Math.round(ratio * 100),
        text: `Partial telemetry: ${validCount}/${timeWindowHours} readings available`,
      };
    } else {
      return {
        status: 'sparse',
        percent: Math.round(ratio * 100),
        text: `Sparse data: only ${validCount}/${timeWindowHours} intervals captured`,
      };
    }
  }, [chartData, timeWindowHours]);

  // Generate factual non-causal explanation
  const trendExplanation = useMemo(() => {
    if (!chartData || chartData.length === 0) return null;
    return explainTrendInsight(activeMetric, chartData);
  }, [activeMetric, chartData]);

  if (loading && !pulseData) {
    return (
      <div className="bg-white dark:bg-[#121c16] rounded-3xl p-6 border border-[#e6e9e1] dark:border-[#223328] shadow-sm animate-pulse">
        <div className="h-6 w-44 bg-slate-200 dark:bg-slate-800 rounded-lg mb-4" />
        <div className="h-64 bg-slate-100 dark:bg-slate-800/60 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-[#121c16] rounded-3xl p-6 border border-[#e6e9e1] dark:border-[#223328] shadow-sm">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-eco-100 dark:bg-eco-950/80 text-eco-700 dark:text-eco-400 flex items-center justify-center">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Neighbourhood Environmental Trends
            </h2>
            <span className="text-[11px] text-slate-400">
              Multi-hour atmospheric telemetry curve
            </span>
          </div>
        </div>

        {/* Controls: Metric Select & Time Window */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Metric Selector Pills */}
          <div className="flex items-center bg-slate-100 dark:bg-[#18271e] p-1 rounded-2xl border border-slate-200 dark:border-[#263c2e]">
            {metrics.map(m => (
              <button
                key={m.id}
                onClick={() => setActiveMetric(m.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  activeMetric === m.id
                    ? 'bg-white dark:bg-[#101712] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {m.label.split(' ')[0]}
              </button>
            ))}
          </div>

          {/* Time Window Pills */}
          <div className="flex items-center bg-slate-100 dark:bg-[#18271e] p-1 rounded-2xl border border-slate-200 dark:border-[#263c2e]">
            {[
              { label: '24h', hours: 24 },
              { label: '48h', hours: 48 },
              { label: '72h', hours: 72 },
            ].map(w => (
              <button
                key={w.hours}
                onClick={() => setTimeWindowHours(w.hours)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  timeWindowHours === w.hours
                    ? 'bg-white dark:bg-[#101712] text-eco-700 dark:text-eco-400 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {w.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Sufficiency Badge */}
      <div className="flex items-center gap-2 text-xs mb-4">
        {dataSufficiency.status === 'high' ? (
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
        ) : (
          <AlertCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
        )}
        <span className="text-slate-500 dark:text-slate-400 font-medium text-[11px]">
          {dataSufficiency.text}
        </span>
      </div>

      {/* Chart Canvas */}
      <div className="h-[280px] w-full mb-5">
        {chartData.length === 0 ? (
          <div className="h-full flex items-center justify-center text-slate-400 text-sm">
            Insufficient hourly readings available for this period.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="metricGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={currentMetricConfig.color} stopOpacity={0.35} />
                  <stop offset="95%" stopColor={currentMetricConfig.color} stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="time"
                stroke={isDark ? '#475569' : '#94a3b8'}
                fontSize={11}
                tickLine={false}
                axisLine={false}
                interval={Math.floor(chartData.length / 6)}
              />
              <YAxis
                stroke={isDark ? '#475569' : '#94a3b8'}
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke={isDark ? '#1e293b' : '#f1f5f9'}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="bg-white dark:bg-[#121c16] p-3 rounded-xl shadow-lg border border-[#e2e6de] dark:border-[#223528] text-xs">
                        <div className="font-semibold text-slate-500 mb-1">{data.fullLabel}</div>
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: currentMetricConfig.color }}
                          />
                          <span className="font-bold text-slate-900 dark:text-white text-sm">
                            {data.value != null ? `${data.value} ${currentMetricConfig.unit}` : 'Missing'}
                          </span>
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke={currentMetricConfig.color}
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#metricGradient)"
                isAnimationActive={true}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Factual Non-Causal Trend Explanation */}
      {trendExplanation && (
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#16241c] border border-slate-200/80 dark:border-[#223528]">
          <div className="flex items-start gap-2.5">
            <Info className="w-4 h-4 text-eco-600 dark:text-eco-400 shrink-0 mt-0.5" />
            <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <span className="font-bold text-slate-900 dark:text-white mr-1">
                Factual Trend Analysis:
              </span>
              {trendExplanation}
              <div className="mt-1 text-[11px] text-slate-400 dark:text-slate-500 italic">
                Methodological note: Environmental telemetry depicts observational variations influenced by diurnal heating, local topography, atmospheric boundary height, and dispersion. Correlation does not establish direct causation.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
