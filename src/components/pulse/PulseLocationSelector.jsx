import { useState, useEffect, useRef, useMemo } from 'react';
import { MapPin, Search, Navigation, Compass, Check, X, Loader2, AlertCircle } from 'lucide-react';
import { PUNE_NEIGHBOURHOODS, searchGlobalLocations, reverseGeocodeCoordinates } from '../../services/pulseService';

export const PulseLocationSelector = ({
  selectedLocation: propSelectedLocation,
  selectedNeighborhoodId,
  onSelectLocation,
  onSelectNeighborhood,
  pulseData
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState(null);
  const [searchError, setSearchError] = useState(null);

  const containerRef = useRef(null);
  const searchTimeoutRef = useRef(null);
  const abortControllerRef = useRef(null);

  // Active location resolution: prefers propSelectedLocation, falls back to ID lookup or default
  const activeLocation = useMemo(() => {
    if (propSelectedLocation && typeof propSelectedLocation.lat === 'number') {
      return propSelectedLocation;
    }
    return PUNE_NEIGHBOURHOODS.find(n => n.id === selectedNeighborhoodId) || PUNE_NEIGHBOURHOODS[0];
  }, [propSelectedLocation, selectedNeighborhoodId]);

  // Handle location selection
  const handleChooseLocation = (loc) => {
    setLocationError(null);
    setSearchError(null);
    setIsDropdownOpen(false);
    setSearchTerm('');
    setSuggestions([]);

    if (onSelectLocation) {
      onSelectLocation(loc);
    }
    if (onSelectNeighborhood) {
      onSelectNeighborhood(loc.id || 'custom');
    }
  };

  // Debounced search query
  useEffect(() => {
    const trimmed = searchTerm.trim();

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    if (!trimmed || trimmed.length < 2) {
      setSuggestions([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    setSearchError(null);

    searchTimeoutRef.current = setTimeout(async () => {
      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const results = await searchGlobalLocations(trimmed, { signal: controller.signal });
        if (!controller.signal.aborted) {
          setSuggestions(results);
          setIsDropdownOpen(true);
          setIsSearching(false);
        }
      } catch (err) {
        if (err.name === 'AbortError') return;
        console.warn('Geocoding search failed:', err);
        setSearchError('Could not fetch suggestions. Please check connection.');
        setIsSearching(false);
      }
    }, 280);

    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
      if (abortControllerRef.current) abortControllerRef.current.abort();
    };
  }, [searchTerm]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Request browser geolocation on user click
  const handleUseCurrentLocation = () => {
    setLocationError(null);

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser. Please search manually above.');
      return;
    }

    setIsLocating(true);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude: lat, longitude: lng } = pos.coords;
          const resolved = await reverseGeocodeCoordinates(lat, lng);
          handleChooseLocation(resolved);
        } catch (err) {
          console.warn('Reverse geocoding error:', err);
          handleChooseLocation({
            id: `geo-${Date.now()}`,
            name: 'Current Location',
            area: 'Device Geolocation',
            sector: 'Detected via GPS coordinates',
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            isCurrentLocation: true,
          });
        } finally {
          setIsLocating(false);
        }
      },
      (err) => {
        setIsLocating(false);
        switch (err.code) {
          case err.PERMISSION_DENIED:
            setLocationError('Location permission was denied. You can search for your city or area manually in the box above.');
            break;
          case err.POSITION_UNAVAILABLE:
            setLocationError('Current location information is unavailable. Please search manually.');
            break;
          case err.TIMEOUT:
            setLocationError('Location request timed out. Please try again or search manually.');
            break;
          default:
            setLocationError('Unable to retrieve your current location. Please search manually.');
            break;
        }
      },
      {
        enableHighAccuracy: false,
        timeout: 9000,
        maximumAge: 60000,
      }
    );
  };

  return (
    <div ref={containerRef} className="bg-white dark:bg-[#121c16] rounded-3xl p-5 sm:p-6 border border-[#e6e9e1] dark:border-[#223328] shadow-sm space-y-4">
      {/* Header & Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-eco-100 dark:bg-eco-950/80 text-eco-700 dark:text-eco-400 flex items-center justify-center shrink-0">
            <Compass className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Location Selector &amp; Target Zone
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Search any city worldwide, use your device location, or choose a regional monitored ward.
            </p>
          </div>
        </div>

        {/* Search Input & Current Location Button */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 relative">
          {/* Global Search Input */}
          <div className="relative flex-1 sm:w-72">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              {isSearching ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-eco-600" />
              ) : (
                <Search className="w-3.5 h-3.5" />
              )}
            </div>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                if (!isDropdownOpen && e.target.value.trim().length >= 2) {
                  setIsDropdownOpen(true);
                }
              }}
              onFocus={() => {
                if (suggestions.length > 0) setIsDropdownOpen(true);
              }}
              placeholder="Search cities worldwide (e.g., Mumbai, Tokyo, Hinjewadi)..."
              className="w-full pl-8 pr-8 py-2 bg-slate-50 dark:bg-[#18271e] text-xs text-slate-900 dark:text-white placeholder-slate-400 rounded-xl border border-slate-200 dark:border-[#263c2e] focus:outline-none focus:ring-2 focus:ring-eco-500"
              aria-label="Search locations worldwide"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setSuggestions([]);
                  setIsDropdownOpen(false);
                }}
                className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                title="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {/* Suggestions Dropdown Popover */}
            {isDropdownOpen && (searchTerm.trim().length >= 2) && (
              <div className="absolute top-full left-0 right-0 mt-1.5 z-50 bg-white dark:bg-[#15231a] rounded-2xl border border-slate-200 dark:border-[#253b2d] shadow-xl overflow-hidden max-h-72 overflow-y-auto">
                {isSearching && suggestions.length === 0 && (
                  <div className="p-4 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-eco-600" />
                    <span>Searching locations worldwide...</span>
                  </div>
                )}

                {searchError && (
                  <div className="p-3 text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border-b border-rose-100 dark:border-rose-900/40">
                    {searchError}
                  </div>
                )}

                {!isSearching && suggestions.length === 0 && !searchError && (
                  <div className="p-4 text-center text-xs text-slate-400">
                    No locations found for &ldquo;{searchTerm}&rdquo;. Try another city or spelling.
                  </div>
                )}

                {suggestions.map((loc) => {
                  const isCurrent = loc.id === activeLocation.id;
                  return (
                    <button
                      key={loc.id || `${loc.lat}_${loc.lng}`}
                      type="button"
                      onClick={() => handleChooseLocation(loc)}
                      className={`w-full text-left px-3.5 py-2.5 hover:bg-eco-50/70 dark:hover:bg-[#1e3425] flex items-start gap-2.5 transition-colors border-b last:border-b-0 border-slate-100 dark:border-slate-800 cursor-pointer ${
                        isCurrent ? 'bg-eco-50/40 dark:bg-eco-950/40' : ''
                      }`}
                    >
                      <MapPin className="w-3.5 h-3.5 text-eco-600 dark:text-eco-400 shrink-0 mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-xs text-slate-900 dark:text-white truncate">
                            {loc.name}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded-md font-mono bg-slate-100 dark:bg-slate-800 text-slate-500 shrink-0">
                            {loc.isPreset ? 'Regional' : (loc.country || 'Global')}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {loc.sector || loc.area || [loc.admin1, loc.country].filter(Boolean).join(', ')}
                        </p>
                      </div>
                      {isCurrent && <Check className="w-3.5 h-3.5 text-eco-600 shrink-0 mt-0.5" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Optional: Use My Current Location Button */}
          <button
            type="button"
            onClick={handleUseCurrentLocation}
            disabled={isLocating}
            className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-eco-50 dark:bg-[#18271e] text-eco-700 dark:text-eco-300 hover:bg-eco-100 dark:hover:bg-eco-950/70 border border-eco-200/80 dark:border-[#263c2e] transition-all cursor-pointer shrink-0 disabled:opacity-60"
            title="Locate nearest atmospheric readings via your browser's GPS (permission requested only on click)"
          >
            {isLocating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-eco-600" />
            ) : (
              <Navigation className="w-3.5 h-3.5 text-eco-600 dark:text-eco-400" />
            )}
            <span>{isLocating ? 'Detecting...' : 'Use Current Location'}</span>
          </button>
        </div>
      </div>

      {/* Geolocation Notice / Error Banner */}
      {locationError && (
        <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 flex items-start justify-between gap-2 text-xs text-amber-900 dark:text-amber-200">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{locationError}</span>
          </div>
          <button
            type="button"
            onClick={() => setLocationError(null)}
            className="text-amber-700 dark:text-amber-400 hover:text-amber-900 p-0.5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Preset Regional Zone Quick Chips */}
      <div className="space-y-2 pt-1">
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            Suggested Regional Zones:
          </span>
          {activeLocation.isCustom && (
            <span className="text-[11px] text-eco-600 dark:text-eco-400 font-medium">
              Custom Location Active
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {PUNE_NEIGHBOURHOODS.map((n) => {
            const isSelected = activeLocation.id === n.id;
            return (
              <button
                key={n.id}
                type="button"
                onClick={() => handleChooseLocation(n)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-eco-600 text-white shadow-xs'
                    : 'bg-slate-50 dark:bg-[#18271e] text-slate-700 dark:text-slate-300 hover:bg-eco-50 dark:hover:bg-eco-950/50 hover:text-eco-700 dark:hover:text-eco-400 border border-slate-200/80 dark:border-[#263c2e]'
                }`}
                aria-pressed={isSelected}
              >
                <MapPin className={`w-3 h-3 ${isSelected ? 'text-white' : 'text-eco-600 dark:text-eco-400'}`} />
                <span>{n.name.split(' (')[0]}</span>
                {isSelected && <Check className="w-3 h-3 ml-0.5" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Monitored Zone Card */}
      <div className="p-4 rounded-2xl bg-slate-50/80 dark:bg-[#16241c] border border-slate-200/80 dark:border-[#223528] flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-slate-900 dark:text-white text-sm">
              {activeLocation.name}
            </span>
            <span className="px-2 py-0.5 rounded-md font-semibold text-[10px] bg-white dark:bg-[#1f3126] text-eco-700 dark:text-eco-300 border border-slate-200 dark:border-slate-700">
              {activeLocation.sector || activeLocation.area || 'Active Zone'}
            </span>
            {activeLocation.country && (
              <span className="px-2 py-0.5 rounded-md font-semibold text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                {activeLocation.country}
              </span>
            )}
          </div>
          <p className="text-slate-500 dark:text-slate-400">
            {activeLocation.description || `Target coordinates resolved for live atmospheric telemetry.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0 text-slate-500 dark:text-slate-400 pt-2 md:pt-0 border-t md:border-t-0 border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-1 font-mono">
            <Navigation className="w-3.5 h-3.5 text-eco-600" />
            <span>
              {activeLocation.lat.toFixed(4)}°{activeLocation.lat >= 0 ? 'N' : 'S'},{' '}
              {activeLocation.lng.toFixed(4)}°{activeLocation.lng >= 0 ? 'E' : 'W'}
            </span>
          </div>
          <span className="hidden sm:inline">•</span>
          <span>Elevation: {pulseData?.location?.elevation ?? activeLocation.elevation ?? 560}m ASL</span>
        </div>
      </div>
    </div>
  );
};