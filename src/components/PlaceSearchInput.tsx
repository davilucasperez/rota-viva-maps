import {useEffect, useRef, useState} from 'react';
import {Crosshair, MapPin, Route, Search, Star, X} from 'lucide-react';
import {
  OpenAutocompleteSuggestion,
  useAutocompleteSuggestions,
} from '../hooks/useAutocompleteSuggestions';
import {
  Coordinates,
  CustomRoad,
  LocationEndpoint,
  MapBuildingItem,
  MapRegionItem,
  MapWaterwayItem,
  PublicPlaceItem,
  SavedPlaceItem,
} from '../types/gps';
import {CUSTOM_ROAD_META} from '../utils/customRoads';
import {BUILDING_STYLE_META} from '../utils/mapBuildings';
import {MAP_REGION_META} from '../utils/mapRegions';
import {WATERWAY_META} from '../utils/mapWaterways';
import {PLACE_CATEGORY_META} from '../utils/placeCategories';

interface PlaceSearchInputProps {
  label: string;
  placeholder: string;
  value: LocationEndpoint | null;
  onSelect: (endpoint: LocationEndpoint | null) => void;
  biasCenter?: Coordinates | null;
  customRoads?: CustomRoad[];
  savedPlaces?: SavedPlaceItem[];
  publicPlaces?: PublicPlaceItem[];
  mapRegions?: MapRegionItem[];
  mapBuildings?: MapBuildingItem[];
  mapWaterways?: MapWaterwayItem[];
  allowUseGps?: boolean;
  gpsAvailable?: boolean;
  onUseGps?: () => void;
  leadingDotColor?: 'sky' | 'rose';
}

export function PlaceSearchInput({
  label,
  placeholder,
  value,
  onSelect,
  biasCenter,
  customRoads = [],
  savedPlaces = [],
  publicPlaces = [],
  mapRegions = [],
  mapBuildings = [],
  mapWaterways = [],
  allowUseGps = false,
  gpsAvailable = false,
  onUseGps,
  leadingDotColor = 'rose',
}: PlaceSearchInputProps) {
  const [inputText, setInputText] = useState(value?.label ?? '');
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setInputText(value?.label ?? '');
  }, [value?.id, value?.label]);

  const shouldQuery = isOpen && inputText !== value?.label;
  const {suggestions, resetSession} = useAutocompleteSuggestions(
    shouldQuery ? inputText : '',
    biasCenter,
    customRoads,
    savedPlaces,
    publicPlaces,
    mapRegions,
    mapBuildings,
    mapWaterways
  );

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectSuggestion = (suggestion: OpenAutocompleteSuggestion) => {
    const endpoint: LocationEndpoint = {
      id: suggestion.id,
      placeId: suggestion.id,
      label: suggestion.label,
      address: suggestion.address,
      coordinates: suggestion.coordinates,
      isCurrentGps: false,
    };

    setInputText(endpoint.label);
    setIsOpen(false);
    resetSession();
    onSelect(endpoint);
  };

  const showDropdown =
    isOpen &&
    (suggestions.length > 0 ||
      (allowUseGps && gpsAvailable && !value?.isCurrentGps));

  return (
    <div ref={containerRef} className="relative">
      <div className="flex items-center gap-2.5 bg-slate-100/80 dark:bg-slate-800/75 border border-slate-200/85 dark:border-slate-700/75 rounded-xl px-3 min-h-[42px] focus-within:bg-white dark:focus-within:bg-slate-800 focus-within:ring-2 focus-within:ring-sky-500/30 focus-within:border-sky-500 transition-all">
        <span
          aria-hidden="true"
          className={`w-2.5 h-2.5 rounded-full shrink-0 ring-2 ${
            leadingDotColor === 'sky'
              ? 'bg-sky-500 ring-sky-500/20'
              : 'bg-rose-500 ring-rose-500/20'
          }`}
        />
        <input
          type="text"
          aria-label={label}
          value={inputText}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setInputText(e.target.value);
            setIsOpen(true);
          }}
          placeholder={placeholder}
          className="w-full bg-transparent text-sm font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none py-2"
        />
        {inputText && (
          <button
            type="button"
            aria-label={`Limpar ${label}`}
            onClick={() => {
              setInputText('');
              onSelect(null);
              resetSession();
              setIsOpen(true);
            }}
            className="min-w-[30px] min-h-[30px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700/70 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
        {!inputText && (
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
        )}
      </div>

      {showDropdown && (
        <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200/90 dark:border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden max-h-72 overflow-y-auto gps-scroll">
          {allowUseGps && gpsAvailable && onUseGps && (
            <button
              type="button"
              onClick={() => {
                onUseGps();
                setIsOpen(false);
                resetSession();
              }}
              className="w-full flex items-center gap-3 px-3.5 py-3 text-left text-sm text-sky-600 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/50 border-b border-slate-100 dark:border-slate-800 transition-colors min-h-[44px]"
            >
              <Crosshair className="w-4 h-4 shrink-0" />
              <span className="font-medium truncate">
                Usar minha localização atual (GPS)
              </span>
            </button>
          )}

          {suggestions.map((suggestion) => {
            const isCustom = suggestion.source === 'custom-road';
            const isPublicPlace = suggestion.source === 'public-place';
            const isMapRegion = suggestion.source === 'map-region';
            const isMapBuilding = suggestion.source === 'map-building';
            const isMapWaterway = suggestion.source === 'map-waterway';
            const isSaved = suggestion.source === 'saved-place';
            const meta =
              suggestion.roadType && CUSTOM_ROAD_META[suggestion.roadType];
            const placeMeta =
              suggestion.placeCategory &&
              PLACE_CATEGORY_META[suggestion.placeCategory];
            const regionMeta =
              suggestion.regionType &&
              MAP_REGION_META[suggestion.regionType];
            const buildingMeta =
              suggestion.buildingType &&
              BUILDING_STYLE_META[suggestion.buildingType];
            const waterwayMeta =
              suggestion.waterType && WATERWAY_META[suggestion.waterType];

            return (
              <button
                key={suggestion.id}
                type="button"
                onClick={() => handleSelectSuggestion(suggestion)}
                className="w-full flex items-start gap-3 px-3.5 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/80 border-b last:border-b-0 border-slate-100 dark:border-slate-800/70 transition-colors min-h-[48px]"
              >
                {isCustom ? (
                  <Route className="w-4 h-4 text-sky-500 mt-0.5 shrink-0" />
                ) : isPublicPlace && placeMeta ? (
                  <span
                    className="w-5 h-5 rounded-full flex items-center justify-center text-xs shrink-0 mt-0.5 text-white"
                    style={{backgroundColor: placeMeta.color}}
                  >
                    {placeMeta.emoji}
                  </span>
                ) : isMapRegion && regionMeta ? (
                  <span
                    className="w-5 h-5 rounded-full flex items-center justify-center text-xs shrink-0 mt-0.5 text-white"
                    style={{backgroundColor: regionMeta.color}}
                  >
                    {regionMeta.emoji}
                  </span>
                ) : isMapBuilding && buildingMeta ? (
                  <span
                    className="w-5 h-5 rounded-md flex items-center justify-center text-xs shrink-0 mt-0.5 text-white"
                    style={{backgroundColor: buildingMeta.defaultColor}}
                  >
                    {buildingMeta.emoji}
                  </span>
                ) : isMapWaterway && waterwayMeta ? (
                  <span
                    className="w-5 h-5 rounded-full flex items-center justify-center text-xs shrink-0 mt-0.5 text-white"
                    style={{backgroundColor: waterwayMeta.color}}
                  >
                    {waterwayMeta.emoji}
                  </span>
                ) : isSaved ? (
                  <Star className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                ) : (
                  <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {suggestion.label}
                    </span>
                    {meta && (
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border shrink-0 ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                    )}
                    {placeMeta && (
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border shrink-0 ${placeMeta.badgeClass}`}
                      >
                        {placeMeta.label}
                      </span>
                    )}
                    {regionMeta && (
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border shrink-0 ${regionMeta.badgeClass}`}
                      >
                        {regionMeta.label}
                      </span>
                    )}
                    {buildingMeta && (
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border shrink-0 ${buildingMeta.badgeClass}`}
                      >
                        3D
                      </span>
                    )}
                    {waterwayMeta && (
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border shrink-0 ${waterwayMeta.badgeClass}`}
                      >
                        {waterwayMeta.label}
                      </span>
                    )}
                  </div>
                  {suggestion.subtitle && (
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {suggestion.subtitle}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
