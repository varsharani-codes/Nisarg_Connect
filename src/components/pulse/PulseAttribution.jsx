import { Info, ExternalLink, ShieldAlert } from 'lucide-react';

export const PulseAttribution = () => {
  return (
    <footer className="bg-slate-50 dark:bg-[#101913] rounded-3xl p-6 border border-[#e2e6de] dark:border-[#1e2f24] text-xs text-slate-500 dark:text-slate-400 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200/60 dark:border-slate-800/60">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-eco-600 dark:text-eco-400 shrink-0" />
          <span className="font-bold text-slate-700 dark:text-slate-300">
            Data Attribution & Open Science Licensing
          </span>
        </div>
        <span className="text-[11px] text-slate-400">
          Updated under CC BY 4.0 & Open Data Terms
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-1">
            Primary Atmospheric & Meteorological Feeds
          </h4>
          <p className="text-[11px] leading-relaxed mb-2">
            Atmospheric composition (PM2.5, PM10, CO, NO₂, SO₂, O₃) and weather variables are provided by{' '}
            <a
              href="https://open-meteo.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-eco-600 dark:text-eco-400 hover:underline font-semibold inline-flex items-center gap-0.5"
            >
              Open-Meteo
              <ExternalLink className="w-2.5 h-2.5" />
            </a>
            , assimilating operational numerical weather prediction from the European Centre for Medium-Range Weather Forecasts (ECMWF) and Copernicus Atmosphere Monitoring Service (CAMS).
          </p>
        </div>

        <div>
          <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-1">
            Ground Sensing & Citizen Science
          </h4>
          <p className="text-[11px] leading-relaxed mb-2">
            Ground observations are supplemented by crowdsourced citizen reports registered through NisargConnect. Secondary reference sensor feeds can be queried via{' '}
            <a
              href="https://openaq.org"
              target="_blank"
              rel="noopener noreferrer"
              className="text-eco-600 dark:text-eco-400 hover:underline font-semibold inline-flex items-center gap-0.5"
            >
              OpenAQ v3
              <ExternalLink className="w-2.5 h-2.5" />
            </a>{' '}
            when an API key is configured.
          </p>
        </div>
      </div>

      {/* Advisory Notice */}
      <div className="p-3 rounded-2xl bg-white dark:bg-[#16231a] border border-slate-200/80 dark:border-slate-800/80 flex items-start gap-2.5 text-[11px]">
        <ShieldAlert className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed text-slate-600 dark:text-slate-300">
          <strong className="text-slate-900 dark:text-white">Community Advisory:</strong> Nisarg Pulse is an educational environmental intelligence platform for Pimpri-Chinchwad and Pune communities. Atmospheric model assimilations and community reports provide observational guidance and do not replace official statutory monitoring or emergency advisories issued by the Maharashtra Pollution Control Board (MPCB) or the Central Pollution Control Board (CPCB).
        </p>
      </div>
    </footer>
  );
};
