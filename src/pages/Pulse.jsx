import { useState, useEffect, useCallback, useRef } from 'react';
import { PulseHeader } from '../components/pulse/PulseHeader';
import { PulseLocationSelector } from '../components/pulse/PulseLocationSelector';
import { PrimaryReadingsSection } from '../components/pulse/PrimaryReadingsSection';
import { WeatherBar } from '../components/pulse/WeatherBar';
import { PulseTrendChart } from '../components/pulse/PulseTrendChart';
import { CommunitySignalFeed } from '../components/pulse/CommunitySignalFeed';
import { PulseMissionsCard } from '../components/pulse/PulseMissionsCard';
import { PulseAttribution } from '../components/pulse/PulseAttribution';
import { fetchPulseData, PUNE_NEIGHBOURHOODS } from '../services/pulseService';

export const Pulse = () => {
  const [selectedLocation, setSelectedLocation] = useState(() => {
    try {
      const saved = localStorage.getItem('eco_pulse_selected_location');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed.lat === 'number' && typeof parsed.lng === 'number' && parsed.name) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Could not restore saved pulse location:', e);
    }
    return PUNE_NEIGHBOURHOODS[0];
  });

  const [pulseData, setPulseData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshCooldown, setRefreshCooldown] = useState(0);

  const abortControllerRef = useRef(null);
  const cooldownTimerRef = useRef(null);

  const selectedNeighborhoodId = selectedLocation?.id || 'custom';

  // Persist selected location preference to localStorage
  useEffect(() => {
    if (selectedLocation) {
      try {
        localStorage.setItem('eco_pulse_selected_location', JSON.stringify(selectedLocation));
      } catch (e) {
        console.warn('Could not persist pulse location to localStorage:', e);
      }
    }
  }, [selectedLocation]);

  // Fetch telemetry for selected location
  const loadNeighborhoodData = useCallback(async (forceRefresh = false) => {
    // Abort pending request if any
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLoading(true);
    setError(null);

    try {
      const data = await fetchPulseData(
        selectedLocation.lat,
        selectedLocation.lng,
        {
          forceRefresh,
          signal: controller.signal,
          neighborhoodName: selectedLocation.name,
          locationMeta: selectedLocation,
        }
      );

      // Only update if not aborted
      if (!controller.signal.aborted) {
        setPulseData(data);
        setError(null);
      }
    } catch (err) {
      if (err.name === 'AbortError') return;
      console.warn('Could not load pulse data:', err);
      setError(err.message || 'Unable to fetch atmospheric telemetry. Please check connection and retry.');
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, [selectedLocation]);

  // Load on neighborhood switch
  useEffect(() => {
    let ignore = false;
    if (!ignore) {
      loadNeighborhoodData(false);
    }

    return () => {
      ignore = true;
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [loadNeighborhoodData]);

  // Safe periodic 10-minute automatic refresh
  useEffect(() => {
    const interval = setInterval(() => {
      loadNeighborhoodData(true);
    }, 10 * 60 * 1000); // 10 minutes

    return () => clearInterval(interval);
  }, [loadNeighborhoodData]);

  // Manual refresh with cooldown protection
  const handleManualRefresh = () => {
    if (refreshCooldown > 0 || loading) return;

    loadNeighborhoodData(true);

    // Set 5-second cooldown
    setRefreshCooldown(5);
    cooldownTimerRef.current = setInterval(() => {
      setRefreshCooldown((prev) => {
        if (prev <= 1) {
          clearInterval(cooldownTimerRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  useEffect(() => {
    return () => {
      if (cooldownTimerRef.current) {
        clearInterval(cooldownTimerRef.current);
      }
    };
  }, []);

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300 pb-16">
      {/* 1. Page Header: Nisarg Pulse, selected location, last successful data timestamp, provider, and refresh action */}
      <PulseHeader
        selectedLocation={selectedLocation}
        selectedNeighborhoodId={selectedNeighborhoodId}
        onRefresh={handleManualRefresh}
        loading={loading}
        refreshCooldown={refreshCooldown}
        pulseData={pulseData}
        error={error}
      />

      {/* 2. Location Selector: searchable/selectable Pune and PCMC neighbourhoods */}
      <PulseLocationSelector
        selectedLocation={selectedLocation}
        onSelectLocation={setSelectedLocation}
        selectedNeighborhoodId={selectedNeighborhoodId}
        onSelectNeighborhood={(id) => {
          const match = PUNE_NEIGHBOURHOODS.find(n => n.id === id);
          if (match) setSelectedLocation(match);
        }}
        pulseData={pulseData}
      />

      {/* 3. Primary Readings: AQI, PM2.5, PM10, trace gases, and educational explanation */}
      <PrimaryReadingsSection
        pulseData={pulseData}
        loading={loading}
      />

      {/* 4. Weather Context: temperature, humidity, wind, and precipitation in a separate section */}
      <WeatherBar
        pulseData={pulseData}
        loading={loading}
      />

      {/* 5. Historical Trends: readable 24-hour/48-hour/72-hour chart with metric selection & proper labels */}
      <PulseTrendChart
        pulseData={pulseData}
        loading={loading}
      />

      {/* 6. Community Signals: real database-backed reports, status, time, and evidence */}
      <CommunitySignalFeed
        currentLocation={selectedLocation}
        selectedNeighborhoodId={selectedNeighborhoodId}
      />

      {/* 7. Recommended Actions: missions tied to existing functionality without duplicate rewards */}
      <PulseMissionsCard
        pulseData={pulseData}
      />

      {/* 8. Sources and Methodology: model resolution, timestamps, units, attribution, and limitations */}
      <PulseAttribution />
    </div>
  );
};
