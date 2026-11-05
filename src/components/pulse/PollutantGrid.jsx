import { Layers, Factory, Car, Sun, Flame } from 'lucide-react';

export const PollutantGrid = ({ pulseData }) => {
  const airQuality = pulseData?.airQuality;

  const pollutants = [
    {
      id: 'co',
      name: 'Carbon Monoxide',
      formula: 'CO',
      value: airQuality?.carbonMonoxide,
      unit: 'µg/m³',
      source: 'Incomplete vehicular combustion & biomass burning',
      icon: Flame,
      threshold: 4000,
      status: airQuality?.carbonMonoxide > 4000 ? 'Elevated' : 'Normal',
    },
    {
      id: 'no2',
      name: 'Nitrogen Dioxide',
      formula: 'NO₂',
      value: airQuality?.nitrogenDioxide,
      unit: 'µg/m³',
      source: 'High-temperature diesel exhausts & industrial burners',
      icon: Car,
      threshold: 40,
      status: airQuality?.nitrogenDioxide > 40 ? 'Elevated' : 'Normal',
    },
    {
      id: 'so2',
      name: 'Sulphur Dioxide',
      formula: 'SO₂',
      value: airQuality?.sulphurDioxide,
      unit: 'µg/m³',
      source: 'Industrial fuel combustion & coal thermal emissions',
      icon: Factory,
      threshold: 40,
      status: airQuality?.sulphurDioxide > 40 ? 'Elevated' : 'Normal',
    },
    {
      id: 'o3',
      name: 'Surface Ozone',
      formula: 'O₃',
      value: airQuality?.ozone,
      unit: 'µg/m³',
      source: 'Photochemical reaction of NOx & VOCs under sunlight',
      icon: Sun,
      threshold: 100,
      status: airQuality?.ozone > 100 ? 'Elevated' : 'Normal',
    },
  ];

  return (
    <div className="bg-white dark:bg-[#121c16] rounded-3xl p-6 border border-[#e6e9e1] dark:border-[#223328] shadow-sm">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-xl bg-eco-100 dark:bg-eco-950/80 text-eco-700 dark:text-eco-400 flex items-center justify-center">
          <Layers className="w-4 h-4" />
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Secondary Atmospheric Pollutants
          </h2>
          <span className="text-[11px] text-slate-400">
            Telemetry breakdown by pollutant gas
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {pollutants.map((p) => {
          const Icon = p.icon;
          const hasValue = p.value != null && !isNaN(p.value);
          const isElevated = hasValue && p.value > p.threshold;

          return (
            <div
              key={p.id}
              className="p-4 rounded-2xl bg-slate-50 dark:bg-[#16241c] border border-slate-200/80 dark:border-[#223528] flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-sm text-slate-900 dark:text-white">
                      {p.formula}
                    </span>
                    <span className="text-[11px] text-slate-500 truncate max-w-[100px]">
                      {p.name}
                    </span>
                  </div>
                  <Icon className="w-4 h-4 text-slate-400" />
                </div>

                <div className="text-xl font-extrabold text-slate-900 dark:text-white mb-1">
                  {hasValue ? p.value.toFixed(1) : '--'}
                  <span className="text-xs font-normal text-slate-400 ml-1">
                    {p.unit}
                  </span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-[10px] pt-2 border-t border-slate-200/50 dark:border-slate-800/60 text-slate-400">
                  <span className="truncate max-w-[120px]" title={p.source}>
                    {p.source}
                  </span>
                  <span
                    className={`font-semibold shrink-0 ${
                      isElevated
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {hasValue ? p.status : 'N/A'}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
