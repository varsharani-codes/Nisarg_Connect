/**
 * NISARG PULSE INTELLIGENCE SERVICE
 * Core data acquisition, caching, normalization, and community correlation engine.
 * Focus: Pimpri-Chinchwad (PCMC) & Pune, Maharashtra, India.
 */

export const PUNE_NEIGHBOURHOODS = [
  {
    id: 'pcmc-central',
    name: 'Pimpri-Chinchwad (PCMC Central)',
    sector: 'PCMC Municipal Zone',
    area: 'PCMC Central',
    isDefault: true,
    lat: 18.6298,
    lng: 73.7997,
    description: 'Civic and commercial heart of PCMC, with major road networks and urban settlements.',
  },
  {
    id: 'pune-central',
    name: 'Shivajinagar (Central Pune)',
    sector: 'PMC Urban Core',
    area: 'Pune Central',
    lat: 18.5314,
    lng: 73.8446,
    description: 'High-density commercial, transit, and educational hub in central Pune.',
  },
  {
    id: 'hinjewadi-tech',
    name: 'Hinjewadi Tech Zone',
    sector: 'Rajiv Gandhi Infotech Park',
    area: 'Pune West',
    lat: 18.5913,
    lng: 73.7389,
    description: 'Expansive IT corridor experiencing rapid suburban expansion and commuter transit.',
  },
  {
    id: 'kothrud',
    name: 'Kothrud / Paud Road',
    sector: 'PMC West Suburbs',
    area: 'Pune West',
    lat: 18.5074,
    lng: 73.8077,
    description: 'Dense residential neighborhood bounded by Tekdi hill systems and western arterial highways.',
  },
  {
    id: 'hadapsar',
    name: 'Hadapsar / Magarpatta',
    sector: 'PMC East',
    area: 'Pune East',
    lat: 18.5089,
    lng: 73.9260,
    description: 'Mixed residential township, tech park, and logistics corridor in eastern Pune.',
  },
  {
    id: 'bhosari-ind',
    name: 'Bhosari Industrial Belt',
    sector: 'PCMC MIDC Zone',
    area: 'PCMC North',
    lat: 18.6369,
    lng: 73.8442,
    description: 'Intense industrial manufacturing, casting, and logistics hub in northern PCMC.',
  },
  {
    id: 'nigdi-pradhikaran',
    name: 'Nigdi / Pradhikaran',
    sector: 'PCMC Green Residential',
    area: 'PCMC West',
    lat: 18.6536,
    lng: 73.7663,
    description: 'Planned residential zone known for extensive tree cover and Pawana river proximity.',
  },
  {
    id: 'viman-nagar',
    name: 'Viman Nagar / Airport Area',
    sector: 'PMC North-East',
    area: 'Pune North-East',
    lat: 18.5679,
    lng: 73.9143,
    description: 'Transit-heavy neighborhood surrounding Pune International Airport.',
  },
];

// In-memory cache with 10-minute TTL to respect external API quotas and avoid redundant requests
const pulseCache = new Map();
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

export function clearPulseCache() {
  pulseCache.clear();
}

/**
 * Calculates Haversine distance in kilometers between two geo coordinates
 */
export function calculateHaversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Maps WMO Weather Interpretation Codes to human-readable strings
 */
export function getWmoWeatherDescription(code) {
  if (code === null || code === undefined) return 'Unknown Weather';
  const c = Number(code);
  if (c === 0) return 'Clear sky';
  if (c === 1) return 'Mainly clear';
  if (c === 2) return 'Partly cloudy';
  if (c === 3) return 'Overcast';
  if (c === 45 || c === 48) return 'Fog / Haze';
  if (c >= 51 && c <= 55) return 'Light drizzle';
  if (c >= 61 && c <= 65) return 'Rain showers';
  if (c >= 71 && c <= 77) return 'Snow flakes';
  if (c >= 80 && c <= 82) return 'Moderate rain';
  if (c >= 95 && c <= 99) return 'Thunderstorm';
  return 'Cloudy';
}

/**
 * US EPA Breakpoints for PM2.5 (24-hour concentration in ug/m3)
 */
export const PM25_BREAKPOINTS = [
  { cLow: 0.0, cHigh: 12.0, iLow: 0, iHigh: 50 },
  { cLow: 12.1, cHigh: 35.4, iLow: 51, iHigh: 100 },
  { cLow: 35.5, cHigh: 55.4, iLow: 101, iHigh: 150 },
  { cLow: 55.5, cHigh: 150.4, iLow: 151, iHigh: 200 },
  { cLow: 150.5, cHigh: 250.4, iLow: 201, iHigh: 300 },
  { cLow: 250.5, cHigh: 500.4, iLow: 301, iHigh: 500 },
];

/**
 * US EPA Breakpoints for PM10 (24-hour concentration in ug/m3)
 */
export const PM10_BREAKPOINTS = [
  { cLow: 0, cHigh: 54, iLow: 0, iHigh: 50 },
  { cLow: 55, cHigh: 154, iLow: 51, iHigh: 100 },
  { cLow: 155, cHigh: 254, iLow: 101, iHigh: 150 },
  { cLow: 255, cHigh: 354, iLow: 151, iHigh: 200 },
  { cLow: 355, cHigh: 424, iLow: 201, iHigh: 300 },
  { cLow: 425, cHigh: 604, iLow: 301, iHigh: 500 },
];

/**
 * Linear piecewise interpolation according to US EPA AQI methodology:
 * Ip = [ (Ihi - Ilow) / (BPhi - BPlow) ] * (Cp - BPlow) + Ilow
 */
export function calculatePollutantAqi(conc, breakpoints) {
  if (conc === null || conc === undefined || isNaN(conc) || conc < 0) return null;
  const c = Number(conc);

  for (const bp of breakpoints) {
    if (c >= bp.cLow && c <= bp.cHigh) {
      return Math.round(
        ((bp.iHigh - bp.iLow) / (bp.cHigh - bp.cLow)) * (c - bp.cLow) + bp.iLow
      );
    }
  }

  // Cap at 500 if above highest documented breakpoint
  if (c > breakpoints[breakpoints.length - 1].cHigh) {
    return 500;
  }
  return null;
}

/**
 * Computes composite US AQI from PM2.5 and PM10 using standard EPA breakpoints
 */
export function calculateUsAqiFromPollutants(pm25, pm10) {
  const aqi25 = calculatePollutantAqi(pm25, PM25_BREAKPOINTS);
  const aqi10 = calculatePollutantAqi(pm10, PM10_BREAKPOINTS);

  if (aqi25 === null && aqi10 === null) return null;
  if (aqi25 === null) return aqi10;
  if (aqi10 === null) return aqi25;
  return Math.max(aqi25, aqi10);
}

/**
 * Categorizes US AQI index according to standard environmental index guidelines
 */
export function getAqiCategory(aqi) {
  if (aqi === null || aqi === undefined || isNaN(aqi)) {
    return {
      label: 'Unavailable',
      level: 'unknown',
      color: '#64748b',
      textColor: 'text-slate-500',
      bgColor: 'bg-slate-100 dark:bg-slate-800',
      borderColor: 'border-slate-300 dark:border-slate-700',
      advice: 'Telemetry currently unavailable. Check back after next model assimilation cycle.',
    };
  }

  const val = Number(aqi);

  if (val <= 50) {
    return {
      label: 'Good',
      level: 'good',
      color: '#10b981',
      textColor: 'text-emerald-700 dark:text-emerald-300',
      bgColor: 'bg-emerald-50 dark:bg-emerald-950/60',
      borderColor: 'border-emerald-300 dark:border-emerald-800',
      advice: 'Air quality is satisfactory. Favorable conditions for outdoor exercise, walking, and tree plantation.',
    };
  }
  if (val <= 100) {
    return {
      label: 'Moderate',
      level: 'moderate',
      color: '#eab308',
      textColor: 'text-yellow-700 dark:text-yellow-300',
      bgColor: 'bg-yellow-50 dark:bg-yellow-950/60',
      borderColor: 'border-yellow-300 dark:border-yellow-800',
      advice: 'Acceptable air quality. Unusually sensitive individuals may consider reducing prolonged outdoor exertion.',
    };
  }
  if (val <= 150) {
    return {
      label: 'Sensitive Groups',
      level: 'sensitive',
      color: '#f97316',
      textColor: 'text-orange-700 dark:text-orange-300',
      bgColor: 'bg-orange-50 dark:bg-orange-950/60',
      borderColor: 'border-orange-300 dark:border-orange-800',
      advice: 'Children, elders, and individuals with respiratory sensitivities should moderate heavy outdoor activity.',
    };
  }
  if (val <= 200) {
    return {
      label: 'Unhealthy',
      level: 'unhealthy',
      color: '#ef4444',
      textColor: 'text-rose-700 dark:text-rose-300',
      bgColor: 'bg-rose-50 dark:bg-rose-950/60',
      borderColor: 'border-rose-300 dark:border-rose-800',
      advice: 'General population may experience noticeable irritation. Opt for public transport and avoid outdoor waste burning.',
    };
  }
  if (val <= 300) {
    return {
      label: 'Very Unhealthy',
      level: 'very-unhealthy',
      color: '#8b5cf6',
      textColor: 'text-purple-700 dark:text-purple-300',
      bgColor: 'bg-purple-50 dark:bg-purple-950/60',
      borderColor: 'border-purple-300 dark:border-purple-800',
      advice: 'Atmospheric conditions degraded. Wear filtration masks near busy transit corridors and industrial sectors.',
    };
  }
  return {
    label: 'Hazardous',
    level: 'hazardous',
    color: '#7f1d1d',
    textColor: 'text-rose-950 dark:text-rose-200',
    bgColor: 'bg-rose-100 dark:bg-rose-950/80',
    borderColor: 'border-rose-500',
    advice: 'Severe particulate buildup. Restrict outdoor exposure and alert community members to avoid unnecessary combustion.',
  };
}

/**
 * Classifies data freshness based on source measurement timestamp
 */
export function classifyFreshness(measuredAt) {
  if (!measuredAt) {
    return { status: 'stale', label: 'Missing timestamp', ageMinutes: Infinity, color: 'rose' };
  }

  let parseable = String(measuredAt).trim();
  // If string has no timezone offset or Z and matches ISO without offset, parse with +05:30
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(parseable)) {
    parseable = `${parseable.length === 16 ? parseable + ':00' : parseable}+05:30`;
  }

  const measuredTime = new Date(parseable).getTime();
  if (isNaN(measuredTime)) {
    return { status: 'stale', label: 'Invalid timestamp', ageMinutes: Infinity, color: 'rose' };
  }

  const ageMinutes = Math.max(0, Math.round((Date.now() - measuredTime) / (60 * 1000)));

  if (ageMinutes < 120) {
    return { status: 'live', label: 'Live telemetry (<2h)', ageMinutes, color: 'emerald' };
  }
  if (ageMinutes < 360) {
    return { status: 'recent', label: `Recent (${Math.round(ageMinutes / 60)}h ago)`, ageMinutes, color: 'amber' };
  }
  return { status: 'stale', label: `Stale (${Math.round(ageMinutes / 60)}h ago)`, ageMinutes, color: 'rose' };
}

/**
 * Normalizes raw API responses from Open-Meteo into consistent, reliable frontend models
 */
export function normalizePulseData(aqRaw, weatherRaw, locationMeta = {}) {
  const currentAq = aqRaw?.current || {};
  const currentWeather = weatherRaw?.current || {};
  const currentUnits = aqRaw?.current_units || {};
  const weatherUnits = weatherRaw?.current_units || {};
  const hourly = aqRaw?.hourly || {};
  const weatherHourly = weatherRaw?.hourly || {};

  const timeStr = currentAq.time || currentWeather.time || new Date().toISOString();
  const freshness = classifyFreshness(timeStr);

  let aqiVal = null;
  let aqiProvenance = 'unavailable';

  if (currentAq.us_aqi !== undefined && currentAq.us_aqi !== null && !isNaN(currentAq.us_aqi)) {
    aqiVal = Math.round(currentAq.us_aqi);
    aqiProvenance = 'provider_supplied'; // Model-assimilated US AQI from Open-Meteo CAMS
  } else {
    const localCalc = calculateUsAqiFromPollutants(currentAq.pm2_5, currentAq.pm10);
    if (localCalc !== null) {
      aqiVal = localCalc;
      aqiProvenance = 'locally_calculated_epa'; // Interpolated locally via EPA piecewise breakpoints
    }
  }

  const aqiCat = getAqiCategory(aqiVal);

  // Parse 24-hour historical progression from hourly arrays
  const hourlyTrends = [];
  if (Array.isArray(hourly.time)) {
    const times = hourly.time;
    const pm25List = Array.isArray(hourly.pm2_5) ? hourly.pm2_5 : [];
    const pm10List = Array.isArray(hourly.pm10) ? hourly.pm10 : [];
    const aqiList = Array.isArray(hourly.us_aqi) ? hourly.us_aqi : [];
    const weatherTimes = Array.isArray(weatherHourly.time) ? weatherHourly.time : [];
    const tempList = Array.isArray(weatherHourly.temperature_2m) ? weatherHourly.temperature_2m : [];

    // Find current index or slice up to 72 available historical hours for 24h/48h/72h trends
    const nowIdx = times.findIndex(t => t.startsWith(timeStr.slice(0, 13)));
    const endIdx = nowIdx !== -1 ? Math.min(times.length, nowIdx + 1) : times.length;
    const startIdx = Math.max(0, endIdx - 72);

    for (let i = startIdx; i < endIdx; i++) {
      const rawHour = times[i];
      let hourLabel = '';
      try {
        const d = new Date(rawHour);
        hourLabel = isNaN(d.getTime()) ? rawHour.slice(-5) : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
      } catch {
        hourLabel = rawHour.slice(-5);
      }

      // Map corresponding temperature if available
      let matchedTemp = null;
      const wIdx = weatherTimes.indexOf(rawHour);
      if (wIdx !== -1 && tempList[wIdx] !== undefined) {
        matchedTemp = tempList[wIdx];
      }

      // Determine hourly AQI (provider-supplied or piecewise calculated)
      let hourlyAqi = null;
      if (aqiList[i] !== undefined && aqiList[i] !== null && !isNaN(aqiList[i])) {
        hourlyAqi = Math.round(aqiList[i]);
      } else if (pm25List[i] != null || pm10List[i] != null) {
        hourlyAqi = calculateUsAqiFromPollutants(pm25List[i], pm10List[i]);
      }

      hourlyTrends.push({
        time: rawHour,
        label: hourLabel,
        aqi: hourlyAqi,
        pm25: pm25List[i] !== undefined && pm25List[i] !== null ? Math.round(pm25List[i] * 10) / 10 : null,
        pm10: pm10List[i] !== undefined && pm10List[i] !== null ? Math.round(pm10List[i] * 10) / 10 : null,
        temperature: matchedTemp !== null ? Math.round(matchedTemp * 10) / 10 : null,
      });
    }
  }

  // Assess data completeness
  const validTrendReadings = hourlyTrends.filter(h => h.pm25 !== null && h.pm10 !== null).length;
  const dataCompletenessPercent = hourlyTrends.length > 0 ? Math.round((validTrendReadings / hourlyTrends.length) * 100) : 0;

  const weatherConditionText = getWmoWeatherDescription(currentWeather.weather_code);

  return {
    location: {
      id: locationMeta.id || 'custom',
      name: locationMeta.name || 'Pimpri-Chinchwad / Pune Metro',
      sector: locationMeta.sector || 'Maharashtra, India',
      lat: aqRaw?.latitude || locationMeta.lat || 18.6298,
      lng: aqRaw?.longitude || locationMeta.lng || 73.7997,
      elevation: aqRaw?.elevation || 560,
    },
    measurements: {
      aqi: aqiVal,
      aqiCategory: aqiCat,
      aqiProvenance: aqiProvenance,
      europeanAqi: currentAq.european_aqi ?? null,
      pm25: currentAq.pm2_5 !== undefined && currentAq.pm2_5 !== null ? Math.round(currentAq.pm2_5 * 10) / 10 : null,
      pm25Unit: currentUnits.pm2_5 || 'μg/m³',
      pm10: currentAq.pm10 !== undefined && currentAq.pm10 !== null ? Math.round(currentAq.pm10 * 10) / 10 : null,
      pm10Unit: currentUnits.pm10 || 'μg/m³',
      carbonMonoxide: currentAq.carbon_monoxide !== undefined && currentAq.carbon_monoxide !== null ? Math.round(currentAq.carbon_monoxide) : null,
      nitrogenDioxide: currentAq.nitrogen_dioxide !== undefined && currentAq.nitrogen_dioxide !== null ? Math.round(currentAq.nitrogen_dioxide * 10) / 10 : null,
      sulphurDioxide: currentAq.sulphur_dioxide !== undefined && currentAq.sulphur_dioxide !== null ? Math.round(currentAq.sulphur_dioxide * 10) / 10 : null,
      ozone: currentAq.ozone !== undefined && currentAq.ozone !== null ? Math.round(currentAq.ozone * 10) / 10 : null,
    },
    // Convenient aliases for UI components:
    airQuality: {
      usAqi: aqiVal,
      aqiProvenance: aqiProvenance,
      pm2_5: currentAq.pm2_5 !== undefined && currentAq.pm2_5 !== null ? Math.round(currentAq.pm2_5 * 10) / 10 : null,
      pm10: currentAq.pm10 !== undefined && currentAq.pm10 !== null ? Math.round(currentAq.pm10 * 10) / 10 : null,
      carbonMonoxide: currentAq.carbon_monoxide !== undefined && currentAq.carbon_monoxide !== null ? Math.round(currentAq.carbon_monoxide) : null,
      nitrogenDioxide: currentAq.nitrogen_dioxide !== undefined && currentAq.nitrogen_dioxide !== null ? Math.round(currentAq.nitrogen_dioxide * 10) / 10 : null,
      sulphurDioxide: currentAq.sulphur_dioxide !== undefined && currentAq.sulphur_dioxide !== null ? Math.round(currentAq.sulphur_dioxide * 10) / 10 : null,
      ozone: currentAq.ozone !== undefined && currentAq.ozone !== null ? Math.round(currentAq.ozone * 10) / 10 : null,
    },
    weather: {
      temperature: currentWeather.temperature_2m !== undefined && currentWeather.temperature_2m !== null ? Math.round(currentWeather.temperature_2m * 10) / 10 : null,
      temperatureUnit: weatherUnits.temperature_2m || '°C',
      humidity: currentWeather.relative_humidity_2m !== undefined && currentWeather.relative_humidity_2m !== null ? Math.round(currentWeather.relative_humidity_2m) : null,
      humidityUnit: weatherUnits.relative_humidity_2m || '%',
      precipitation: currentWeather.precipitation ?? 0,
      precipitationUnit: weatherUnits.precipitation || 'mm',
      windSpeed: currentWeather.wind_speed_10m !== undefined && currentWeather.wind_speed_10m !== null ? Math.round(currentWeather.wind_speed_10m * 10) / 10 : null,
      windSpeedUnit: weatherUnits.wind_speed_10m || 'km/h',
      windDirection: currentWeather.wind_direction_10m ?? null,
      weatherCondition: weatherConditionText,
      condition: weatherConditionText,
    },
    hourlyTrends,
    hourly: hourlyTrends.map(h => ({
      time: h.time,
      usAqi: h.aqi,
      pm2_5: h.pm25,
      pm10: h.pm10,
      temperature: h.temperature,
    })),
    qualityMeta: {
      timestamp: timeStr,
      freshness,
      dataCompletenessPercent,
      isSufficient: dataCompletenessPercent >= 70,
      sourceAttribution: 'Open-Meteo Air Quality & Weather API (Copernicus CAMS & ECMWF)',
      license: 'Open Database License (ODbL) / CC-BY 4.0',
      retrievedAt: new Date().toISOString(),
    },
    freshness: freshness.status,
    measuredAt: timeStr,
    source: 'Open-Meteo Air Quality & Weather API (Copernicus CAMS & ECMWF)',
  };
}

/**
 * Fetches live environmental intelligence for a latitude/longitude pair
 * Uses memory caching and 8s timeout with AbortController
 */
export async function fetchNeighbourhoodPulse({
  lat,
  lng,
  locationMeta = {},
  forceRefresh = false,
  signal = null,
  fetchFn = fetch,
}) {
  const cacheKey = `${Number(lat).toFixed(3)}_${Number(lng).toFixed(3)}`;
  const cached = pulseCache.get(cacheKey);

  if (!forceRefresh && cached && (Date.now() - cached.fetchedAt < CACHE_TTL_MS)) {
    return { data: cached.data, isCached: true, error: null };
  }

  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => timeoutController.abort(), 12000);

  const activeSignal = signal || timeoutController.signal;

  const aqUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lng}&current=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,european_aqi,us_aqi&hourly=pm10,pm2_5,us_aqi,european_aqi&past_days=3&forecast_days=1&timezone=Asia%2FKolkata`;
  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,wind_direction_10m&hourly=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m&past_days=3&forecast_days=1&timezone=Asia%2FKolkata`;

  try {
    const [aqRes, weatherRes] = await Promise.all([
      fetchFn(aqUrl, { signal: activeSignal }),
      fetchFn(weatherUrl, { signal: activeSignal }),
    ]);

    clearTimeout(timeoutId);

    if (!aqRes.ok) {
      throw new Error(`Air Quality API HTTP ${aqRes.status}: ${aqRes.statusText || 'Fetch Error'}`);
    }
    if (!weatherRes.ok) {
      throw new Error(`Weather API HTTP ${weatherRes.status}: ${weatherRes.statusText || 'Fetch Error'}`);
    }

    const [aqData, weatherData] = await Promise.all([
      aqRes.json(),
      weatherRes.json(),
    ]);

    const normalized = normalizePulseData(aqData, weatherData, locationMeta);

    // Save to cache
    pulseCache.set(cacheKey, {
      fetchedAt: Date.now(),
      data: normalized,
    });

    return { data: normalized, isCached: false, error: null };
  } catch (err) {
    clearTimeout(timeoutId);

    if (err.name === 'AbortError') {
      const timeoutErr = new Error('Environmental data request timed out (12s limit). Please check your connection and retry.');
      return {
        data: null,
        isCached: false,
        error: timeoutErr
      };
    }

    return {
      data: null,
      isCached: false,
      error: new Error(`Failed to load external environmental readings: ${err.message || 'Network error'}`)
    };
  }
}

/**
 * High-level pulse fetcher that returns data directly or throws on unhandled error
 */
export async function fetchPulseData(lat, lng, options = {}) {
  const { forceRefresh = false, signal = null, neighborhoodName = '', fetchFn = fetch } = options;
  const res = await fetchNeighbourhoodPulse({
    lat,
    lng,
    locationMeta: { name: neighborhoodName, lat, lng },
    forceRefresh,
    signal,
    fetchFn,
  });

  if (res.error) {
    throw res.error;
  }
  return res.data;
}

/**
 * Evidence-based trend explanation generator (Correlation != Causation)
 */
export function explainTrendInsight(arg1, arg2) {
  // Signature A: explainTrendInsight(metric, trendDataArray)
  if (typeof arg1 === 'string' && Array.isArray(arg2)) {
    const data = arg2.filter(d => d.value !== null && !isNaN(d.value));
    if (data.length < 2) {
      return 'Fewer than two observational data points available for trend calculation.';
    }
    const first = data[0].value;
    const last = data[data.length - 1].value;
    const diff = last - first;
    const direction = diff > 3 ? 'a rising trend' : diff < -3 ? 'a decreasing trend' : 'relatively stable levels';

    return `Observations over the past ${data.length} intervals indicate ${direction} (${first} → ${last}). In Pune and PCMC, diurnal atmospheric boundary layer shifts and traffic or meteorological dispersion significantly influence local readings. Note: Environmental correlation does not establish direct causation.`;
  }

  // Signature B: explainTrendInsight(pulseData)
  const pulseData = arg1;
  const pm25 = pulseData?.measurements?.pm25 ?? pulseData?.airQuality?.pm2_5;
  const pm10 = pulseData?.measurements?.pm10 ?? pulseData?.airQuality?.pm10;
  const aqiCat = pulseData?.measurements?.aqiCategory || getAqiCategory(pulseData?.airQuality?.usAqi || pulseData?.measurements?.aqi);
  const windSpeed = pulseData?.weather?.windSpeed;
  const humidity = pulseData?.weather?.humidity;

  if (pm25 === undefined && pm10 === undefined) {
    return 'Insufficient data to compute trend insights.';
  }

  const insights = [];
  if (pm25 !== null && pm25 !== undefined) {
    insights.push(`Current PM2.5: ${pm25} μg/m³.`);
  }
  if (pm10 !== null && pm10 !== undefined) {
    insights.push(`Current PM10: ${pm10} μg/m³.`);
  }
  if (windSpeed !== null && windSpeed !== undefined && windSpeed < 5) {
    insights.push(`Light surface winds (${windSpeed} km/h) limit atmospheric dispersion.`);
  }
  if (humidity !== null && humidity !== undefined && humidity > 75) {
    insights.push(`High relative humidity (${humidity}%) can slow the vertical dissipation of suspended aerosols.`);
  }

  const categoryLabel = aqiCat?.label || 'Moderate';
  insights.push(`Classification: ${categoryLabel}. Note: Environmental measurements reflect numerical atmospheric model assimilations (0.25° grid resolution); correlation with specific local activities does not demonstrate direct causation.`);

  return insights.join(' ');
}

/**
 * Detects possible duplicate/clustered reports in the same neighborhood within 7 days
 * Supports both:
 * 1. detectNearbyDuplicates(reports, currentReport) -> { isClustered, similarCount, similarReports }
 * 2. detectNearbyDuplicates(reports, radiusKm = 2.0) -> Array of duplicate pairs
 */
export function detectNearbyDuplicates(reports, currentReportOrRadius = 2.0) {
  if (!Array.isArray(reports) || reports.length === 0) {
    if (typeof currentReportOrRadius === 'object' && currentReportOrRadius !== null) {
      return { isClustered: false, similarCount: 0, similarReports: [] };
    }
    return [];
  }

  // Signature A: reports list + single new report
  if (typeof currentReportOrRadius === 'object' && currentReportOrRadius !== null) {
    const currentReport = currentReportOrRadius;
    const currentCategory = (currentReport.category || '').toLowerCase();
    const currentLoc = (currentReport.location || currentReport.description || '').toLowerCase();
    const currentCreatedAt = new Date(currentReport.createdAt || currentReport.created_at || Date.now()).getTime();

    const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

    const similar = reports.filter(r => {
      if (r.id === currentReport.id) return false;
      const sameCat = (r.category || '').toLowerCase() === currentCategory;
      const sameLoc = (r.location || r.description || '').toLowerCase().includes(currentLoc) ||
        currentLoc.includes((r.location || r.description || '').toLowerCase());
      const rTime = new Date(r.createdAt || r.created_at || 0).getTime();
      const isRecent = Math.abs(currentCreatedAt - rTime) <= SEVEN_DAYS_MS;

      return sameCat && (sameLoc || isRecent);
    });

    return {
      isClustered: similar.length > 0,
      similarCount: similar.length,
      similarReports: similar,
    };
  }

  // Signature B: pairwise cluster detector across reports array
  const radiusKm = typeof currentReportOrRadius === 'number' ? currentReportOrRadius : 2.0;
  const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
  const duplicates = [];
  const seenPairs = new Set();

  for (let i = 0; i < reports.length; i++) {
    for (let j = i + 1; j < reports.length; j++) {
      const a = reports[i];
      const b = reports[j];

      if (!a || !b || a.id === b.id) continue;
      if ((a.category || '').toLowerCase() !== (b.category || '').toLowerCase()) continue;

      const timeA = new Date(a.created_at || a.createdAt || 0).getTime();
      const timeB = new Date(b.created_at || b.createdAt || 0).getTime();
      if (Math.abs(timeA - timeB) > SEVEN_DAYS_MS) continue;

      let isNearby = false;
      let dist = 0;
      if (a.location_lat && a.location_lng && b.location_lat && b.location_lng) {
        dist = calculateHaversineDistance(a.location_lat, a.location_lng, b.location_lat, b.location_lng);
        isNearby = dist <= radiusKm;
      } else {
        const locA = (a.location || a.description || '').toLowerCase();
        const locB = (b.location || b.description || '').toLowerCase();
        isNearby = locA.includes(locB) || locB.includes(locA) || (a.neighborhood && a.neighborhood === b.neighborhood);
      }

      if (isNearby) {
        const pairKey = [a.id, b.id].sort().join(':');
        if (!seenPairs.has(pairKey)) {
          seenPairs.add(pairKey);
          duplicates.push({
            primaryIssueId: a.id,
            secondaryIssueId: b.id,
            category: a.category,
            distanceKm: dist,
          });
        }
      }
    }
  }

  return duplicates;
}

/**
 * Suggests targeted community missions based on observed environmental conditions
 */
export function generatePulseMissions(pulseData, activeIssues = []) {
  const missions = [];
  const aqiVal = pulseData?.measurements?.aqi ?? pulseData?.airQuality?.usAqi ?? 50;
  const pm25Val = pulseData?.measurements?.pm25 ?? pulseData?.airQuality?.pm2_5 ?? 30;

  if (aqiVal > 100 || pm25Val > 50) {
    missions.push({
      id: 'm_clean_transit',
      actionId: 'pulse-act-m_clean_transit',
      title: 'Active Commute & Emission Reduction',
      category: 'Transit',
      urgency: 'Medium',
      description: 'Use metro/bus or carpool today to reduce neighbourhood combustion emissions.',
      challengeId: 'ch4', // Maps to existing "Use public transport" challenge
      campaignId: 'c1',
      points: 35,
      reason: 'Elevated particulate matter detected in ambient air.',
    });
    missions.push({
      id: 'm_report_burning',
      title: 'Monitor & Report Biomass / Waste Burning',
      category: 'Community Watch',
      urgency: 'High',
      description: 'Spot dry leaf or plastic waste burning? File a verified geo-tagged report immediately.',
      actionType: 'report_issue',
      points: 25,
      reason: 'Local smoke plumes exacerbate ground particulate levels.',
    });
  }

  // Check community issue signals in the area
  const treeIssues = activeIssues.filter(i => (i.category || '').toLowerCase().includes('tree'));
  if (treeIssues.length > 0) {
    missions.push({
      id: 'm_tree_protection',
      title: 'Sapling Stewardship & Tree Protection',
      category: 'Tree Conservation',
      urgency: 'Medium',
      description: 'Several tree-cutting alerts reported nearby. Plant or water neighbourhood saplings.',
      challengeId: 'ch3', // Maps to "Plant one tree" challenge
      campaignId: 'c2',
      points: 50,
      reason: 'Tree felling reports registered in neighbourhood.',
    });
  }

  const wasteIssues = activeIssues.filter(i =>
    (i.category || '').toLowerCase().includes('plastic') ||
    (i.category || '').toLowerCase().includes('garbage')
  );
  if (wasteIssues.length > 0) {
    missions.push({
      id: 'm_cleanup_spot',
      title: 'Community Clean Spot Action',
      category: 'Waste Management',
      urgency: 'Medium',
      description: 'Open garbage accumulation flagged in this sector. Join or log a waste cleanup action.',
      actionType: 'record_action',
      actionId: 'a6', // Maps to "Cleaned a public area"
      points: 40,
      reason: 'Plastic/garbage dump report lodged in area.',
    });
  }

  const waterIssues = activeIssues.filter(i => (i.category || '').toLowerCase().includes('water'));
  if (waterIssues.length > 0) {
    missions.push({
      id: 'm_water_watch',
      title: 'Stream & Drain Monitoring',
      category: 'Water Watch',
      urgency: 'Medium',
      description: 'Runoff or foam reported along local riverbanks. Report effluent discharge.',
      actionType: 'report_issue',
      points: 30,
      reason: 'Water discharge report active in area.',
    });
  }

  // Baseline stewardship mission
  if (missions.length === 0) {
    missions.push({
      id: 'm_daily_steward',
      title: 'Neighbourhood Eco-Check',
      category: 'General Stewardship',
      urgency: 'Low',
      description: 'Conditions are favorable. Log your daily reusable bottle or water conservation habit.',
      challengeId: 'ch1',
      points: 15,
      reason: 'Routine environmental stewardship.',
    });
  }

  return missions;
}

/**
 * Searches global locations using Open-Meteo Geocoding API merged with regional presets
 */
export async function searchGlobalLocations(query, options = {}) {
  const { signal = null, fetchFn = fetch } = options;
  const q = (query || '').trim();
  if (!q) return [];

  // Match preset Pune/PCMC neighbourhoods first
  const lowerQ = q.toLowerCase();
  const matchedPresets = PUNE_NEIGHBOURHOODS.filter(n =>
    n.name.toLowerCase().includes(lowerQ) ||
    n.area.toLowerCase().includes(lowerQ) ||
    n.sector.toLowerCase().includes(lowerQ) ||
    (n.description && n.description.toLowerCase().includes(lowerQ))
  ).map(n => ({
    ...n,
    isPreset: true,
  }));

  // Query Open-Meteo Geocoding API (worldwide, open, free, no secret key needed)
  let remoteResults = [];
  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=8&language=en&format=json`;
    const res = await fetchFn(url, { signal });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.results)) {
        remoteResults = data.results.map(r => ({
          id: `om-${r.id}`,
          name: r.name,
          area: r.admin1 || r.country || '',
          sector: [r.admin2, r.admin1, r.country].filter(Boolean).join(', ') || r.country || 'Global Location',
          country: r.country || '',
          countryCode: r.country_code || '',
          lat: r.latitude,
          lng: r.longitude,
          elevation: r.elevation || 0,
          description: [r.name, r.admin1, r.country].filter(Boolean).join(', '),
          isCustom: true,
        }));
      }
    }
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    console.warn('[searchGlobalLocations error]:', err);
  }

  // Deduplicate results based on close coordinates
  const allResults = [...matchedPresets];
  for (const remote of remoteResults) {
    const isDuplicate = allResults.some(existing =>
      calculateHaversineDistance(existing.lat, existing.lng, remote.lat, remote.lng) < 5
    );
    if (!isDuplicate) {
      allResults.push(remote);
    }
  }

  return allResults;
}

/**
 * Reverse geocodes latitude and longitude into a readable place description
 */
export async function reverseGeocodeCoordinates(lat, lng, options = {}) {
  const { signal = null, fetchFn = fetch } = options;

  // Check if near any preset
  for (const preset of PUNE_NEIGHBOURHOODS) {
    if (calculateHaversineDistance(lat, lng, preset.lat, preset.lng) < 3) {
      return {
        id: preset.id,
        name: `${preset.name} (Your Area)`,
        area: preset.area,
        sector: preset.sector,
        lat,
        lng,
        isCurrentLocation: true,
      };
    }
  }

  try {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`;
    const res = await fetchFn(url, { signal });
    if (res.ok) {
      const data = await res.json();
      const placeName = data.locality || data.city || data.principalSubdivision || 'Current Location';
      const sector = [data.city, data.principalSubdivision, data.countryName].filter(Boolean).join(', ');
      return {
        id: `current-${Number(lat).toFixed(4)}-${Number(lng).toFixed(4)}`,
        name: `${placeName} (Current Location)`,
        area: data.principalSubdivision || data.countryName || 'Current Location',
        sector: sector || 'Detected via Device Geolocation',
        lat,
        lng,
        isCurrentLocation: true,
      };
    }
  } catch (err) {
    console.warn('[reverseGeocodeCoordinates error]:', err);
  }

  // Fallback to coordinate descriptor
  return {
    id: `current-${Number(lat).toFixed(4)}-${Number(lng).toFixed(4)}`,
    name: `Current Location (${Number(lat).toFixed(2)}°N, ${Number(lng).toFixed(2)}°E)`,
    area: 'Current Location',
    sector: 'Detected via Device Geolocation',
    lat,
    lng,
    isCurrentLocation: true,
  };
}
