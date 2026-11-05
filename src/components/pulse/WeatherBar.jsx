import { CloudSun, Thermometer, Droplets, Wind, CloudRain, ArrowUpRight } from 'lucide-react';

export const WeatherBar = ({ pulseData, loading }) => {
  const weather = pulseData?.weather;

  if (loading && !weather) {
    return (
      <div className="bg-white dark:bg-[#121c16] rounded-3xl p-6 border border-[#e6e9e1] dark:border-[#223328] shadow-sm animate-pulse">
        <div className="h-6 w-44 bg-slate-200 dark:bg-slate-800 rounded-lg mb-4" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="h-20 bg-slate-100 dark:bg-slate-800/60 rounded-2xl" />
          <div className="h-20 bg-slate-100 dark:bg-slate-800/60 rounded-2xl" />
          <div className="h-20 bg-slate-100 dark:bg-slate-800/60 rounded-2xl" />
          <div className="h-20 bg-slate-100 dark:bg-slate-800/60 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!weather) return null;

  // Convert wind degrees to cardinal direction
  const getWindCardinal = (deg) => {
    if (deg == null) return '';
    const val = Math.floor((deg / 22.5) + 0.5);
    const arr = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    return arr[(val % 16)];
  };

  const windHeading = weather.windDirection != null 
    ? `${weather.windDirection}° (${getWindCardinal(weather.windDirection)})`
    : 'Direction unavailable';

  const items = [
    {
      id: 'temp',
      label: 'Surface Temperature',
      value: weather.temperature != null ? `${weather.temperature.toFixed(1)}°C` : '--',
      icon: Thermometer,
      subtext: 'Surface air at 2m height',
      color: 'text-amber-500',
    },
    {
      id: 'humidity',
      label: 'Relative Humidity',
      value: weather.humidity != null ? `${weather.humidity}%` : '--',
      icon: Droplets,
      subtext: weather.humidity > 75 ? 'High (particle swelling)' : 'Normal atmospheric range',
      color: 'text-sky-500',
    },
    {
      id: 'wind',
      label: 'Surface Wind Speed',
      value: weather.windSpeed != null ? `${weather.windSpeed.toFixed(1)} km/h` : '--',
      icon: Wind,
      subtext: windHeading,
      color: 'text-teal-500',
    },
    {
      id: 'rain',
      label: 'Precipitation',
      value: weather.precipitation != null ? `${weather.precipitation.toFixed(1)} mm` : '0.0 mm',
      icon: CloudRain,
      subtext: weather.precipitation > 0 ? 'Active aerosol scavenging' : 'No rain recorded',
      color: 'text-blue-500',
    },
  ];

  // Meteorological commentary
  const getDispersionNote = () => {
    if (weather.windSpeed != null && weather.windSpeed < 5) {
      return `Light surface winds (${weather.windSpeed.toFixed(1)} km/h) restrict convective mixing, causing pollutants to accumulate near the urban ground layer.`;
    }
    if (weather.precipitation > 0) {
      return `Ongoing precipitation (${weather.precipitation.toFixed(1)} mm) washes out suspended particulate matter via atmospheric wet deposition.`;
    }
    if (weather.windSpeed != null && weather.windSpeed >= 12) {
      return `Brisk winds (${weather.windSpeed.toFixed(1)} km/h heading ${getWindCardinal(weather.windDirection)}) accelerate horizontal atmospheric dispersion.`;
    }
    return `Moderate surface winds (${weather.windSpeed != null ? weather.windSpeed.toFixed(1) : '--'} km/h) support steady dilution across the local boundary layer.`;
  };

  return (
    <div className="bg-white dark:bg-[#121c16] rounded-3xl p-6 border border-[#e6e9e1] dark:border-[#223328] shadow-sm space-y-4">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-sky-100 dark:bg-sky-950/80 text-sky-700 dark:text-sky-400 flex items-center justify-center shrink-0">
            <CloudSun className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Meteorological Context &amp; Dispersion
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Weather dynamics governing local particulate dilution and boundary layer mixing
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-900/60 self-start sm:self-auto">
          <CloudSun className="w-3.5 h-3.5" />
          <span>{weather.condition || 'Atmospheric telemetry'}</span>
        </span>
      </div>

      {/* 4-Item Weather Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.id}
              className="p-4 rounded-2xl bg-slate-50 dark:bg-[#16241c] border border-slate-200/80 dark:border-[#223528] flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-1.5 text-slate-400 mb-1">
                  <Icon className={`w-4 h-4 ${item.color}`} />
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-400 truncate">
                    {item.label}
                  </span>
                </div>
                <div className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                  {item.value}
                </div>
              </div>
              <div className="text-[10px] text-slate-400 mt-2 truncate" title={item.subtext}>
                {item.subtext}
              </div>
            </div>
          );
        })}
      </div>

      {/* Dispersion Commentary Footnote */}
      <div className="p-3 rounded-2xl bg-sky-50/50 dark:bg-sky-950/20 border border-sky-200/50 dark:border-sky-900/40 flex items-start gap-2 text-xs text-sky-950 dark:text-sky-200">
        <ArrowUpRight className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
        <span className="leading-relaxed">
          <strong>Dispersion Impact:</strong> {getDispersionNote()}
        </span>
      </div>
    </div>
  );
};
