import {Coordinates, MapRegionItem, MapRegionType} from '../types/gps';
import {computeHaversineMeters} from './formatters';

export interface MapRegionMeta {
  label: string;
  pluralLabel: string;
  emoji: string;
  color: string;
  fillColor: string;
  badgeClass: string;
  defaultRadiusMeters: number;
  minRadiusMeters: number;
  maxRadiusMeters: number;
  focusZoom: number;
  labelOrder: number;
  placeholder: string;
}

export const MAP_REGION_TYPES: MapRegionType[] = [
  'neighborhood',
  'city',
  'state',
  'country',
];

export const MAP_REGION_META: Record<MapRegionType, MapRegionMeta> = {
  neighborhood: {
    label: 'Bairro',
    pluralLabel: 'Bairros',
    emoji: '🏘️',
    color: '#0d9488',
    fillColor: 'rgba(13, 148, 136, 0.10)',
    badgeClass:
      'bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/30',
    defaultRadiusMeters: 650,
    minRadiusMeters: 150,
    maxRadiusMeters: 8000,
    focusZoom: 15.2,
    labelOrder: 4,
    placeholder: 'Ex: Vila Mariana / Centro / Jardim Paulista',
  },
  city: {
    label: 'Cidade',
    pluralLabel: 'Cidades',
    emoji: '🏙️',
    color: '#2563eb',
    fillColor: 'rgba(37, 99, 235, 0.08)',
    badgeClass:
      'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30',
    defaultRadiusMeters: 3500,
    minRadiusMeters: 500,
    maxRadiusMeters: 45000,
    focusZoom: 12.5,
    labelOrder: 3,
    placeholder: 'Ex: São Paulo / Campinas / Curitiba',
  },
  state: {
    label: 'Estado',
    pluralLabel: 'Estados',
    emoji: '🗺️',
    color: '#7c3aed',
    fillColor: 'rgba(124, 58, 237, 0.07)',
    badgeClass:
      'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30',
    defaultRadiusMeters: 35000,
    minRadiusMeters: 5000,
    maxRadiusMeters: 450000,
    focusZoom: 8.8,
    labelOrder: 2,
    placeholder: 'Ex: São Paulo / Minas Gerais / Bahia',
  },
  country: {
    label: 'País',
    pluralLabel: 'Países',
    emoji: '🌍',
    color: '#d97706',
    fillColor: 'rgba(217, 119, 6, 0.06)',
    badgeClass:
      'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
    defaultRadiusMeters: 180000,
    minRadiusMeters: 20000,
    maxRadiusMeters: 2500000,
    focusZoom: 5.2,
    labelOrder: 1,
    placeholder: 'Ex: Brasil / Portugal / Argentina',
  },
};

export function isMapRegionType(value: string): value is MapRegionType {
  return (MAP_REGION_TYPES as string[]).includes(value);
}

export function normalizeMapRegionType(raw: string): MapRegionType {
  return isMapRegionType(raw) ? raw : 'neighborhood';
}

export function buildCirclePolygonCoordinates(
  center: Coordinates,
  radiusMeters: number,
  segments = 48
): [number, number][] {
  const safeRadius = Math.max(50, Math.min(2500000, radiusMeters));
  const metersPerLat = 111132.92;
  const cosLat = Math.max(0.15, Math.cos((center.lat * Math.PI) / 180));
  const metersPerLng = 111319.9 * cosLat;

  const ring: [number, number][] = [];
  for (let i = 0; i <= segments; i++) {
    const theta = (i / segments) * 2 * Math.PI;
    const dLat = (safeRadius * Math.sin(theta)) / metersPerLat;
    const dLng = (safeRadius * Math.cos(theta)) / metersPerLng;
    const lat = Math.max(-84, Math.min(84, center.lat + dLat));
    const lng = Math.max(-179.9, Math.min(179.9, center.lng + dLng));
    ring.push([Number(lng.toFixed(6)), Number(lat.toFixed(6))]);
  }
  return ring;
}

export function mapRegionsToZonesGeoJson(
  regions: MapRegionItem[],
  draft?: {
    coords: Coordinates | null;
    name: string;
    regionType: MapRegionType;
    radiusMeters: number;
  } | null
) {
  const features: {
    type: 'Feature';
    id?: string;
    properties: Record<string, unknown>;
    geometry: {type: 'Polygon'; coordinates: [number, number][][]};
  }[] = [];

  for (const region of regions) {
    const meta =
      MAP_REGION_META[region.regionType] ?? MAP_REGION_META.neighborhood;
    features.push({
      type: 'Feature',
      id: region.id,
      properties: {
        id: region.id,
        name: region.name,
        regionType: region.regionType,
        color: meta.color,
        isDraft: 0,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          buildCirclePolygonCoordinates(
            region.coordinates,
            region.radiusMeters
          ),
        ],
      },
    });
  }

  if (draft?.coords) {
    const meta =
      MAP_REGION_META[draft.regionType] ?? MAP_REGION_META.neighborhood;
    features.push({
      type: 'Feature',
      properties: {
        id: 'draft-region',
        name: draft.name.trim() || meta.label,
        regionType: draft.regionType,
        color: meta.color,
        isDraft: 1,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          buildCirclePolygonCoordinates(draft.coords, draft.radiusMeters),
        ],
      },
    });
  }

  return {
    type: 'FeatureCollection' as const,
    features,
  };
}

export function mapRegionsToLabelsGeoJson(
  regions: MapRegionItem[],
  draft?: {
    coords: Coordinates | null;
    name: string;
    regionType: MapRegionType;
    radiusMeters: number;
  } | null
) {
  const features: {
    type: 'Feature';
    id?: string;
    properties: Record<string, unknown>;
    geometry: {type: 'Point'; coordinates: [number, number]};
  }[] = [];

  for (const region of regions) {
    const meta =
      MAP_REGION_META[region.regionType] ?? MAP_REGION_META.neighborhood;
    const displayText =
      region.regionType === 'country' || region.regionType === 'state'
        ? region.name.toUpperCase()
        : region.name;
    features.push({
      type: 'Feature',
      id: region.id,
      properties: {
        id: region.id,
        name: region.name,
        displayText,
        regionType: region.regionType,
        typeLabel: meta.label,
        color: meta.color,
        sortKey: meta.labelOrder,
        isDraft: 0,
      },
      geometry: {
        type: 'Point',
        coordinates: [region.coordinates.lng, region.coordinates.lat],
      },
    });
  }

  if (draft?.coords) {
    const meta =
      MAP_REGION_META[draft.regionType] ?? MAP_REGION_META.neighborhood;
    const rawName = draft.name.trim() || `Novo(a) ${meta.label}`;
    const displayText =
      draft.regionType === 'country' || draft.regionType === 'state'
        ? rawName.toUpperCase()
        : rawName;
    features.push({
      type: 'Feature',
      properties: {
        id: 'draft-region',
        name: rawName,
        displayText,
        regionType: draft.regionType,
        typeLabel: meta.label,
        color: meta.color,
        sortKey: 0,
        isDraft: 1,
      },
      geometry: {
        type: 'Point',
        coordinates: [draft.coords.lng, draft.coords.lat],
      },
    });
  }

  return {
    type: 'FeatureCollection' as const,
    features,
  };
}

export function resolveLocationRegions(
  pos: Coordinates | null | undefined,
  regions: MapRegionItem[]
): Partial<Record<MapRegionType, MapRegionItem>> {
  if (!pos || regions.length === 0) return {};
  const best: Partial<Record<MapRegionType, {item: MapRegionItem; dist: number}>> =
    {};

  for (const region of regions) {
    const dist = computeHaversineMeters(pos, region.coordinates);
    if (dist > region.radiusMeters) continue;
    const current = best[region.regionType];
    if (!current || dist < current.dist) {
      best[region.regionType] = {item: region, dist};
    }
  }

  const out: Partial<Record<MapRegionType, MapRegionItem>> = {};
  for (const t of MAP_REGION_TYPES) {
    if (best[t]) out[t] = best[t]!.item;
  }
  return out;
}
