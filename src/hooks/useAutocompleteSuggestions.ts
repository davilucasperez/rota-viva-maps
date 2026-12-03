import {useCallback, useMemo} from 'react';
import {
  BuildingStyleType,
  Coordinates,
  CustomRoad,
  CustomRoadType,
  MapBuildingItem,
  MapRegionItem,
  MapRegionType,
  MapWaterwayItem,
  PublicPlaceCategory,
  PublicPlaceItem,
  SavedPlaceItem,
  WaterwayType,
} from '../types/gps';
import {CUSTOM_ROAD_META} from '../utils/customRoads';
import {formatCoordinates, formatDistance} from '../utils/formatters';
import {BUILDING_STYLE_META} from '../utils/mapBuildings';
import {MAP_REGION_META} from '../utils/mapRegions';
import {WATERWAY_META} from '../utils/mapWaterways';
import {PLACE_CATEGORY_META} from '../utils/placeCategories';

export interface OpenAutocompleteSuggestion {
  id: string;
  label: string;
  subtitle: string;
  address: string;
  coordinates: Coordinates;
  source:
    | 'custom-road'
    | 'public-place'
    | 'map-region'
    | 'map-building'
    | 'map-waterway'
    | 'saved-place'
    | 'coordinates';
  roadType?: CustomRoadType;
  speedLimitKmh?: number;
  placeCategory?: PublicPlaceCategory;
  regionType?: MapRegionType;
  buildingType?: BuildingStyleType;
  waterType?: WaterwayType;
}

export interface UseAutocompleteSuggestionsReturn {
  suggestions: OpenAutocompleteSuggestion[];
  isLoading: boolean;
  resetSession: () => void;
}

function parseCoordinateQuery(raw: string): Coordinates | null {
  const match = raw.match(
    /^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/
  );
  if (!match) return null;
  const lat = Number(match[1]);
  const lng = Number(match[2]);
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return null;
  }
  return {lat, lng};
}

export function useAutocompleteSuggestions(
  inputString: string,
  _biasCenter?: Coordinates | null,
  customRoads: CustomRoad[] = [],
  savedPlaces: SavedPlaceItem[] = [],
  publicPlaces: PublicPlaceItem[] = [],
  mapRegions: MapRegionItem[] = [],
  mapBuildings: MapBuildingItem[] = [],
  mapWaterways: MapWaterwayItem[] = []
): UseAutocompleteSuggestionsReturn {
  const suggestions = useMemo(() => {
    const trimmed = inputString.trim();
    if (!trimmed) {
      const quickPublic: OpenAutocompleteSuggestion[] = publicPlaces
        .slice(0, 3)
        .map((place) => {
          const meta =
            PLACE_CATEGORY_META[place.category] ?? PLACE_CATEGORY_META.other;
          return {
            id: `public-${place.id}`,
            label: place.label,
            subtitle: `${meta.label} · Visível para todos`,
            address: place.address || `${meta.label} · ${place.label}`,
            coordinates: place.coordinates,
            source: 'public-place',
            placeCategory: place.category,
          };
        });

      const quickRegions: OpenAutocompleteSuggestion[] = mapRegions
        .slice(0, 3)
        .map((region) => {
          const meta =
            MAP_REGION_META[region.regionType] ?? MAP_REGION_META.neighborhood;
          return {
            id: `region-${region.id}`,
            label: region.name,
            subtitle: `${meta.label} · Região no mapa`,
            address: `${meta.label}: ${region.name}`,
            coordinates: region.coordinates,
            source: 'map-region',
            regionType: region.regionType,
          };
        });

      const quickRoads: OpenAutocompleteSuggestion[] = customRoads
        .slice(0, 3)
        .map((road) => {
          const meta = CUSTOM_ROAD_META[road.roadType] ?? CUSTOM_ROAD_META.rua;
          return {
            id: `custom-${road.id}`,
            label: road.name,
            subtitle: `${meta.label} · Limite ${road.speedLimitKmh} km/h · ${formatDistance(road.lengthMeters)}`,
            address: `${road.name} (${meta.label})`,
            coordinates: road.center,
            source: 'custom-road',
            roadType: road.roadType,
            speedLimitKmh: road.speedLimitKmh,
          };
        });

      const quickBuildings: OpenAutocompleteSuggestion[] = mapBuildings
        .slice(0, 2)
        .map((b) => {
          const meta =
            BUILDING_STYLE_META[b.buildingType] ??
            BUILDING_STYLE_META.commercial;
          return {
            id: `building-${b.id}`,
            label: b.name,
            subtitle: `Edifício 3D · ${meta.label} (${Math.round(b.heightMeters)}m)`,
            address: `${meta.label} 3D · ${b.name}`,
            coordinates: b.coordinates,
            source: 'map-building',
            buildingType: b.buildingType,
          };
        });

      const quickWaterways: OpenAutocompleteSuggestion[] = mapWaterways
        .slice(0, 2)
        .map((w) => {
          const meta = WATERWAY_META[w.waterType] ?? WATERWAY_META.river;
          return {
            id: `waterway-${w.id}`,
            label: w.name,
            subtitle: `${meta.label} · ${formatDistance(w.widthMeters)} ${w.waterType === 'lake' ? 'de diâm.' : 'larg.'}`,
            address: `${meta.label}: ${w.name}`,
            coordinates: w.center,
            source: 'map-waterway',
            waterType: w.waterType,
          };
        });

      return [
        ...quickPublic,
        ...quickBuildings,
        ...quickWaterways,
        ...quickRegions,
        ...quickRoads,
      ].slice(0, 8);
    }

    const results: OpenAutocompleteSuggestion[] = [];
    const qLower = trimmed.toLowerCase();

    const parsedCoords = parseCoordinateQuery(trimmed);
    if (parsedCoords) {
      const label = formatCoordinates(parsedCoords.lat, parsedCoords.lng);
      results.push({
        id: `coord-${label}`,
        label: `Coordenadas (${label})`,
        subtitle: 'Ir para coordenada digitada no mapa',
        address: label,
        coordinates: parsedCoords,
        source: 'coordinates',
      });
    }

    for (const region of mapRegions) {
      const meta =
        MAP_REGION_META[region.regionType] ?? MAP_REGION_META.neighborhood;
      if (
        region.name.toLowerCase().includes(qLower) ||
        meta.label.toLowerCase().includes(qLower)
      ) {
        results.push({
          id: `region-${region.id}`,
          label: region.name,
          subtitle: `${meta.label} · ${region.creatorName ? `Por ${region.creatorName}` : 'Região no mapa'}`,
          address: `${meta.label}: ${region.name}`,
          coordinates: region.coordinates,
          source: 'map-region',
          regionType: region.regionType,
        });
      }
    }

    for (const place of publicPlaces) {
      const meta =
        PLACE_CATEGORY_META[place.category] ?? PLACE_CATEGORY_META.other;
      if (
        place.label.toLowerCase().includes(qLower) ||
        meta.label.toLowerCase().includes(qLower) ||
        place.address.toLowerCase().includes(qLower)
      ) {
        results.push({
          id: `public-${place.id}`,
          label: place.label,
          subtitle: `${meta.label} · ${place.creatorName ? `Por ${place.creatorName}` : 'Lugar no mapa'}`,
          address: place.address || place.label,
          coordinates: place.coordinates,
          source: 'public-place',
          placeCategory: place.category,
        });
      }
    }

    for (const road of customRoads) {
      const meta = CUSTOM_ROAD_META[road.roadType] ?? CUSTOM_ROAD_META.rua;
      if (
        road.name.toLowerCase().includes(qLower) ||
        meta.label.toLowerCase().includes(qLower)
      ) {
        results.push({
          id: `custom-${road.id}`,
          label: road.name,
          subtitle: `${meta.label} · Limite ${road.speedLimitKmh} km/h · ${formatDistance(road.lengthMeters)}`,
          address: `${road.name} (${meta.label})`,
          coordinates: road.center,
          source: 'custom-road',
          roadType: road.roadType,
          speedLimitKmh: road.speedLimitKmh,
        });
      }
    }

    for (const b of mapBuildings) {
      const meta =
        BUILDING_STYLE_META[b.buildingType] ?? BUILDING_STYLE_META.commercial;
      if (
        b.name.toLowerCase().includes(qLower) ||
        meta.label.toLowerCase().includes(qLower) ||
        'edificio 3d'.includes(qLower) ||
        'edifício 3d'.includes(qLower)
      ) {
        results.push({
          id: `building-${b.id}`,
          label: b.name,
          subtitle: `Edifício 3D · ${meta.label} (${Math.round(b.heightMeters)}m)`,
          address: `${meta.label} 3D · ${b.name}`,
          coordinates: b.coordinates,
          source: 'map-building',
          buildingType: b.buildingType,
        });
      }
    }

    for (const w of mapWaterways) {
      const meta = WATERWAY_META[w.waterType] ?? WATERWAY_META.river;
      if (
        w.name.toLowerCase().includes(qLower) ||
        meta.label.toLowerCase().includes(qLower) ||
        'rio lago corrego córrego agua água'.includes(qLower)
      ) {
        results.push({
          id: `waterway-${w.id}`,
          label: w.name,
          subtitle: `${meta.label} · ${w.creatorName ? `Por ${w.creatorName}` : 'Água no mapa'}`,
          address: `${meta.label}: ${w.name}`,
          coordinates: w.center,
          source: 'map-waterway',
          waterType: w.waterType,
        });
      }
    }

    for (const place of savedPlaces) {
      if (
        place.label.toLowerCase().includes(qLower) ||
        place.address.toLowerCase().includes(qLower)
      ) {
        results.push({
          id: `saved-${place.id}`,
          label: place.label,
          subtitle: place.address || 'Local salvo',
          address: place.address || place.label,
          coordinates: place.coordinates,
          source: 'saved-place',
        });
      }
    }

    return results.slice(0, 12);
  }, [
    inputString,
    customRoads,
    savedPlaces,
    publicPlaces,
    mapRegions,
    mapBuildings,
    mapWaterways,
  ]);

  const resetSession = useCallback(() => {}, []);

  return {suggestions, isLoading: false, resetSession};
}
