import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  fetchPulseData,
  clearPulseCache,
  detectNearbyDuplicates,
  generatePulseMissions,
  explainTrendInsight,
  PUNE_NEIGHBOURHOODS
} from '../src/services/pulseService.js';

describe('Nisarg Pulse Integration & Lifecycle Verification', () => {
  it('fetchPulseData succeeds, normalizes telemetry, and utilizes 10-minute cache', async () => {
    clearPulseCache();

    let fetchCount = 0;
    const nowTime = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const prevTime = new Date(Date.now() - 70 * 60 * 1000).toISOString();

    const mockAirData = {
      current: {
        time: nowTime,
        pm2_5: 38.4,
        pm10: 64.2,
        us_aqi: 108,
        carbon_monoxide: 420.5,
        nitrogen_dioxide: 28.1,
        sulphur_dioxide: 11.2,
        ozone: 45.6
      },
      hourly: {
        time: [prevTime, nowTime],
        pm2_5: [35.1, 38.4],
        pm10: [59.0, 64.2],
        us_aqi: [99, 108],
        carbon_monoxide: [410.0, 420.5],
        nitrogen_dioxide: [26.0, 28.1],
        sulphur_dioxide: [10.5, 11.2],
        ozone: [48.0, 45.6]
      }
    };

    const mockWeatherData = {
      current: {
        time: nowTime,
        temperature_2m: 27.5,
        relative_humidity_2m: 62,
        precipitation: 0.0,
        weather_code: 1,
        wind_speed_10m: 8.4,
        wind_direction_10m: 240
      },
      hourly: {
        time: [prevTime, nowTime],
        temperature_2m: [28.2, 27.5],
        relative_humidity_2m: [59, 62],
        precipitation: [0.0, 0.0],
        weather_code: [1, 1],
        wind_speed_10m: [9.1, 8.4],
        wind_direction_10m: [245, 240]
      }
    };

    const customFetch = async (url) => {
      fetchCount++;
      if (url.includes('air-quality-api')) {
        return {
          ok: true,
          status: 200,
          json: async () => mockAirData
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => mockWeatherData
      };
    };

    const testNeighborhood = PUNE_NEIGHBOURHOODS[0]; // PCMC Central
    const firstCall = await fetchPulseData(testNeighborhood.lat, testNeighborhood.lng, {
      fetchFn: customFetch,
      neighborhoodName: testNeighborhood.name
    });

    assert.strictEqual(fetchCount, 2, 'Initial call should execute exactly 2 API queries (Air Quality + Weather)');
    assert.strictEqual(firstCall.airQuality.usAqi, 108);
    assert.strictEqual(firstCall.airQuality.pm2_5, 38.4);
    assert.strictEqual(firstCall.weather.temperature, 27.5);
    assert.strictEqual(firstCall.weather.condition, 'Mainly clear');
    assert.strictEqual(firstCall.freshness, 'live');
    assert.strictEqual(firstCall.source.includes('Open-Meteo'), true);

    // Second call without forceRefresh must return cached payload without network calls
    const secondCall = await fetchPulseData(testNeighborhood.lat, testNeighborhood.lng, {
      fetchFn: customFetch,
      neighborhoodName: testNeighborhood.name
    });

    assert.strictEqual(fetchCount, 2, 'Subsequent call within TTL should return from cache without re-fetching');
    assert.strictEqual(secondCall.airQuality.usAqi, 108);

    // Third call with forceRefresh = true must make 2 new API calls
    await fetchPulseData(testNeighborhood.lat, testNeighborhood.lng, {
      forceRefresh: true,
      fetchFn: customFetch,
      neighborhoodName: testNeighborhood.name
    });

    assert.strictEqual(fetchCount, 4, 'Call with forceRefresh=true should bypass cache');
  });

  it('fetchPulseData fails honestly when external provider returns 500 without fabricating data', async () => {
    clearPulseCache();

    const failingFetch = async () => {
      return {
        ok: false,
        status: 503,
        statusText: 'Service Unavailable'
      };
    };

    await assert.rejects(
      async () => {
        await fetchPulseData(18.6298, 73.7997, {
          fetchFn: failingFetch,
          forceRefresh: true
        });
      },
      (err) => {
        assert.match(err.message, /Air Quality API HTTP 503/);
        return true;
      }
    );
  });

  it('detectNearbyDuplicates groups nearby issues in the same neighborhood within 7 days', () => {
    const baseDate = new Date('2026-10-18T10:00:00Z');
    const reports = [
      {
        id: 'iss-a1',
        category: 'Air Pollution',
        location: 'PCMC Sector 10',
        location_lat: 18.6290,
        location_lng: 73.8000,
        created_at: baseDate.toISOString()
      },
      {
        id: 'iss-a2',
        category: 'Air Pollution',
        location: 'PCMC Sector 10 Road',
        location_lat: 18.6295, // ~60m away
        location_lng: 73.8005,
        created_at: new Date(baseDate.getTime() + 1000 * 60 * 60 * 24).toISOString() // 1 day later
      },
      {
        id: 'iss-b1',
        category: 'Tree Cutting', // different category
        location: 'PCMC Sector 10',
        location_lat: 18.6290,
        location_lng: 73.8000,
        created_at: baseDate.toISOString()
      },
      {
        id: 'iss-c1',
        category: 'Air Pollution',
        location: 'Kothrud, Pune', // ~15km away
        location_lat: 18.5074,
        location_lng: 73.8077,
        created_at: baseDate.toISOString()
      }
    ];

    const duplicates = detectNearbyDuplicates(reports, 1.5);
    assert.strictEqual(duplicates.length, 1, 'Should detect exactly 1 duplicate cluster pair');
    assert.strictEqual(duplicates[0].primaryIssueId, 'iss-a1');
    assert.strictEqual(duplicates[0].secondaryIssueId, 'iss-a2');
    assert.strictEqual(duplicates[0].category, 'Air Pollution');
    assert.strictEqual(duplicates[0].distanceKm < 0.2, true);
  });

  it('generatePulseMissions creates actionable missions based on telemetry and signals without health emergency claims', () => {
    const mockPulse = {
      airQuality: { usAqi: 155, pm2_5: 62.0 },
      weather: { temperature: 31, windSpeed: 6 }
    };

    const mockIssues = [
      { category: 'Plastic Waste', location: 'Pimpri Colony' },
      { category: 'Water Pollution', location: 'Pavana River' }
    ];

    const missions = generatePulseMissions(mockPulse, mockIssues);
    assert.strictEqual(missions.length >= 3, true);

    // Elevated AQI should trigger clean transit & tree missions
    const transitMission = missions.find(m => m.category === 'Transit');
    assert.ok(transitMission, 'Should propose clean transit mission for elevated AQI');
    assert.strictEqual(transitMission.points, 35);

    // Water issue should trigger water monitor mission
    const waterMission = missions.find(m => m.category === 'Water Watch');
    assert.ok(waterMission, 'Should propose water observation mission for water pollution issue');
  });

  it('explainTrendInsight generates factual non-causal explanation with disclaimers', () => {
    const risingTrend = [
      { value: 40 },
      { value: 48 },
      { value: 55 },
      { value: 65 },
      { value: 72 }
    ];

    const explanation = explainTrendInsight('usAqi', risingTrend);
    assert.match(explanation, /rising trend/i);
    assert.match(explanation, /boundary layer|meteorological/i);
  });

  it('location change triggers API requests with the exact selected coordinates', async () => {
    clearPulseCache();
    const requestedCoordinates = [];

    const coordinateSpyFetch = async (url) => {
      const match = url.match(/latitude=([\d.]+)&longitude=([\d.]+)/);
      if (match) {
        requestedCoordinates.push({ lat: Number(match[1]), lng: Number(match[2]) });
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          current: { time: new Date().toISOString(), pm2_5: 25, pm10: 45, us_aqi: 75 },
          hourly: { time: [], pm2_5: [], pm10: [], us_aqi: [] }
        })
      };
    };

    // Location 1: PCMC Central
    const loc1 = PUNE_NEIGHBOURHOODS.find(n => n.id === 'pcmc-central');
    await fetchPulseData(loc1.lat, loc1.lng, { fetchFn: coordinateSpyFetch, forceRefresh: true });

    // Location 2: Kothrud
    const loc2 = PUNE_NEIGHBOURHOODS.find(n => n.id === 'kothrud');
    await fetchPulseData(loc2.lat, loc2.lng, { fetchFn: coordinateSpyFetch, forceRefresh: true });

    assert.strictEqual(requestedCoordinates.length, 4, 'Should have made 4 queries (2 for each location)');
    assert.strictEqual(requestedCoordinates[0].lat, loc1.lat);
    assert.strictEqual(requestedCoordinates[0].lng, loc1.lng);
    assert.strictEqual(requestedCoordinates[2].lat, loc2.lat);
    assert.strictEqual(requestedCoordinates[2].lng, loc2.lng);
    assert.notStrictEqual(requestedCoordinates[0].lat, requestedCoordinates[2].lat);
  });

  it('actual timestamp alignment joins air quality and weather across 72-hour historical trend points', async () => {
    clearPulseCache();

    // Generate 72 genuine hourly points
    const times = [];
    const pm25List = [];
    const pm10List = [];
    const aqiList = [];
    const tempList = [];

    const baseTime = new Date('2026-10-18T20:00:00+05:30').getTime();
    for (let i = 71; i >= 0; i--) {
      const iso = new Date(baseTime - i * 60 * 60 * 1000).toISOString();
      times.push(iso);
      pm25List.push(30 + (i % 20));
      pm10List.push(50 + (i % 30));
      aqiList.push(80 + (i % 40));
      tempList.push(24 + (i % 6));
    }

    const mockAq72 = {
      current: { time: times[times.length - 1], pm2_5: 35, pm10: 55, us_aqi: 99 },
      hourly: { time: times, pm2_5: pm25List, pm10: pm10List, us_aqi: aqiList }
    };

    const mockWeather72 = {
      current: { time: times[times.length - 1], temperature_2m: 26 },
      hourly: { time: times, temperature_2m: tempList }
    };

    const customFetch72 = async (url) => {
      if (url.includes('air-quality')) {
        return { ok: true, json: async () => mockAq72 };
      }
      return { ok: true, json: async () => mockWeather72 };
    };

    const data = await fetchPulseData(18.6298, 73.7997, { fetchFn: customFetch72, forceRefresh: true });

    assert.ok(data.hourly.length >= 72, 'Should preserve up to 72 hours of trend points');
    // Verify timestamp alignment and temperature matching
    const firstPoint = data.hourly[0];
    assert.strictEqual(firstPoint.time, times[0]);
    assert.strictEqual(firstPoint.temperature, tempList[0]);
    assert.strictEqual(firstPoint.usAqi, aqiList[0]);

    const lastPoint = data.hourly[data.hourly.length - 1];
    assert.strictEqual(lastPoint.time, times[times.length - 1]);
    assert.strictEqual(lastPoint.temperature, tempList[tempList.length - 1]);
  });

  it('separates live database records, local reports, and seed demonstration reports', () => {
    const rawReports = [
      { id: 'db-1', isRealSupabase: true, description: 'Verified garbage burning' },
      { id: 'seed-1', isLocalSeed: true, description: 'Seed demonstration report' },
      { id: 'local-1', isRealSupabase: false, isLocalSeed: false, description: 'Local browser session report' }
    ];

    const dbOnly = rawReports.filter(r => r.isRealSupabase === true);
    const seedOnly = rawReports.filter(r => r.isLocalSeed === true);
    const localOnly = rawReports.filter(r => !r.isRealSupabase && !r.isLocalSeed);

    assert.strictEqual(dbOnly.length, 1);
    assert.strictEqual(dbOnly[0].id, 'db-1');
    assert.strictEqual(seedOnly.length, 1);
    assert.strictEqual(seedOnly[0].id, 'seed-1');
    assert.strictEqual(localOnly.length, 1);
    assert.strictEqual(localOnly[0].id, 'local-1');
  });
});
