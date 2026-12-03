import {Coordinates, MapWaterwayItem, WaterwayType} from '../types/gps';
import {computePolylineCenter} from './customRoads';

export interface WaterwayMeta {
  label: string;
  pluralLabel: string;
  emoji: string;
  color: string;
  shorelineColor: string;
  defaultWidthMeters: number;
  minWidthMeters: number;
  maxWidthMeters: number;
  minPointsRequired: number;
  badgeClass: string;
  placeholder: string;
  hint: string;
}

export const WATERWAY_TYPES: WaterwayType[] = ['river', 'lake', 'stream'];

export const WATERWAY_META: Record<WaterwayType, WaterwayMeta> = {
  river: {
    label: 'Rio',
    pluralLabel: 'Rios',
    emoji: '🌊',
    color: '#0284c7',
    shorelineColor: '#0369a1',
    defaultWidthMeters: 42,
    minWidthMeters: 8,
    maxWidthMeters: 1200,
    minPointsRequired: 2,
    badgeClass:
      'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
    placeholder: 'Ex: Rio Tietê / Rio Amazonas',
    hint: 'Clique em 2+ pontos no mapa para traçar o curso do rio.',
  },
  lake: {
    label: 'Lago',
    pluralLabel: 'Lagos',
    emoji: '🏞️',
    color: '#0ea5e9',
    shorelineColor: '#0284c7',
    defaultWidthMeters: 160,
    minWidthMeters: 15,
    maxWidthMeters: 5000,
    minPointsRequired: 1,
    badgeClass:
      'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30',
    placeholder: 'Ex: Lago do Parque / Lagoa Azul',
    hint: 'Clique em 1 ponto para lago redondo ou 3+ pontos para desenhar o contorno.',
  },
  stream: {
    label: 'Córrego',
    pluralLabel: 'Córregos',
    emoji: '💧',
    color: '#38bdf8',
    shorelineColor: '#0284c7',
    defaultWidthMeters: 10,
    minWidthMeters: 2,
    maxWidthMeters: 120,
    minPointsRequired: 2,
    badgeClass:
      'bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/30',
    placeholder: 'Ex: Córrego Cristal / Ribeirão Fundo',
    hint: 'Clique em 2+ pontos no mapa para traçar o córrego.',
  },
};

export function isWaterwayType(value: string): value is WaterwayType {
  return value === 'river' || value === 'lake' || value === 'stream';
}

export function normalizeWaterwayType(value: string): WaterwayType {
  return isWaterwayType(value) ? value : 'river';
}

export function buildLakeCirclePolygon(
  center: Coordinates,
  diameterMeters: number,
  steps = 28
): [number, number][] {
  const radiusMeters = Math.max(8, diameterMeters / 2);
  const metersPerLat = 111132.92;
  const metersPerLng =
    111319.9 * Math.max(0.15, Math.cos((center.lat * Math.PI) / 180));
  const ring: [number, number][] = [];

  for (let i = 0; i <= steps; i++) {
    const angle = (i / steps) * Math.PI * 2;
    const wave = 1 + 0.06 * Math.sin(angle * 3) + 0.04 * Math.cos(angle * 5);
    const dLat = (Math.sin(angle) * radiusMeters * wave) / metersPerLat;
    const dLng = (Math.cos(angle) * radiusMeters * wave) / metersPerLng;
    ring.push([
      Number((center.lng + dLng).toFixed(6)),
      Number((center.lat + dLat).toFixed(6)),
    ]);
  }
  return ring;
}

function buildCapsuleLakePolygon(
  a: Coordinates,
  b: Coordinates,
  widthMeters: number
): [number, number][] {
  const halfWidth = Math.max(8, widthMeters / 2);
  const midLat = ((a.lat + b.lat) / 2) * (Math.PI / 180);
  const metersPerLat = 111132.92;
  const metersPerLng = 111319.9 * Math.max(0.15, Math.cos(midLat));

  const dx = (b.lng - a.lng) * metersPerLng;
  const dy = (b.lat - a.lat) * metersPerLat;
  const baseAngle = Math.atan2(dy, dx);
  const ring: [number, number][] = [];

  const arcSteps = 10;
  for (let i = 0; i <= arcSteps; i++) {
    const theta = baseAngle - Math.PI / 2 + (i / arcSteps) * Math.PI;
    const px = b.lng + (Math.cos(theta) * halfWidth) / metersPerLng;
    const py = b.lat + (Math.sin(theta) * halfWidth) / metersPerLat;
    ring.push([Number(px.toFixed(6)), Number(py.toFixed(6))]);
  }
  for (let i = 0; i <= arcSteps; i++) {
    const theta = baseAngle + Math.PI / 2 + (i / arcSteps) * Math.PI;
    const px = a.lng + (Math.cos(theta) * halfWidth) / metersPerLng;
    const py = a.lat + (Math.sin(theta) * halfWidth) / metersPerLat;
    ring.push([Number(px.toFixed(6)), Number(py.toFixed(6))]);
  }
  if (ring.length > 0) {
    ring.push(ring[0]);
  }
  return ring;
}

function lakePointsToPolygonRing(
  points: Coordinates[],
  widthMeters: number
): [number, number][] | null {
  if (points.length === 0) return null;
  if (points.length === 1) {
    return buildLakeCirclePolygon(points[0], widthMeters);
  }
  if (points.length === 2) {
    return buildCapsuleLakePolygon(points[0], points[1], widthMeters);
  }
  const ring = points.map((p) => [p.lng, p.lat] as [number, number]);
  ring.push([points[0].lng, points[0].lat]);
  return ring;
}

function computeLineWidthFactor(
  waterType: WaterwayType,
  widthMeters: number
): number {
  const safeW = Math.max(2, widthMeters);
  if (waterType === 'stream') {
    return Math.max(2.4, Math.min(12, Number((Math.sqrt(safeW) * 1.15).toFixed(2))));
  }
  return Math.max(4, Math.min(26, Number((Math.sqrt(safeW) * 1.35).toFixed(2))));
}

export interface DraftWaterwayInput {
  waterType: WaterwayType;
  name: string;
  widthMeters: number;
  points: Coordinates[];
}

export function mapWaterwaysToPolygonsGeoJson(
  waterways: MapWaterwayItem[],
  draft?: DraftWaterwayInput | null
) {
  const features: {
    type: 'Feature';
    id?: string;
    properties: {
      id: string;
      name: string;
      waterType: WaterwayType;
      color: string;
      shorelineColor: string;
      isDraft: number;
    };
    geometry: {
      type: 'Polygon';
      coordinates: [number, number][][];
    };
  }[] = [];

  for (const w of waterways) {
    if (w.waterType !== 'lake') continue;
    const ring = lakePointsToPolygonRing(w.points, w.widthMeters);
    if (!ring) continue;
    const meta = WATERWAY_META.lake;
    features.push({
      type: 'Feature',
      id: w.id,
      properties: {
        id: w.id,
        name: w.name,
        waterType: 'lake',
        color: meta.color,
        shorelineColor: meta.shorelineColor,
        isDraft: 0,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [ring],
      },
    });
  }

  if (draft && draft.waterType === 'lake' && draft.points.length >= 1) {
    const ring = lakePointsToPolygonRing(draft.points, draft.widthMeters);
    if (ring) {
      const meta = WATERWAY_META.lake;
      features.push({
        type: 'Feature',
        properties: {
          id: '__draft_waterway__',
          name: draft.name.trim() || meta.label,
          waterType: 'lake',
          color: meta.color,
          shorelineColor: meta.shorelineColor,
          isDraft: 1,
        },
        geometry: {
          type: 'Polygon',
          coordinates: [ring],
        },
      });
    }
  }

  return {
    type: 'FeatureCollection' as const,
    features,
  };
}

export function mapWaterwaysToLinesGeoJson(
  waterways: MapWaterwayItem[],
  draft?: DraftWaterwayInput | null
) {
  const features: {
    type: 'Feature';
    id?: string;
    properties: {
      id: string;
      name: string;
      waterType: WaterwayType;
      color: string;
      shorelineColor: string;
      widthFactor: number;
      isDraft: number;
    };
    geometry: {
      type: 'LineString';
      coordinates: [number, number][];
    };
  }[] = [];

  for (const w of waterways) {
    if (w.waterType === 'lake' || w.points.length < 2) continue;
    const meta = WATERWAY_META[w.waterType] ?? WATERWAY_META.river;
    features.push({
      type: 'Feature',
      id: w.id,
      properties: {
        id: w.id,
        name: w.name,
        waterType: w.waterType,
        color: meta.color,
        shorelineColor: meta.shorelineColor,
        widthFactor: computeLineWidthFactor(w.waterType, w.widthMeters),
        isDraft: 0,
      },
      geometry: {
        type: 'LineString',
        coordinates: w.points.map((pt) => [pt.lng, pt.lat]),
      },
    });
  }

  if (draft && draft.waterType !== 'lake' && draft.points.length >= 2) {
    const meta = WATERWAY_META[draft.waterType] ?? WATERWAY_META.river;
    features.push({
      type: 'Feature',
      properties: {
        id: '__draft_waterway__',
        name: draft.name.trim() || meta.label,
        waterType: draft.waterType,
        color: meta.color,
        shorelineColor: meta.shorelineColor,
        widthFactor: computeLineWidthFactor(draft.waterType, draft.widthMeters),
        isDraft: 1,
      },
      geometry: {
        type: 'LineString',
        coordinates: draft.points.map((pt) => [pt.lng, pt.lat]),
      },
    });
  }

  return {
    type: 'FeatureCollection' as const,
    features,
  };
}

export function mapWaterwaysToLabelsGeoJson(
  waterways: MapWaterwayItem[],
  draft?: DraftWaterwayInput | null
) {
  const features: {
    type: 'Feature';
    properties: {
      id: string;
      name: string;
      labelText: string;
      waterType: WaterwayType;
      isDraft: number;
    };
    geometry: {
      type: 'Point';
      coordinates: [number, number];
    };
  }[] = [];

  for (const w of waterways) {
    if (w.points.length === 0) continue;
    const meta = WATERWAY_META[w.waterType] ?? WATERWAY_META.river;
    const center = w.center ?? computePolylineCenter(w.points);
    features.push({
      type: 'Feature',
      properties: {
        id: w.id,
        name: w.name,
        labelText: `${meta.emoji} ${w.name}`,
        waterType: w.waterType,
        isDraft: 0,
      },
      geometry: {
        type: 'Point',
        coordinates: [center.lng, center.lat],
      },
    });
  }

  if (draft && draft.points.length >= 1) {
    const meta = WATERWAY_META[draft.waterType] ?? WATERWAY_META.river;
    const center = computePolylineCenter(draft.points);
    const labelName = draft.name.trim() || meta.label;
    features.push({
      type: 'Feature',
      properties: {
        id: '__draft_waterway__',
        name: labelName,
        labelText: `${meta.emoji} ${labelName}`,
        waterType: draft.waterType,
        isDraft: 1,
      },
      geometry: {
        type: 'Point',
        coordinates: [center.lng, center.lat],
      },
    });
  }

  return {
    type: 'FeatureCollection' as const,
    features,
  };
}
