import { Activity, ArrowRight, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';

export const HomePulseTeaser = () => {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-950 via-[#0e1f15] to-[#12281b] p-5 sm:p-6 text-white border border-emerald-900/60 shadow-md mb-8">
      {/* Background glow */}
      <div className="absolute top-0 right-0 w-72 h-44 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="max-w-xl">
          <div className="flex flex-wrap items-center gap-2 mb-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              NEW FLAGSHIP FEATURE
            </span>
            <span className="text-xs text-emerald-200/80 font-medium flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-emerald-400" />
              Pimpri-Chinchwad &amp; Pune
            </span>
          </div>

          <h3 className="text-lg sm:text-xl font-bold text-white tracking-tight mb-2">
            Nisarg Pulse — Live Neighbourhood Intelligence
          </h3>
          <p className="text-xs sm:text-sm text-emerald-100/80 leading-relaxed">
            Monitor real-time atmospheric telemetry (PM2.5, PM10, CO, NO₂, O₃), local weather dynamics, and verified community reports across 8 Pune & PCMC wards.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
          <Link
            to="/pulse"
            className="px-5 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-900/30 transition-all active:scale-95 group"
          >
            <Activity className="w-4 h-4 text-slate-950 group-hover:scale-110 transition-transform" />
            <span>Launch Nisarg Pulse</span>
            <ArrowRight className="w-4 h-4 ml-0.5 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </div>
    </div>
  );
};
