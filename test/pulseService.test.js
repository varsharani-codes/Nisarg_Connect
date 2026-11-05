import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getWmoWeatherDescription,
  getAqiCategory,
  classifyFreshness,
  normalizePulseData,
  detectNearbyDuplicates,
  generatePulseMissions,
  explainTrendInsight,
  calculatePollutantAqi,
  calculateUsAqiFromPollutants,
  calculateHaversineDistance,
  clearPulseCache,
  searchGlobalLocations,
  reverseGeocodeCoordinates,
  PM25_BREAKPOINTS,
  PM10_BREAKPOINTS,
  PUNE_NEIGHBOURHOODS
} from '../src/services/pulseService.js';

test('PUNE_NEIGHBOURHOODS contains Pimpri-Chinchwad as primary suggested area', () => {
  const pcmc = PUNE_NEIGHBOURHOODS.find(n => n.id === 'pcmc-central');
  assert.ok(pcmc, 'PCMC central must be configured');
  assert.equal(pcmc.isDefault, true);
  assert.ok(pcmc.lat > 18 && pcmc.lat < 19);
  assert.ok(pcmc.lng > 73 && pcmc.lng < 74);
});

test('getWmoWeatherDescription maps weather codes accurately', () => {
  assert.equal(getWmoWeatherDescription(0), 'Clear sky');
  assert.equal(getWmoWeatherDescription(2), 'Partly cloudy');
  assert.equal(getWmoWeatherDescription(45), 'Fog / Haze');
  assert.equal(getWmoWeatherDescription(63), 'Rain showers');
  assert.equal(getWmoWeatherDescription(95), 'Thunderstorm');
  assert.equal(getWmoWeatherDescription(null), 'Unknown Weather');
  assert.equal(getWmoWeatherDescription(undefined), 'Unknown Weather');
});

test('getAqiCategory categorizes values into appropriate environmental bands', () => {
  assert.equal(getAqiCategory(25).label, 'Good');
  assert.equal(getAqiCategory(75).label, 'Moderate');
  assert.equal(getAqiCategory(120).label, 'Sensitive Groups');
  assert.equal(getAqiCategory(180).label, 'Unhealthy');
  assert.equal(getAqiCategory(250).label, 'Very Unhealthy');
  assert.equal(getAqiCategory(350).label, 'Hazardous');
  assert.equal(getAqiCategory(null).label, 'Unavailable');
  assert.equal(getAqiCategory(NaN).label, 'Unavailable');
});

test('classifyFreshness accurately computes live vs recent vs stale data', () => {
  const now = new Date();
  assert.equal(classifyFreshness(now.toISOString()).status, 'live');

  const fourHoursAgo = new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString();
  assert.equal(classifyFreshness(fourHoursAgo).status, 'recent');

  const tenHoursAgo = new Date(Date.now() - 10 * 60 * 60 * 1000).toISOString();
  assert.equal(classifyFreshness(tenHoursAgo).status, 'stale');

  assert.equal(classifyFreshness(null).status, 'stale');
  assert.equal(classifyFreshness('invalid-date').status, 'stale');
});

test('normalizePulseData correctly normalizes complete Open-Meteo payloads', () => {
  const mockAq = {
    latitude: 18.6298,
    longitude: 73.7997,
    elevation: 560,
    current: {
      time: '2026-10-18T22:00',
      pm2_5: 42.5,
      pm10: 45.6,
      us_aqi: 116,
      carbon_monoxide: 639,
      nitrogen_dioxide: 27.6,
      sulphur_dioxide: 15.4,
      ozone: 51,
    },
    current_units: {
      pm2_5: 'μg/m³',
      pm10: 'μg/m³',
    },
    hourly: {
      time: ['2026-10-18T20:00', '2026-10-18T21:00', '2026-10-18T22:00'],
      pm2_5: [38.2, 40.1, 42.5],
      pm10: [41.0, 43.5, 45.6],
      us_aqi: [105, 110, 116],
    }
  };

  const mockWeather = {
    current: {
      time: '2026-10-18T22:00',
      temperature_2m: 26.2,
      relative_humidity_2m: 66,
      precipitation: 0,
      weather_code: 0,
      wind_speed_10m: 5.2,
      wind_direction_10m: 264,
    },
    current_units: {
      temperature_2m: '°C',
      relative_humidity_2m: '%',
      wind_speed_10m: 'km/h',
    }
  };

  const normalized = normalizePulseData(mockAq, mockWeather, PUNE_NEIGHBOURHOODS[0]);

  assert.equal(normalized.location.name, 'Pimpri-Chinchwad (PCMC Central)');
  assert.equal(normalized.measurements.aqi, 116);
  assert.equal(normalized.measurements.aqiCategory.label, 'Sensitive Groups');
  assert.equal(normalized.measurements.pm25, 42.5);
  assert.equal(normalized.measurements.pm10, 45.6);
  assert.equal(normalized.weather.temperature, 26.2);
  assert.equal(normalized.weather.weatherCondition, 'Clear sky');
  assert.equal(normalized.hourlyTrends.length, 3);
  assert.equal(normalized.qualityMeta.dataCompletenessPercent, 100);
  assert.equal(normalized.qualityMeta.isSufficient, true);
});

test('normalizePulseData handles missing and malformed payloads without crashing', () => {
  const normalizedEmpty = normalizePulseData(null, null, {});
  assert.equal(normalizedEmpty.measurements.aqi, null);
  assert.equal(normalizedEmpty.measurements.aqiCategory.label, 'Unavailable');
  assert.equal(normalizedEmpty.measurements.pm25, null);
  assert.equal(normalizedEmpty.weather.temperature, null);
  assert.equal(normalizedEmpty.hourlyTrends.length, 0);
  assert.equal(normalizedEmpty.qualityMeta.isSufficient, false);
});

test('detectNearbyDuplicates flags similar reports in same neighborhood within 7 days', () => {
  const existingReports = [
    {
      id: 'rep_1',
      category: 'Plastic Waste',
      location: 'Chinchwad Spine Road',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'rep_2',
      category: 'Tree Cutting',
      location: 'Kothrud',
      createdAt: new Date().toISOString(),
    }
  ];

  const newReport = {
    id: 'rep_new',
    category: 'Plastic Waste',
    location: 'Chinchwad Spine Road near bus stop',
    createdAt: new Date().toISOString(),
  };

  const detection = detectNearbyDuplicates(existingReports, newReport);
  assert.equal(detection.isClustered, true);
  assert.equal(detection.similarCount, 1);
  assert.equal(detection.similarReports[0].id, 'rep_1');

  const unrelatedReport = {
    id: 'rep_diff',
    category: 'Noise Pollution',
    location: 'Hadapsar',
    createdAt: new Date().toISOString(),
  };
  const diffDetection = detectNearbyDuplicates(existingReports, unrelatedReport);
  assert.equal(diffDetection.isClustered, false);
});

test('generatePulseMissions creates contextual missions for elevated AQI and issue signals', () => {
  const highAqiData = {
    measurements: { aqi: 165, pm25: 85 },
    weather: { windSpeed: 4, humidity: 70 }
  };
  const activeTreeIssues = [
    { id: 't1', category: 'Tree Cutting', description: 'Illegal tree branch cutting' }
  ];

  const missions = generatePulseMissions(highAqiData, activeTreeIssues);
  assert.ok(missions.length >= 2);
  assert.ok(missions.some(m => m.id === 'm_clean_transit'));
  assert.ok(missions.some(m => m.id === 'm_tree_protection'));
});

test('explainTrendInsight provides factual non-causal explanation', () => {
  const pulseData = {
    measurements: {
      pm25: 75.4,
      pm10: 95.2,
      aqiCategory: { label: 'Unhealthy for Sensitive Groups' }
    },
    weather: {
      windSpeed: 4.2,
      humidity: 82
    }
  };

  const explanation = explainTrendInsight(pulseData);
  assert.match(explanation, /PM2\.5: 75\.4/);
  assert.match(explanation, /dispersion/i);
  assert.match(explanation, /does not demonstrate direct causation/i);
});

test('calculatePollutantAqi correctly interpolates across US EPA PM2.5 breakpoints', () => {
  // Good: 0 - 12.0 ug/m3 -> AQI 0 - 50
  assert.equal(calculatePollutantAqi(0, PM25_BREAKPOINTS), 0);
  assert.equal(calculatePollutantAqi(6.0, PM25_BREAKPOINTS), 25);
  assert.equal(calculatePollutantAqi(12.0, PM25_BREAKPOINTS), 50);

  // Moderate: 12.1 - 35.4 ug/m3 -> AQI 51 - 100
  assert.equal(calculatePollutantAqi(12.1, PM25_BREAKPOINTS), 51);
  assert.equal(calculatePollutantAqi(35.4, PM25_BREAKPOINTS), 100);

  // Unhealthy for Sensitive Groups: 35.5 - 55.4 ug/m3 -> AQI 101 - 150
  assert.equal(calculatePollutantAqi(35.5, PM25_BREAKPOINTS), 101);
  assert.equal(calculatePollutantAqi(55.4, PM25_BREAKPOINTS), 150);

  // Unhealthy: 55.5 - 150.4 ug/m3 -> AQI 151 - 200
  assert.equal(calculatePollutantAqi(55.5, PM25_BREAKPOINTS), 151);
  assert.equal(calculatePollutantAqi(150.4, PM25_BREAKPOINTS), 200);

  // Beyond maximum breakpoint caps cleanly at 500
  assert.equal(calculatePollutantAqi(600, PM25_BREAKPOINTS), 500);

  // Invalid or negative inputs return null
  assert.equal(calculatePollutantAqi(-5, PM25_BREAKPOINTS), null);
  assert.equal(calculatePollutantAqi(null, PM25_BREAKPOINTS), null);
  assert.equal(calculatePollutantAqi(undefined, PM25_BREAKPOINTS), null);
  assert.equal(calculatePollutantAqi(NaN, PM25_BREAKPOINTS), null);
});

test('calculatePollutantAqi correctly interpolates across US EPA PM10 breakpoints', () => {
  // Good: 0 - 54 ug/m3 -> AQI 0 - 50
  assert.equal(calculatePollutantAqi(0, PM10_BREAKPOINTS), 0);
  assert.equal(calculatePollutantAqi(54, PM10_BREAKPOINTS), 50);

  // Moderate: 55 - 154 ug/m3 -> AQI 51 - 100
  assert.equal(calculatePollutantAqi(55, PM10_BREAKPOINTS), 51);
  assert.equal(calculatePollutantAqi(154, PM10_BREAKPOINTS), 100);

  // Unhealthy for Sensitive Groups: 155 - 254 ug/m3 -> AQI 101 - 150
  assert.equal(calculatePollutantAqi(155, PM10_BREAKPOINTS), 101);
  assert.equal(calculatePollutantAqi(254, PM10_BREAKPOINTS), 150);
});

test('calculateUsAqiFromPollutants selects the dominant pollutant and handles missing values', () => {
  // PM10 is dominant (AQI 100 vs PM2.5 AQI 50)
  assert.equal(calculateUsAqiFromPollutants(12.0, 154), 100);

  // PM2.5 is dominant (AQI 100 vs PM10 AQI 50)
  assert.equal(calculateUsAqiFromPollutants(35.4, 54), 100);

  // Only PM2.5 available
  assert.equal(calculateUsAqiFromPollutants(35.4, null), 100);

  // Only PM10 available
  assert.equal(calculateUsAqiFromPollutants(null, 54), 50);

  // Neither available
  assert.equal(calculateUsAqiFromPollutants(null, null), null);
});

test('normalizePulseData correctly assigns aqiProvenance based on payload data', () => {
  // Case A: Provider-supplied US AQI is present
  const payloadWithAqi = {
    current: {
      time: '2026-10-18T22:00',
      us_aqi: 92,
      pm2_5: 32.0,
      pm10: 55.0,
    }
  };
  const normalizedWithAqi = normalizePulseData(payloadWithAqi, null, {});
  assert.equal(normalizedWithAqi.measurements.aqi, 92);
  assert.equal(normalizedWithAqi.measurements.aqiProvenance, 'provider_supplied');
  assert.equal(normalizedWithAqi.airQuality.aqiProvenance, 'provider_supplied');

  // Case B: Provider US AQI is missing, but PM2.5/PM10 exist -> fallback to local EPA calculation
  const payloadWithoutAqi = {
    current: {
      time: '2026-10-18T22:00',
      pm2_5: 35.4, // EPA breakpoint gives AQI 100
      pm10: 54.0,  // EPA breakpoint gives AQI 50
    }
  };
  const normalizedFallback = normalizePulseData(payloadWithoutAqi, null, {});
  assert.equal(normalizedFallback.measurements.aqi, 100);
  assert.equal(normalizedFallback.measurements.aqiProvenance, 'locally_calculated_epa');
  assert.equal(normalizedFallback.airQuality.aqiProvenance, 'locally_calculated_epa');

  // Case C: Neither AQI nor PM pollutants exist
  const emptyPayload = { current: {} };
  const normalizedUnavailable = normalizePulseData(emptyPayload, null, {});
  assert.equal(normalizedUnavailable.measurements.aqi, null);
  assert.equal(normalizedUnavailable.measurements.aqiProvenance, 'unavailable');
  assert.equal(normalizedUnavailable.airQuality.aqiProvenance, 'unavailable');
});

test('all 8 PUNE_NEIGHBOURHOODS have distinct coordinates within Pune & PCMC bounding box', () => {
  assert.equal(PUNE_NEIGHBOURHOODS.length, 8);
  const coordSet = new Set();
  const idSet = new Set();

  for (const n of PUNE_NEIGHBOURHOODS) {
    assert.ok(n.id, 'Every neighborhood must have an ID');
    assert.ok(n.name, 'Every neighborhood must have a name');
    assert.ok(!idSet.has(n.id), `Duplicate neighborhood ID found: ${n.id}`);
    idSet.add(n.id);

    // Pune/PCMC bounding box check: Lat 18.4 to 18.7, Lng 73.6 to 74.05
    assert.ok(n.lat >= 18.4 && n.lat <= 18.7, `${n.name} latitude ${n.lat} out of expected range`);
    assert.ok(n.lng >= 73.6 && n.lng <= 74.05, `${n.name} longitude ${n.lng} out of expected range`);

    const coordKey = `${n.lat},${n.lng}`;
    assert.ok(!coordSet.has(coordKey), `Duplicate coordinate detected for ${n.name}: ${coordKey}`);
    coordSet.add(coordKey);
  }
});

test('calculateHaversineDistance and clearPulseCache function correctly', () => {
  // Identical coordinates yield 0 distance
  assert.equal(calculateHaversineDistance(18.6298, 73.7997, 18.6298, 73.7997), 0);

  // Distance between PCMC Central and Kothrud should be ~13 to 15 km
  const pcmc = PUNE_NEIGHBOURHOODS.find(n => n.id === 'pcmc-central');
  const kothrud = PUNE_NEIGHBOURHOODS.find(n => n.id === 'kothrud');
  const dist = calculateHaversineDistance(pcmc.lat, pcmc.lng, kothrud.lat, kothrud.lng);
  assert.ok(dist >= 13 && dist <= 15, `Expected ~14 km, got ${dist}`);

  // clearPulseCache should not throw
  assert.doesNotThrow(() => {
    clearPulseCache();
  });
});

test('searchGlobalLocations matches regional presets and formats global results', async () => {
  // Empty query returns empty array
  const empty = await searchGlobalLocations('');
  assert.deepEqual(empty, []);

  // Preset match for Kothrud
  const presetResults = await searchGlobalLocations('Kothrud', {
    fetchFn: async () => ({ ok: true, json: async () => ({ results: [] }) }),
  });
  assert.ok(presetResults.length >= 1);
  assert.ok(presetResults.some(r => r.name.includes('Kothrud')));
  assert.equal(presetResults[0].isPreset, true);

  // Global geocoding result normalization
  const mockFetch = async () => ({
    ok: true,
    json: async () => ({
      results: [
        {
          id: 12345,
          name: 'Bengaluru',
          latitude: 12.9716,
          longitude: 77.5946,
          elevation: 920,
          country: 'India',
          country_code: 'IN',
          admin1: 'Karnataka',
          admin2: 'Bangalore Urban',
        },
      ],
    }),
  });

  const globalResults = await searchGlobalLocations('Bengaluru', { fetchFn: mockFetch });
  assert.ok(globalResults.length >= 1);
  const blr = globalResults.find(r => r.name === 'Bengaluru');
  assert.ok(blr);
  assert.equal(blr.lat, 12.9716);
  assert.equal(blr.lng, 77.5946);
  assert.equal(blr.country, 'India');
  assert.ok(blr.sector.includes('Karnataka'));
  assert.equal(blr.isCustom, true);
});

test('reverseGeocodeCoordinates identifies nearby presets or resolves location metadata', async () => {
  // Close to PCMC Central (18.6298, 73.7997)
  const nearbyPcmc = await reverseGeocodeCoordinates(18.6300, 73.8000);
  assert.ok(nearbyPcmc.name.includes('Pimpri-Chinchwad'));
  assert.equal(nearbyPcmc.id, 'pcmc-central');

  // Arbitrary location outside Pune
  const mockReverseFetch = async () => ({
    ok: true,
    json: async () => ({
      locality: 'Bandra',
      city: 'Mumbai',
      principalSubdivision: 'Maharashtra',
      countryName: 'India',
    }),
  });

  const resolved = await reverseGeocodeCoordinates(19.0596, 72.8295, { fetchFn: mockReverseFetch });
  assert.ok(resolved.name.includes('Bandra'));
  assert.ok(resolved.sector.includes('Mumbai'));
  assert.equal(resolved.isCurrentLocation, true);

  // Fallback when reverse geocoding fails
  const failedFetch = async () => { throw new Error('Network error'); };
  const fallback = await reverseGeocodeCoordinates(19.0596, 72.8295, { fetchFn: failedFetch });
  assert.ok(fallback.name.includes('Current Location'));
  assert.ok(fallback.name.includes('19.06°N'));
});


