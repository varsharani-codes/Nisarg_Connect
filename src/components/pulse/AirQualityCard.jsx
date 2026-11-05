import { Wind, Info, Activity } from 'lucide-react';
import { getAqiCategory } from '../../services/pulseService';

export const AirQualityCard = ({ pulseData, loading }) => {
  if (loading && !pulseData) {
    return (
      <div className="bg-white dark:bg-[#121c16] rounded-3xl p-6 border border-[#e6e9e1] dark:border-[#223328] shadow-sm animate-pulse">
        <div className="h-6 w-36 bg-slate-200 dark:bg-slate-800 rounded-lg mb-4" />
        <div className="h-28 bg-slate-100 dark:bg-slate-800/60 rounded-2xl mb-4" />
        <div className="grid grid-cols-2 gap-4">
          <div className="h-20 bg-slate-100 dark:bg-slate-800/60 rounded-2xl" />
          <div className="h-20 bg-slate-100 dark:bg-slate-800/60 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!pulseData) {
    return (
      <div className="bg-white dark:bg-[#121c16] rounded-3xl p-6 border border-[#e6e9e1] dark:border-[#223328] shadow-sm text-center py-12">
        <Activity className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto mb-2" />
        <h3 className="font-bold text-slate-700 dark:text-slate-300 text-sm">No Atmospheric Telemetry</h3>
        <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
          Air quality readings for this neighborhood could not be loaded. Please check your network or try refreshing.
        </p>
      </div>
    );
  }

  const { airQuality } = pulseData;
  const aqiInfo = getAqiCategory(airQuality?.usAqi);

  return (
    <div className="bg-white dark:bg-[#121c16] rounded-3xl p-6 border border-[#e6e9e1] dark:border-[#223328] shadow-sm relative overflow-hidden transition-all">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-eco-100 dark:bg-eco-950/80 text-eco-700 dark:text-eco-400 flex items-center justify-center">
            <Wind className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Air Quality Index (AQI)
            </h2>
            <span className="text-[11px] text-slate-400">
              Standard US EPA scale (0–500)
            </span>
          </div>
        </div>

        <span
          className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider"
          style={{ backgroundColor: `${aqiInfo.color}15`, color: aqiInfo.color }}
        >
          {aqiInfo.label}
        </span>
      </div>

      {/* Main AQI Gauge Display */}
      <div
        className="rounded-2xl p-5 mb-5 flex flex-col sm:flex-row items-center justify-between gap-4 border transition-colors"
        style={{
          borderColor: `${aqiInfo.color}35`,
          backgroundColor: `${aqiInfo.color}08`,
        }}
      >
        <div className="flex items-baseline gap-3">
          <div
            className="text-5xl sm:text-6xl font-black tracking-tight"
            style={{ color: aqiInfo.color }}
          >
            {airQuality?.usAqi != null ? airQuality.usAqi : '--'}
          </div>
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              US EPA AQI
            </span>
            <span
              className="text-base font-bold leading-tight"
              style={{ color: aqiInfo.color }}
            >
              {aqiInfo.label}
            </span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 font-medium bg-black/5 dark:bg-white/5 px-2 py-0.5 rounded-md inline-block self-start">
              {airQuality?.aqiProvenance === 'provider_supplied'
                ? 'Provider-Assimilated (CAMS)'
                : airQuality?.aqiProvenance === 'locally_calculated_epa'
                ? 'Locally Calculated (EPA Formula)'
                : 'Observational Telemetry'}
            </span>
          </div>
        </div>

        {/* Informative Guidance */}
        <div className="sm:max-w-xs text-xs text-slate-600 dark:text-slate-300 leading-relaxed bg-white/60 dark:bg-[#0f1712]/60 p-3 rounded-xl border border-white/50 dark:border-white/5">
          <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200 mb-0.5">
            <Info className="w-3.5 h-3.5 text-eco-600 dark:text-eco-400" />
            <span>Community Context</span>
          </div>
          {aqiInfo.advice}
        </div>
      </div>

      {/* Primary Particulate Pollutants (PM2.5 & PM10) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
        {/* PM2.5 */}
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#16241c] border border-slate-200/80 dark:border-[#223528] flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1.5 mb-1">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                PM2.5
              </span>
              <span className="text-[10px] text-slate-400 bg-slate-200/60 dark:bg-slate-700/60 px-1.5 py-0.5 rounded">
                Fine Dust
              </span>
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-white">
              {airQuality?.pm2_5 != null ? `${airQuality.pm2_5.toFixed(1)}` : '--'}
              <span className="text-xs font-normal text-slate-400 ml-1">µg/m³</span>
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              WHO 24h Guideline: ≤ 15 µg/m³
            </div>
          </div>
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs"
            style={{
              backgroundColor: airQuality?.pm2_5 > 35 ? '#f59e0b20' : '#10b98120',
              color: airQuality?.pm2_5 > 35 ? '#d97706' : '#059669',
            }}
          >
            {airQuality?.pm2_5 != null ? (airQuality.pm2_5 <= 15 ? '✓ Low' : airQuality.pm2_5 <= 35 ? 'Moderate' : 'Elevated') : '--'}
          </div>
        </div>

        {/* PM10 */}
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#16241c] border border-slate-200/80 dark:border-[#223528] flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1.5 mb-1">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                PM10
              </span>
              <span className="text-[10px] text-slate-400 bg-slate-200/60 dark:bg-slate-700/60 px-1.5 py-0.5 rounded">
                Coarse Dust
              </span>
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-white">
              {airQuality?.pm10 != null ? `${airQuality.pm10.toFixed(1)}` : '--'}
              <span className="text-xs font-normal text-slate-400 ml-1">µg/m³</span>
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              WHO 24h Guideline: ≤ 45 µg/m³
            </div>
          </div>
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs"
            style={{
              backgroundColor: airQuality?.pm10 > 50 ? '#f59e0b20' : '#10b98120',
              color: airQuality?.pm10 > 50 ? '#d97706' : '#059669',
            }}
          >
            {airQuality?.pm10 != null ? (airQuality.pm10 <= 45 ? '✓ Low' : airQuality.pm10 <= 100 ? 'Moderate' : 'Elevated') : '--'}
          </div>
        </div>
      </div>

      <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-tight">
        * Air Quality values represent regional atmospheric numerical model assimilations from Copernicus Atmosphere Monitoring Service (CAMS) and surface ECMWF stations. These are regional estimates rather than direct single-point ground sensor measurements.
      </p>
    </div>
  );
};
