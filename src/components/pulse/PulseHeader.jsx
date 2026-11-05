import { RefreshCw, MapPin, Clock, WifiOff, AlertTriangle, Database } from 'lucide-react';
import { PUNE_NEIGHBOURHOODS } from '../../services/pulseService';
import { formatTimeAgo } from '../../utils/formatTime';

export const PulseHeader = ({
  selectedLocation,
  selectedNeighborhoodId,
  onRefresh,
  loading,
  refreshCooldown,
  pulseData,
  error,
}) => {
  const currentNeighborhood = selectedLocation || PUNE_NEIGHBOURHOODS.find(n => n.id === selectedNeighborhoodId) || PUNE_NEIGHBOURHOODS[0];

  const getFreshnessBadge = (freshness) => {
    switch (freshness) {
      case 'live':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            LIVE MODEL TELEMETRY
          </span>
        );
      case 'recent':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
            <Clock className="w-3 h-3 text-amber-600 dark:text-amber-400" />
            RECENT TELEMETRY (&lt;6H)
          </span>
        );
      case 'stale':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-300 dark:border-slate-700">
            <Clock className="w-3 h-3" />
            STALE TELEMETRY (&gt;6H)
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300 border border-rose-300 dark:border-rose-800">
            <WifiOff className="w-3 h-3" />
            PROVIDER OFFLINE
          </span>
        );
    }
  };

  const validClockTime = pulseData?.measuredAt 
    ? (pulseData.measuredAt.includes('T') ? pulseData.measuredAt.split('T')[1].slice(0, 5) : pulseData.measuredAt)
    : null;
  const measuredAtFormatted = pulseData?.measuredAt ? formatTimeAgo(pulseData.measuredAt) : 'Synchronizing...';
  const retrievedAtFormatted = pulseData?.qualityMeta?.retrievedAt 
    ? new Date(pulseData.qualityMeta.retrievedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : null;

  return (
    <div className="bg-white dark:bg-[#121c16] rounded-3xl p-6 sm:p-7 border border-[#e6e9e1] dark:border-[#223328] shadow-sm relative overflow-hidden transition-all">
      {/* Decorative gradient flare */}
      <div className="absolute top-0 right-0 w-80 h-36 bg-gradient-to-bl from-eco-500/10 via-emerald-500/5 to-transparent rounded-bl-full pointer-events-none" />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 relative z-10">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2.5">
            <span className="text-xs uppercase tracking-wider font-bold text-eco-700 dark:text-eco-400 bg-eco-50 dark:bg-eco-950/50 px-2.5 py-1 rounded-lg border border-eco-200 dark:border-eco-900/60">
              Environmental Intelligence
            </span>
            {pulseData && getFreshnessBadge(pulseData.freshness)}
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Nisarg Pulse
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-xl">
            Live neighbourhood environmental intelligence combining atmospheric assimilation telemetry, meteorological context, and community ground reports.
          </p>
        </div>

        {/* Action Controls: Refresh & Timestamps */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 shrink-0">
          <div className="text-left sm:text-right">
            <div className="flex items-center sm:justify-end gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
              <Clock className="w-3.5 h-3.5 text-eco-600" />
              <span>Data-valid time: {validClockTime ? `${validClockTime} IST (${measuredAtFormatted})` : measuredAtFormatted}</span>
            </div>
            {retrievedAtFormatted && (
              <p className="text-[11px] text-slate-400 mt-0.5">
                API fetch time: {retrievedAtFormatted} IST
              </p>
            )}
          </div>

          <button
            onClick={onRefresh}
            disabled={loading || refreshCooldown > 0}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl font-semibold text-xs sm:text-sm bg-eco-600 hover:bg-eco-700 active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed text-white transition-all shadow-xs cursor-pointer"
            title={refreshCooldown > 0 ? `Rate limit cooldown active. Please wait ${refreshCooldown}s` : 'Fetch latest telemetry from provider'}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>
              {loading ? 'Fetching...' : refreshCooldown > 0 ? `Wait ${refreshCooldown}s` : 'Refresh Data'}
            </span>
          </button>
        </div>
      </div>

      {/* Meta Summary Sub-bar: Selected Location, Coordinates & Provider */}
      <div className="mt-4 pt-3 border-t border-[#f0f2eb] dark:border-[#1d2d22] flex flex-wrap items-center justify-between text-xs text-slate-500 dark:text-slate-400 gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300">
            <MapPin className="w-3.5 h-3.5 text-eco-600 dark:text-eco-400" />
            {currentNeighborhood.name}
          </span>
          <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">•</span>
          <span className="font-mono text-[11px]">
            {currentNeighborhood.lat.toFixed(4)}°{currentNeighborhood.lat >= 0 ? 'N' : 'S'}, {currentNeighborhood.lng.toFixed(4)}°{currentNeighborhood.lng >= 0 ? 'E' : 'W'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
          <Database className="w-3 h-3 text-slate-400" />
          <span>Provider: <strong>Open-Meteo</strong> (Copernicus CAMS &amp; ECMWF IFS)</span>
        </div>
      </div>

      {/* Error & Stale Warning Notice */}
      {error && (
        <div className="mt-4 p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 flex items-center justify-between gap-3 text-xs text-rose-800 dark:text-rose-200">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={onRefresh}
            className="font-bold underline hover:no-underline shrink-0 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}
    </div>
  );
};
