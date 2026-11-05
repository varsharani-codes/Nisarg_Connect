import { useState } from 'react';
import { Wind, Info, Activity, Flame, Car, Factory, Sun, HelpCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { getAqiCategory } from '../../services/pulseService';

export const PrimaryReadingsSection = ({ pulseData, loading }) => {
  const [showExplanation, setShowExplanation] = useState(false);

  if (loading && !pulseData) {
    return (
      <div className="bg-white dark:bg-[#121c16] rounded-3xl p-6 border border-[#e6e9e1] dark:border-[#223328] shadow-sm animate-pulse space-y-4">
        <div className="h-6 w-44 bg-slate-200 dark:bg-slate-800 rounded-lg" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="h-32 bg-slate-100 dark:bg-slate-800/60 rounded-2xl" />
          <div className="h-32 bg-slate-100 dark:bg-slate-800/60 rounded-2xl" />
          <div className="h-32 bg-slate-100 dark:bg-slate-800/60 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!pulseData) {
    return (
      <div className="bg-white dark:bg-[#121c16] rounded-3xl p-8 border border-[#e6e9e1] dark:border-[#223328] shadow-sm text-center py-12">
        <Activity className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto mb-2" />
        <h3 className="font-bold text-slate-700 dark:text-slate-300 text-sm">No Atmospheric Readings Available</h3>
        <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
          Air quality telemetry could not be loaded for this neighbourhood. Please try refreshing or select an adjacent area.
        </p>
      </div>
    );
  }

  const { airQuality } = pulseData;
  const aqiInfo = getAqiCategory(airQuality?.usAqi);

  const pollutants = [
    {
      id: 'co',
      name: 'Carbon Monoxide',
      formula: 'CO',
      value: airQuality?.carbonMonoxide,
      unit: 'µg/m³',
      icon: Flame,
      threshold: 4000,
    },
    {
      id: 'no2',
      name: 'Nitrogen Dioxide',
      formula: 'NO₂',
      value: airQuality?.nitrogenDioxide,
      unit: 'µg/m³',
      icon: Car,
      threshold: 40,
    },
    {
      id: 'so2',
      name: 'Sulphur Dioxide',
      formula: 'SO₂',
      value: airQuality?.sulphurDioxide,
      unit: 'µg/m³',
      icon: Factory,
      threshold: 40,
    },
    {
      id: 'o3',
      name: 'Surface Ozone',
      formula: 'O₃',
      value: airQuality?.ozone,
      unit: 'µg/m³',
      icon: Sun,
      threshold: 100,
    },
  ];

  return (
    <div className="bg-white dark:bg-[#121c16] rounded-3xl p-6 border border-[#e6e9e1] dark:border-[#223328] shadow-sm space-y-5">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-eco-100 dark:bg-eco-950/80 text-eco-700 dark:text-eco-400 flex items-center justify-center shrink-0">
            <Wind className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Primary Air Quality &amp; Particulate Readings
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Modelled atmospheric particle concentrations (PM2.5, PM10) &amp; composite US AQI
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowExplanation(!showExplanation)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-[#18271e] dark:hover:bg-[#203428] text-slate-700 dark:text-slate-300 transition-colors cursor-pointer self-start sm:self-auto"
        >
          <HelpCircle className="w-3.5 h-3.5 text-eco-600 dark:text-eco-400" />
          <span>{showExplanation ? 'Hide AQI Guide' : 'What does AQI mean?'}</span>
          {showExplanation ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Primary Tri-Card Grid: Overall AQI, PM2.5, PM10 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: Overall AQI */}
        <div
          className="p-5 rounded-2xl border flex flex-col justify-between transition-all"
          style={{
            borderColor: `${aqiInfo.color}40`,
            backgroundColor: `${aqiInfo.color}08`,
          }}
        >
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Composite Air Quality
              </span>
              <span
                className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase"
                style={{ backgroundColor: `${aqiInfo.color}20`, color: aqiInfo.color }}
              >
                {aqiInfo.label}
              </span>
            </div>

            <div className="flex items-baseline gap-2 mb-2">
              <span
                className="text-4xl sm:text-5xl font-black tracking-tight"
                style={{ color: aqiInfo.color }}
              >
                {airQuality?.usAqi != null ? airQuality.usAqi : '--'}
              </span>
              <span className="text-xs text-slate-500 font-semibold">US AQI</span>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-3">
              {aqiInfo.advice}
            </p>
          </div>

          <div className="pt-2 border-t border-black/5 dark:border-white/5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>Provenance:</span>
            <span className="font-medium bg-black/5 dark:bg-white/5 px-2 py-0.5 rounded-md text-[10px]">
              {airQuality?.aqiProvenance === 'provider_supplied'
                ? 'Provider CAMS Model'
                : airQuality?.aqiProvenance === 'locally_calculated_epa'
                ? 'EPA Formula Fallback'
                : 'Observational'}
            </span>
          </div>
        </div>

        {/* Card 2: Fine Particulate Matter PM2.5 */}
        <div className="p-5 rounded-2xl bg-slate-50 dark:bg-[#16241c] border border-slate-200/80 dark:border-[#223528] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-slate-900 dark:text-white">
                  PM2.5 (Fine Dust)
                </span>
                <span className="text-[10px] text-slate-400 bg-slate-200/70 dark:bg-slate-700/60 px-1.5 py-0.5 rounded">
                  ≤ 2.5 µm
                </span>
              </div>
              <span
                className="px-2 py-0.5 rounded-md text-[10px] font-bold"
                style={{
                  backgroundColor: airQuality?.pm2_5 > 35 ? '#f59e0b20' : '#10b98120',
                  color: airQuality?.pm2_5 > 35 ? '#d97706' : '#059669',
                }}
              >
                {airQuality?.pm2_5 != null ? (airQuality.pm2_5 <= 15 ? 'Within Guideline' : airQuality.pm2_5 <= 35 ? 'Moderate' : 'Elevated') : '--'}
              </span>
            </div>

            <div className="flex items-baseline gap-1.5 mb-2">
              <span className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
                {airQuality?.pm2_5 != null ? airQuality.pm2_5.toFixed(1) : '--'}
              </span>
              <span className="text-xs text-slate-400">µg/m³</span>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-3">
              Ultra-fine inhalable combustion particles capable of penetrating deep into lungs and bloodstream.
            </p>
          </div>

          <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800/60 text-[11px] text-slate-400">
            WHO 24h Guideline: <strong>15.0 µg/m³</strong>
          </div>
        </div>

        {/* Card 3: Coarse Particulate Matter PM10 */}
        <div className="p-5 rounded-2xl bg-slate-50 dark:bg-[#16241c] border border-slate-200/80 dark:border-[#223528] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-slate-900 dark:text-white">
                  PM10 (Coarse Dust)
                </span>
                <span className="text-[10px] text-slate-400 bg-slate-200/70 dark:bg-slate-700/60 px-1.5 py-0.5 rounded">
                  ≤ 10 µm
                </span>
              </div>
              <span
                className="px-2 py-0.5 rounded-md text-[10px] font-bold"
                style={{
                  backgroundColor: airQuality?.pm10 > 50 ? '#f59e0b20' : '#10b98120',
                  color: airQuality?.pm10 > 50 ? '#d97706' : '#059669',
                }}
              >
                {airQuality?.pm10 != null ? (airQuality.pm10 <= 45 ? 'Within Guideline' : airQuality.pm10 <= 100 ? 'Moderate' : 'Elevated') : '--'}
              </span>
            </div>

            <div className="flex items-baseline gap-1.5 mb-2">
              <span className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
                {airQuality?.pm10 != null ? airQuality.pm10.toFixed(1) : '--'}
              </span>
              <span className="text-xs text-slate-400">µg/m³</span>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-3">
              Coarse dust, construction debris, road resuspension, and organic spores irritating upper airways.
            </p>
          </div>

          <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800/60 text-[11px] text-slate-400">
            WHO 24h Guideline: <strong>45.0 µg/m³</strong>
          </div>
        </div>
      </div>

      {/* Secondary Pollutants Compact Strip: CO, NO2, SO2, O3 */}
      <div>
        <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
          Secondary Trace Gases
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {pollutants.map((p) => {
            const Icon = p.icon;
            const hasValue = p.value != null && !isNaN(p.value);
            return (
              <div
                key={p.id}
                className="p-3 rounded-2xl bg-slate-50 dark:bg-[#16241c] border border-slate-200/80 dark:border-[#223528] flex items-center justify-between"
              >
                <div>
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    {p.formula} <span className="text-[10px] font-normal text-slate-400">({p.name.split(' ')[0]})</span>
                  </div>
                  <div className="text-sm font-extrabold text-slate-900 dark:text-white mt-0.5">
                    {hasValue ? p.value.toFixed(1) : '--'}
                    <span className="text-[10px] font-normal text-slate-400 ml-1">{p.unit}</span>
                  </div>
                </div>
                <Icon className="w-4 h-4 text-slate-400 shrink-0" />
              </div>
            );
          })}
        </div>
      </div>

      {/* Educational AQI Explanation Panel (Collapsible or visible on toggle) */}
      {showExplanation && (
        <div className="p-5 rounded-2xl bg-slate-50 dark:bg-[#142018] border border-slate-200 dark:border-[#223528] space-y-4 animate-in fade-in duration-200">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Info className="w-4 h-4 text-eco-600" />
            <span>Understanding the Air Quality Index (AQI) Methodology</span>
          </div>

          <div className="text-xs text-slate-600 dark:text-slate-300 space-y-2 leading-relaxed">
            <p>
              <strong>What is the AQI?</strong> The Air Quality Index is an international public health metric standardized by the US EPA on a 0 to 500 scale. An AQI under 50 represents clean air; values over 100 trigger health warnings for sensitive groups; values exceeding 200 indicate unhealthy air for the general public.
            </p>
            <p>
              <strong>How is it computed?</strong> In accordance with environmental standards, the AQI is calculated using piecewise linear interpolation across pollutant concentration breakpoints. The overall AQI is governed by the <em>dominant pollutant</em> (typically PM2.5 or PM10 in urban India).
            </p>
            <p>
              <strong>Model vs. Sensor Notice:</strong> These readings are assimilated atmospheric models produced by Copernicus CAMS and ECMWF at 0.25° resolution (~11 km localized downscaling), combining satellite aerosol optical depth, emissions inventories, and wind fields. They reflect regional urban background levels rather than a single roadside sensor.
            </p>
          </div>

          {/* Reference Scale Legend */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-[11px]">
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200">
              <strong className="block">0 – 50</strong> Good
            </div>
            <div className="p-2 rounded-xl bg-yellow-50 dark:bg-yellow-950/40 text-yellow-800 dark:text-yellow-300 border border-yellow-200">
              <strong className="block">51 – 100</strong> Moderate
            </div>
            <div className="p-2 rounded-xl bg-orange-50 dark:bg-orange-950/40 text-orange-800 dark:text-orange-300 border border-orange-200">
              <strong className="block">101 – 150</strong> Sensitive
            </div>
            <div className="p-2 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-300 border border-red-200">
              <strong className="block">151 – 200</strong> Unhealthy
            </div>
            <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-800 dark:text-purple-300 border border-purple-200">
              <strong className="block">201 – 300</strong> Very Unhealthy
            </div>
            <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border border-rose-200">
              <strong className="block">301 – 500</strong> Hazardous
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
