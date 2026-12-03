import {
  BoundingBox,
  ComputedRouteInfo,
  Coordinates,
  CustomRoad,
  CustomRoadType,
  MapCrosswalkItem,
  NavigationStepInfo,
  TravelModeOption,
} from '../types/gps';
import {
  computeBearingDegrees,
  computeHaversineMeters,
  formatDistance,
  formatDuration,
  shortestAngleDelta,
} from './formatters';

export interface CustomRoadMeta {
  label: string;
  defaultSpeedKmh: number;
  color: string;
  casingColor: string;
  width: number;
  badgeClass: string;
  prefix: string;
}

export const CUSTOM_ROAD_META: Record<CustomRoadType, CustomRoadMeta> = {
  rua: {
    label: 'Rua',
    defaultSpeedKmh: 45,
    color: '#0ea5e9',
    casingColor: '#0f172a',
    width: 6,
    badgeClass:
      'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
    prefix: 'Rua',
  },
  rodovia: {
    label: 'Rodovia',
    defaultSpeedKmh: 115,
    color: '#f59e0b',
    casingColor: '#0f172a',
    width: 7.5,
    badgeClass:
      'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
    prefix: 'Rodovia',
  },
  rodoanel: {
    label: 'Rodoanel',
    defaultSpeedKmh: 155,
    color: '#a855f7',
    casingColor: '#0f172a',
    width: 8.5,
    badgeClass:
      'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30',
    prefix: 'Rodoanel',
  },
  travessa: {
    label: 'Travessa',
    defaultSpeedKmh: 25,
    color: '#10b981',
    casingColor: '#0f172a',
    width: 4.5,
    badgeClass:
      'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    prefix: 'Travessa',
  },
  avenida: {
    label: 'Avenida',
    defaultSpeedKmh: 60,
    color: '#f472b6',
    casingColor: '#0f172a',
    width: 7,
    badgeClass:
      'bg-pink-500/15 text-pink-700 dark:text-pink-300 border-pink-500/30',
    prefix: 'Avenida',
  },
};

export const CUSTOM_ROAD_TYPES: CustomRoadType[] = [
  'rua',
  'avenida',
  'rodovia',
  'rodoanel',
  'travessa',
];

const KNOWN_PREFIX_REGEX =
  /^(?:r\.|rua|rod\.|rodovia|rodoanel|trav\.|travessa|tv\.|av\.|avenida)\s+/i;

export function stripRoadTypePrefix(rawName: string): string {
  return rawName.trim().replace(KNOWN_PREFIX_REGEX, '').trim();
}

export function formatCustomRoadFullName(
  roadType: CustomRoadType,
  rawName: string
): string {
  const cleaned = rawName.trim().replace(/\s+/g, ' ');
  if (!cleaned) return '';
  const meta = CUSTOM_ROAD_META[roadType] ?? CUSTOM_ROAD_META.rua;
  const body = stripRoadTypePrefix(cleaned);
  if (!body) return '';
  return `${meta.prefix} ${body}`.slice(0, 160);
}

export function buildGridGeoJson(
  center: Coordinates,
  zoom: number
): {
  type: 'FeatureCollection';
  features: {
    type: 'Feature';
    properties: {major: number};
    geometry: {type: 'LineString'; coordinates: [number, number][]};
  }[];
} {
  // Choose grid spacing in degrees based on zoom so lines always look crisp
  const stepDeg =
    zoom >= 16.5 ? 0.001 : zoom >= 14.5 ? 0.0025 : zoom >= 12.5 ? 0.01 : 0.04;
  const count = 18;
  const baseLat = Math.floor(center.lat / stepDeg) * stepDeg;
  const baseLng = Math.floor(center.lng / stepDeg) * stepDeg;

  const minLat = baseLat - count * stepDeg;
  const maxLat = baseLat + count * stepDeg;
  const minLng = baseLng - count * stepDeg;
  const maxLng = baseLng + count * stepDeg;

  const features: {
    type: 'Feature';
    properties: {major: number};
    geometry: {type: 'LineString'; coordinates: [number, number][]};
  }[] = [];

  for (let i = -count; i <= count; i++) {
    const lat = Number((baseLat + i * stepDeg).toFixed(6));
    const idx = Math.round(lat / stepDeg);
    features.push({
      type: 'Feature',
      properties: {major: idx % 5 === 0 ? 1 : 0},
      geometry: {
        type: 'LineString',
        coordinates: [
          [minLng, lat],
          [maxLng, lat],
        ],
      },
    });
  }

  for (let j = -count; j <= count; j++) {
    const lng = Number((baseLng + j * stepDeg).toFixed(6));
    const idx = Math.round(lng / stepDeg);
    features.push({
      type: 'Feature',
      properties: {major: idx % 5 === 0 ? 1 : 0},
      geometry: {
        type: 'LineString',
        coordinates: [
          [lng, minLat],
          [lng, maxLat],
        ],
      },
    });
  }

  return {type: 'FeatureCollection', features};
}

export function computePolylineLengthMeters(points: Coordinates[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += computeHaversineMeters(points[i - 1], points[i]);
  }
  return Math.round(total);
}

export function computePolylineCenter(points: Coordinates[]): Coordinates {
  if (points.length === 0) {
    return {lat: -23.55052, lng: -46.633308};
  }
  let latSum = 0;
  let lngSum = 0;
  for (const p of points) {
    latSum += p.lat;
    lngSum += p.lng;
  }
  return {
    lat: Number((latSum / points.length).toFixed(6)),
    lng: Number((lngSum / points.length).toFixed(6)),
  };
}

export function computeBoundsFromPoints(
  points: Coordinates[]
): BoundingBox | null {
  if (points.length === 0) return null;
  let south = Infinity;
  let west = Infinity;
  let north = -Infinity;
  let east = -Infinity;
  for (const p of points) {
    if (p.lat < south) south = p.lat;
    if (p.lat > north) north = p.lat;
    if (p.lng < west) west = p.lng;
    if (p.lng > east) east = p.lng;
  }
  return {south, west, north, east};
}

function projectPointOntoSegment(
  p: Coordinates,
  a: Coordinates,
  b: Coordinates
): {point: Coordinates; distanceMeters: number} {
  const cosLat = Math.cos((p.lat * Math.PI) / 180);
  const metersPerLat = 111132.92;
  const metersPerLng = 111319.9 * Math.max(0.1, cosLat);

  const ax = (a.lng - p.lng) * metersPerLng;
  const ay = (a.lat - p.lat) * metersPerLat;
  const bx = (b.lng - p.lng) * metersPerLng;
  const by = (b.lat - p.lat) * metersPerLat;

  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;

  if (lenSq <= 1e-6) {
    return {
      point: {lat: a.lat, lng: a.lng},
      distanceMeters: Math.hypot(ax, ay),
    };
  }

  const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / lenSq));
  const projX = ax + t * dx;
  const projY = ay + t * dy;

  return {
    point: {
      lat: Number((p.lat + projY / metersPerLat).toFixed(6)),
      lng: Number((p.lng + projX / metersPerLng).toFixed(6)),
    },
    distanceMeters: Math.hypot(projX, projY),
  };
}

export function pointToPolylineDistanceMeters(
  p: Coordinates,
  points: Coordinates[]
): {distanceMeters: number; closestPoint: Coordinates} | null {
  if (points.length === 0) return null;
  if (points.length === 1) {
    return {
      distanceMeters: computeHaversineMeters(p, points[0]),
      closestPoint: points[0],
    };
  }

  let bestDist = Infinity;
  let bestPoint = points[0];

  for (let i = 1; i < points.length; i++) {
    const proj = projectPointOntoSegment(p, points[i - 1], points[i]);
    if (proj.distanceMeters < bestDist) {
      bestDist = proj.distanceMeters;
      bestPoint = proj.point;
    }
  }

  return {distanceMeters: bestDist, closestPoint: bestPoint};
}

export function findNearestCustomRoad(
  pos: Coordinates | null | undefined,
  roads: CustomRoad[],
  maxDistMeters = 38
): CustomRoad | null {
  if (!pos || roads.length === 0) return null;

  let bestRoad: CustomRoad | null = null;
  let bestDist = maxDistMeters;

  for (const road of roads) {
    const res = pointToPolylineDistanceMeters(pos, road.points);
    if (res && res.distanceMeters <= bestDist) {
      bestDist = res.distanceMeters;
      bestRoad = road;
    }
  }

  return bestRoad;
}

export function snapPointToCustomRoads(
  pos: Coordinates,
  roads: CustomRoad[],
  maxDistMeters = 28
): {snapped: Coordinates; road: CustomRoad | null; snapKind: 'vertex' | 'segment' | null} {
  if (roads.length === 0) {
    return {snapped: pos, road: null, snapKind: null};
  }

  // First try snapping to an existing vertex (ideal for intersections & continuations)
  let bestVertexDist = maxDistMeters;
  let bestVertex: Coordinates | null = null;
  let bestVertexRoad: CustomRoad | null = null;

  for (const road of roads) {
    for (const pt of road.points) {
      const dist = computeHaversineMeters(pos, pt);
      if (dist <= bestVertexDist) {
        bestVertexDist = dist;
        bestVertex = pt;
        bestVertexRoad = road;
      }
    }
  }

  if (bestVertex && bestVertexRoad) {
    return {snapped: bestVertex, road: bestVertexRoad, snapKind: 'vertex'};
  }

  // Otherwise snap onto any road segment
  let bestSegDist = maxDistMeters * 0.85;
  let bestSegPoint: Coordinates | null = null;
  let bestSegRoad: CustomRoad | null = null;

  for (const road of roads) {
    const res = pointToPolylineDistanceMeters(pos, road.points);
    if (res && res.distanceMeters <= bestSegDist) {
      bestSegDist = res.distanceMeters;
      bestSegPoint = res.closestPoint;
      bestSegRoad = road;
    }
  }

  if (bestSegPoint && bestSegRoad) {
    return {snapped: bestSegPoint, road: bestSegRoad, snapKind: 'segment'};
  }

  return {snapped: pos, road: null, snapKind: null};
}

export function encodeRoadPointsForFirestore(points: Coordinates[]): string {
  const rounded = points.map((p) => ({
    lat: Number(p.lat.toFixed(6)),
    lng: Number(p.lng.toFixed(6)),
  }));
  let json = JSON.stringify(rounded);
  if (json.length <= 31500) {
    return json;
  }

  // Thin intermediate points if extraordinarily dense to respect 32000 char rule
  const stride = Math.ceil(rounded.length / 650);
  const thinned = rounded.filter(
    (_, idx) => idx === 0 || idx === rounded.length - 1 || idx % stride === 0
  );
  json = JSON.stringify(thinned);
  return json.slice(0, 31900);
}

export function parseRoadPointsFromJson(pointsJson: string): Coordinates[] {
  try {
    const parsed = JSON.parse(pointsJson);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (p): p is Coordinates =>
          typeof p?.lat === 'number' &&
          typeof p?.lng === 'number' &&
          Number.isFinite(p.lat) &&
          Number.isFinite(p.lng)
      )
      .map((p) => ({lat: p.lat, lng: p.lng}));
  } catch {
    return [];
  }
}

export function customRoadsToGeoJson(roads: CustomRoad[]) {
  return {
    type: 'FeatureCollection' as const,
    features: roads
      .filter((r) => r.points.length >= 2)
      .map((r) => {
        const meta = CUSTOM_ROAD_META[r.roadType] ?? CUSTOM_ROAD_META.rua;
        return {
          type: 'Feature' as const,
          id: r.id,
          properties: {
            id: r.id,
            name: r.name,
            roadType: r.roadType,
            roadTypeLabel: meta.label,
            speedLimitKmh: r.speedLimitKmh,
            oneWay: r.oneWay ? 1 : 0,
            isRealistic: r.isRealistic ? 1 : 0,
            color: meta.color,
            casingColor: meta.casingColor,
            width: meta.width,
            isHighway:
              r.roadType === 'rodovia' || r.roadType === 'rodoanel' ? 1 : 0,
            isMultiLane:
              r.roadType === 'avenida' ||
              r.roadType === 'rodovia' ||
              r.roadType === 'rodoanel'
                ? 1
                : 0,
            labelText: `${r.name} · ${r.speedLimitKmh} km/h`,
          },
          geometry: {
            type: 'LineString' as const,
            coordinates: r.points.map((pt) => [pt.lng, pt.lat]),
          },
        };
      }),
  };
}

export function customRoadNodesToGeoJson(roads: CustomRoad[]) {
  const seen = new Map<
    string,
    {
      coords: Coordinates;
      isEndpoint: 0 | 1;
      color: string;
    }
  >();

  for (const road of roads) {
    if (road.points.length < 2) continue;
    const meta = CUSTOM_ROAD_META[road.roadType] ?? CUSTOM_ROAD_META.rua;
    road.points.forEach((pt, idx) => {
      const key = `${pt.lat.toFixed(6)},${pt.lng.toFixed(6)}`;
      const isEndpoint: 0 | 1 =
        idx === 0 || idx === road.points.length - 1 ? 1 : 0;
      const existing = seen.get(key);
      if (!existing) {
        seen.set(key, {coords: pt, isEndpoint, color: meta.color});
      } else if (isEndpoint === 1) {
        existing.isEndpoint = 1;
      }
    });
  }

  return {
    type: 'FeatureCollection' as const,
    features: Array.from(seen.values()).map((node) => ({
      type: 'Feature' as const,
      properties: {
        isEndpoint: node.isEndpoint,
        color: node.color,
      },
      geometry: {
        type: 'Point' as const,
        coordinates: [node.coords.lng, node.coords.lat] as [number, number],
      },
    })),
  };
}

export function snapPointAndBearingToCustomRoads(
  pos: Coordinates,
  roads: CustomRoad[],
  maxDistMeters = 42
): {
  snapped: Coordinates;
  bearingDeg: number;
  widthMeters: number;
  road: CustomRoad | null;
} {
  let bestDist = maxDistMeters;
  let bestPoint: Coordinates | null = null;
  let bestRoad: CustomRoad | null = null;
  let bestBearing = 0;

  for (const road of roads) {
    for (let i = 1; i < road.points.length; i++) {
      const a = road.points[i - 1];
      const b = road.points[i];
      const proj = projectPointOntoSegment(pos, a, b);
      if (proj.distanceMeters <= bestDist) {
        bestDist = proj.distanceMeters;
        bestPoint = proj.point;
        bestRoad = road;
        bestBearing = ((Math.round(computeBearingDegrees(a, b)) % 360) + 360) % 360;
      }
    }
  }

  if (bestRoad && bestPoint) {
    const meta = CUSTOM_ROAD_META[bestRoad.roadType] ?? CUSTOM_ROAD_META.rua;
    const suggestedWidth = Math.max(
      6,
      Math.min(20, Math.round(meta.width * 1.85))
    );
    return {
      snapped: bestPoint,
      bearingDeg: bestBearing,
      widthMeters: suggestedWidth,
      road: bestRoad,
    };
  }

  return {
    snapped: pos,
    bearingDeg: 0,
    widthMeters: 11,
    road: null,
  };
}

function localMetersToCoord(
  origin: Coordinates,
  eastMeters: number,
  northMeters: number
): [number, number] {
  const cosLat = Math.max(0.1, Math.cos((origin.lat * Math.PI) / 180));
  const metersPerLat = 111132.92;
  const metersPerLng = 111319.9 * cosLat;
  const lat = Number((origin.lat + northMeters / metersPerLat).toFixed(7));
  const lng = Number((origin.lng + eastMeters / metersPerLng).toFixed(7));
  return [lng, lat];
}

function buildRotatedRectRing(
  center: Coordinates,
  bearingDeg: number,
  alongCenter: number,
  acrossCenter: number,
  alongLength: number,
  acrossWidth: number
): [number, number][] {
  const theta = (bearingDeg * Math.PI) / 180;
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);
  const ha = alongLength / 2;
  const hw = acrossWidth / 2;

  const corners: [number, number][] = [
    [alongCenter - ha, acrossCenter - hw],
    [alongCenter + ha, acrossCenter - hw],
    [alongCenter + ha, acrossCenter + hw],
    [alongCenter - ha, acrossCenter + hw],
  ];

  const ring = corners.map(([along, across]) => {
    const east = along * sinT + across * cosT;
    const north = along * cosT - across * sinT;
    return localMetersToCoord(center, east, north);
  });
  ring.push(ring[0]);
  return ring;
}

function interpolateSegmentPoint(
  a: Coordinates,
  b: Coordinates,
  t: number
): Coordinates {
  return {
    lat: Number((a.lat + (b.lat - a.lat) * t).toFixed(6)),
    lng: Number((a.lng + (b.lng - a.lng) * t).toFixed(6)),
  };
}

export function buildCrosswalksGeoJson(
  roads: CustomRoad[],
  manualCrosswalks: MapCrosswalkItem[],
  draftCrosswalk?: {
    coords: Coordinates | null;
    bearingDeg: number;
    widthMeters: number;
    name?: string;
  } | null
) {
  type StripeFeature = {
    type: 'Feature';
    properties: {
      isManual: number;
      isDraft: number;
      isStopBar: number;
    };
    geometry: {
      type: 'Polygon';
      coordinates: [number, number][][];
    };
  };

  type PadFeature = {
    type: 'Feature';
    properties: {
      id: string;
      name: string;
      isManual: number;
      isDraft: number;
      bearingDeg: number;
      widthMeters: number;
    };
    geometry: {
      type: 'Polygon';
      coordinates: [number, number][][];
    };
  };

  type LabelFeature = {
    type: 'Feature';
    properties: {
      id: string;
      name: string;
      isManual: number;
      isDraft: number;
    };
    geometry: {
      type: 'Point';
      coordinates: [number, number];
    };
  };

  const stripeFeatures: StripeFeature[] = [];
  const padFeatures: PadFeature[] = [];
  const markerFeatures: LabelFeature[] = [];

  const placedAnchors: Coordinates[] = [];

  const appendCrosswalkGeometry = ({
    id,
    name,
    center,
    bearingDeg,
    widthMeters,
    oneWay,
    isManual,
    isDraft,
  }: {
    id: string;
    name: string;
    center: Coordinates;
    bearingDeg: number;
    widthMeters: number;
    oneWay: boolean;
    isManual: boolean;
    isDraft: boolean;
  }) => {
    const safeWidth = Math.max(5, Math.min(36, widthMeters));
    const usableSpan = Math.max(4.4, safeWidth - 1.2);
    const stripeCount = Math.max(4, Math.min(10, Math.round(usableSpan / 1.35)));
    const step = usableSpan / Math.max(1, stripeCount);
    const stripeWidth = Math.max(0.45, Math.min(0.8, step * 0.56));
    const stripeLength = 3.8;

    padFeatures.push({
      type: 'Feature',
      properties: {
        id,
        name,
        isManual: isManual ? 1 : 0,
        isDraft: isDraft ? 1 : 0,
        bearingDeg,
        widthMeters: safeWidth,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          buildRotatedRectRing(
            center,
            bearingDeg,
            0,
            0,
            stripeLength + 2.4,
            usableSpan + 1.0
          ),
        ],
      },
    });

    for (let s = 0; s < stripeCount; s++) {
      const acrossCenter = -usableSpan / 2 + step * (s + 0.5);
      stripeFeatures.push({
        type: 'Feature',
        properties: {
          isManual: isManual ? 1 : 0,
          isDraft: isDraft ? 1 : 0,
          isStopBar: 0,
        },
        geometry: {
          type: 'Polygon',
          coordinates: [
            buildRotatedRectRing(
              center,
              bearingDeg,
              0,
              acrossCenter,
              stripeLength,
              stripeWidth
            ),
          ],
        },
      });
    }

    // Stop lines ("linha de retenção") before crosswalk
    if (oneWay) {
      stripeFeatures.push({
        type: 'Feature',
        properties: {
          isManual: isManual ? 1 : 0,
          isDraft: isDraft ? 1 : 0,
          isStopBar: 1,
        },
        geometry: {
          type: 'Polygon',
          coordinates: [
            buildRotatedRectRing(
              center,
              bearingDeg,
              -3.0,
              0,
              0.42,
              usableSpan
            ),
          ],
        },
      });
    } else {
      const halfSpan = Math.max(1.8, (usableSpan - 0.9) / 2);
      const laneOffset = halfSpan / 2 + 0.45;
      stripeFeatures.push({
        type: 'Feature',
        properties: {
          isManual: isManual ? 1 : 0,
          isDraft: isDraft ? 1 : 0,
          isStopBar: 1,
        },
        geometry: {
          type: 'Polygon',
          coordinates: [
            buildRotatedRectRing(
              center,
              bearingDeg,
              -3.0,
              laneOffset,
              0.4,
              halfSpan
            ),
          ],
        },
      });
      stripeFeatures.push({
        type: 'Feature',
        properties: {
          isManual: isManual ? 1 : 0,
          isDraft: isDraft ? 1 : 0,
          isStopBar: 1,
        },
        geometry: {
          type: 'Polygon',
          coordinates: [
            buildRotatedRectRing(
              center,
              bearingDeg,
              3.0,
              -laneOffset,
              0.4,
              halfSpan
            ),
          ],
        },
      });
    }

    if (isManual || isDraft) {
      markerFeatures.push({
        type: 'Feature',
        properties: {
          id,
          name,
          isManual: isManual ? 1 : 0,
          isDraft: isDraft ? 1 : 0,
        },
        geometry: {
          type: 'Point',
          coordinates: [center.lng, center.lat],
        },
      });
    }
  };

  // 1. Manual & draft crosswalks take priority so automatic ones don't overlap them
  if (draftCrosswalk?.coords) {
    placedAnchors.push(draftCrosswalk.coords);
    appendCrosswalkGeometry({
      id: '__draft_crosswalk__',
      name: draftCrosswalk.name?.trim() || 'Faixa de Pedestre',
      center: draftCrosswalk.coords,
      bearingDeg: draftCrosswalk.bearingDeg,
      widthMeters: draftCrosswalk.widthMeters,
      oneWay: false,
      isManual: true,
      isDraft: true,
    });
  }

  for (const cw of manualCrosswalks) {
    placedAnchors.push(cw.coordinates);
    appendCrosswalkGeometry({
      id: cw.id,
      name: cw.name,
      center: cw.coordinates,
      bearingDeg: cw.bearingDeg,
      widthMeters: cw.widthMeters,
      oneWay: false,
      isManual: true,
      isDraft: false,
    });
  }

  const hasNearbyCrosswalk = (pt: Coordinates, minGap = 24) =>
    placedAnchors.some((p) => computeHaversineMeters(p, pt) < minGap);

  // 2. Automatic crosswalks along realistic streets and avenues only (no crosswalks on highways/"pista" or alleys)
  for (const road of roads) {
    if (
      !road.isRealistic ||
      (road.roadType !== 'rua' && road.roadType !== 'avenida') ||
      road.points.length < 2
    ) {
      continue;
    }
    const meta = CUSTOM_ROAD_META[road.roadType] ?? CUSTOM_ROAD_META.rua;
    const roadWidth = Math.max(7, Math.min(16, Math.round(meta.width * 1.85)));

    for (let i = 1; i < road.points.length; i++) {
      const a = road.points[i - 1];
      const b = road.points[i];
      const segLen = computeHaversineMeters(a, b);
      if (segLen < 16) continue;

      const bearing = ((Math.round(computeBearingDegrees(a, b)) % 360) + 360) % 360;
      const candidates: number[] = [];

      if (i === 1 && segLen >= 26) {
        candidates.push(Math.min(0.32, 11 / segLen));
      }
      if (i === road.points.length - 1 && segLen >= 26) {
        candidates.push(Math.max(0.68, 1 - 11 / segLen));
      }
      if (candidates.length === 0 && segLen >= 18) {
        candidates.push(0.5);
      }
      if (segLen >= 150) {
        const blocks = Math.floor(segLen / 120);
        for (let k = 1; k < blocks; k++) {
          const t = k / blocks;
          if (t > 0.18 && t < 0.82) {
            candidates.push(t);
          }
        }
      }

      for (const t of candidates) {
        const pt = interpolateSegmentPoint(a, b, t);
        if (hasNearbyCrosswalk(pt, 24)) continue;
        placedAnchors.push(pt);
        appendCrosswalkGeometry({
          id: `auto_${road.id}_${i}_${Math.round(t * 100)}`,
          name: `Faixa · ${road.name}`,
          center: pt,
          bearingDeg: bearing,
          widthMeters: roadWidth,
          oneWay: Boolean(road.oneWay),
          isManual: false,
          isDraft: false,
        });
      }
    }
  }

  return {
    stripesGeoJson: {
      type: 'FeatureCollection' as const,
      features: stripeFeatures,
    },
    padsGeoJson: {
      type: 'FeatureCollection' as const,
      features: padFeatures,
    },
    markersGeoJson: {
      type: 'FeatureCollection' as const,
      features: markerFeatures,
    },
  };
}

interface GraphNode {
  id: string;
  coords: Coordinates;
  edges: {
    to: string;
    distanceMeters: number;
    timeSeconds: number;
    roadName: string;
    roadType: CustomRoadType;
  }[];
}

function effectiveSpeedKmhForMode(
  roadSpeedKmh: number,
  travelMode: TravelModeOption
): number {
  switch (travelMode) {
    case 'WALKING':
      return 5;
    case 'BICYCLING':
      return Math.min(24, roadSpeedKmh);
    case 'TRANSIT':
      return Math.min(55, roadSpeedKmh);
    default:
      return Math.max(15, roadSpeedKmh);
  }
}

function classifyTurnManeuver(
  prevHeading: number,
  nextHeading: number
): {maneuver: string; action: string} {
  const delta = shortestAngleDelta(prevHeading, nextHeading);
  const abs = Math.abs(delta);
  if (abs < 24) {
    return {maneuver: 'STRAIGHT', action: 'Siga em frente pela'};
  }
  if (abs > 145) {
    return {
      maneuver: delta < 0 ? 'UTURN_LEFT' : 'UTURN_RIGHT',
      action: 'Faça o retorno para',
    };
  }
  if (delta < 0) {
    return abs >= 60
      ? {maneuver: 'TURN_LEFT', action: 'Vire à esquerda na'}
      : {maneuver: 'TURN_SLIGHT_LEFT', action: 'Mantenha-se à esquerda na'};
  }
  return abs >= 60
    ? {maneuver: 'TURN_RIGHT', action: 'Vire à direita na'}
    : {maneuver: 'TURN_SLIGHT_RIGHT', action: 'Mantenha-se à direita na'};
}

export function computeCustomRoadRoute(
  origin: Coordinates,
  destination: Coordinates,
  roads: CustomRoad[],
  travelMode: TravelModeOption
): ComputedRouteInfo | null {
  const validRoads = roads.filter((r) => r.points.length >= 2);
  if (validRoads.length === 0) return null;

  const nodes = new Map<string, GraphNode>();
  const roadNodeIds: {nodeId: string; road: CustomRoad; coords: Coordinates}[] =
    [];

  const ensureNode = (id: string, coords: Coordinates): GraphNode => {
    let existing = nodes.get(id);
    if (!existing) {
      existing = {id, coords, edges: []};
      nodes.set(id, existing);
    }
    return existing;
  };

  const addDirectedEdge = (
    fromId: string,
    toId: string,
    distanceMeters: number,
    speedKmh: number,
    roadName: string,
    roadType: CustomRoadType
  ) => {
    const fromNode = nodes.get(fromId);
    const toNode = nodes.get(toId);
    if (!fromNode || !toNode) return;
    const speedMps = Math.max(1.2, (speedKmh * 1000) / 3600);
    const timeSeconds = distanceMeters / speedMps;
    fromNode.edges.push({
      to: toId,
      distanceMeters,
      timeSeconds,
      roadName,
      roadType,
    });
  };

  const addBidirectionalEdge = (
    aId: string,
    bId: string,
    distanceMeters: number,
    speedKmh: number,
    roadName: string,
    roadType: CustomRoadType
  ) => {
    addDirectedEdge(aId, bId, distanceMeters, speedKmh, roadName, roadType);
    addDirectedEdge(bId, aId, distanceMeters, speedKmh, roadName, roadType);
  };

  // Add each custom road's polyline vertices and edges
  for (const road of validRoads) {
    const modeSpeed = effectiveSpeedKmhForMode(road.speedLimitKmh, travelMode);
    for (let i = 0; i < road.points.length; i++) {
      const nodeId = `r_${road.id}_${i}`;
      ensureNode(nodeId, road.points[i]);
      roadNodeIds.push({nodeId, road, coords: road.points[i]});

      if (i > 0) {
        const prevId = `r_${road.id}_${i - 1}`;
        const dist = computeHaversineMeters(
          road.points[i - 1],
          road.points[i]
        );
        if (road.oneWay) {
          addDirectedEdge(
            prevId,
            nodeId,
            dist,
            modeSpeed,
            road.name,
            road.roadType
          );
        } else {
          addBidirectionalEdge(
            prevId,
            nodeId,
            dist,
            modeSpeed,
            road.name,
            road.roadType
          );
        }
      }
    }
  }

  // Link intersecting / nearby vertices across different custom roads (junctions <= 40m)
  for (let i = 0; i < roadNodeIds.length; i++) {
    for (let j = i + 1; j < roadNodeIds.length; j++) {
      const a = roadNodeIds[i];
      const b = roadNodeIds[j];
      if (a.road.id === b.road.id) continue;
      const dist = computeHaversineMeters(a.coords, b.coords);
      if (dist <= 40) {
        addBidirectionalEdge(
          a.nodeId,
          b.nodeId,
          Math.max(1, dist),
          effectiveSpeedKmhForMode(
            Math.min(a.road.speedLimitKmh, b.road.speedLimitKmh),
            travelMode
          ),
          b.road.name,
          b.road.roadType
        );
      }
    }
  }

  // Link T-junctions where a road's endpoint meets any segment of another road (<= 40m)
  for (const roadA of validRoads) {
    const endpointIndices = [0, roadA.points.length - 1];
    for (const endIdx of endpointIndices) {
      const endPt = roadA.points[endIdx];
      const endNodeId = `r_${roadA.id}_${endIdx}`;
      for (const roadB of validRoads) {
        if (roadB.id === roadA.id) continue;
        let bestDist = 40;
        let bestSegIdx = -1;
        let bestProj: Coordinates | null = null;
        for (let k = 1; k < roadB.points.length; k++) {
          const proj = projectPointOntoSegment(
            endPt,
            roadB.points[k - 1],
            roadB.points[k]
          );
          if (proj.distanceMeters <= bestDist) {
            bestDist = proj.distanceMeters;
            bestSegIdx = k - 1;
            bestProj = proj.point;
          }
        }
        if (bestSegIdx >= 0 && bestProj) {
          const juncId = `tjunc_${roadA.id}_${endIdx}_${roadB.id}_${bestSegIdx}`;
          ensureNode(juncId, bestProj);
          const speedB = effectiveSpeedKmhForMode(
            roadB.speedLimitKmh,
            travelMode
          );
          const leftId = `r_${roadB.id}_${bestSegIdx}`;
          const rightId = `r_${roadB.id}_${bestSegIdx + 1}`;
          const dLeft = Math.max(
            0.5,
            computeHaversineMeters(bestProj, roadB.points[bestSegIdx])
          );
          const dRight = Math.max(
            0.5,
            computeHaversineMeters(bestProj, roadB.points[bestSegIdx + 1])
          );
          if (roadB.oneWay) {
            addDirectedEdge(leftId, juncId, dLeft, speedB, roadB.name, roadB.roadType);
            addDirectedEdge(juncId, rightId, dRight, speedB, roadB.name, roadB.roadType);
          } else {
            addBidirectionalEdge(juncId, leftId, dLeft, speedB, roadB.name, roadB.roadType);
            addBidirectionalEdge(juncId, rightId, dRight, speedB, roadB.name, roadB.roadType);
          }

          const linkSpeed = effectiveSpeedKmhForMode(
            Math.min(roadA.speedLimitKmh, roadB.speedLimitKmh),
            travelMode
          );
          const linkDist = Math.max(0.5, bestDist);
          if (roadA.oneWay) {
            if (endIdx === roadA.points.length - 1) {
              addDirectedEdge(endNodeId, juncId, linkDist, linkSpeed, roadA.name, roadA.roadType);
            } else {
              addDirectedEdge(juncId, endNodeId, linkDist, linkSpeed, roadA.name, roadA.roadType);
            }
          } else {
            addBidirectionalEdge(endNodeId, juncId, linkDist, linkSpeed, roadA.name, roadA.roadType);
          }
        }
      }
    }
  }

  // Connect origin and destination onto the closest points on the custom road network (up to 1500m)
  interface AttachedSnap {
    snapId: string;
    road: CustomRoad;
    segStartIdx: number;
    projected: Coordinates;
  }

  const attachEndpoint = (
    endpointId: string,
    coords: Coordinates,
    isOrigin: boolean,
    maxSnapDist = 1500
  ): AttachedSnap | null => {
    let bestDist = Infinity;
    let bestProjected: Coordinates | null = null;
    let bestRoad: CustomRoad | null = null;
    let bestSegStartIdx = 0;

    for (const road of validRoads) {
      for (let i = 1; i < road.points.length; i++) {
        const proj = projectPointOntoSegment(
          coords,
          road.points[i - 1],
          road.points[i]
        );
        if (proj.distanceMeters < bestDist) {
          bestDist = proj.distanceMeters;
          bestProjected = proj.point;
          bestRoad = road;
          bestSegStartIdx = i - 1;
        }
      }
    }

    if (!bestRoad || !bestProjected || bestDist > maxSnapDist) {
      return null;
    }

    ensureNode(endpointId, coords);
    const snapId = `${endpointId}_snap`;
    ensureNode(snapId, bestProjected);

    const modeSpeed = effectiveSpeedKmhForMode(
      bestRoad.speedLimitKmh,
      travelMode
    );

    const accessDist = bestDist > 3 ? bestDist : 0.5;
    const accessSpeed = bestDist > 3 ? Math.min(35, modeSpeed) : modeSpeed;
    if (isOrigin) {
      addDirectedEdge(endpointId, snapId, accessDist, accessSpeed, bestRoad.name, bestRoad.roadType);
    } else {
      addDirectedEdge(snapId, endpointId, accessDist, accessSpeed, bestRoad.name, bestRoad.roadType);
    }

    const leftNodeId = `r_${bestRoad.id}_${bestSegStartIdx}`;
    const rightNodeId = `r_${bestRoad.id}_${bestSegStartIdx + 1}`;
    const dLeft = Math.max(
      0.5,
      computeHaversineMeters(bestProjected, bestRoad.points[bestSegStartIdx])
    );
    const dRight = Math.max(
      0.5,
      computeHaversineMeters(bestProjected, bestRoad.points[bestSegStartIdx + 1])
    );

    if (bestRoad.oneWay) {
      if (isOrigin) {
        addDirectedEdge(snapId, rightNodeId, dRight, modeSpeed, bestRoad.name, bestRoad.roadType);
      } else {
        addDirectedEdge(leftNodeId, snapId, dLeft, modeSpeed, bestRoad.name, bestRoad.roadType);
      }
    } else {
      addBidirectionalEdge(snapId, leftNodeId, dLeft, modeSpeed, bestRoad.name, bestRoad.roadType);
      addBidirectionalEdge(snapId, rightNodeId, dRight, modeSpeed, bestRoad.name, bestRoad.roadType);
    }

    return {
      snapId,
      road: bestRoad,
      segStartIdx: bestSegStartIdx,
      projected: bestProjected,
    };
  };

  const originSnap = attachEndpoint('__origin__', origin, true);
  const destSnap = attachEndpoint('__dest__', destination, false);
  if (!originSnap || !destSnap) return null;

  // Handle same-segment one-way travel cleanly when origin is upstream of destination
  if (
    originSnap.road.id === destSnap.road.id &&
    originSnap.segStartIdx === destSnap.segStartIdx
  ) {
    const segOrigin = originSnap.road.points[originSnap.segStartIdx];
    const dOrigin = computeHaversineMeters(segOrigin, originSnap.projected);
    const dDest = computeHaversineMeters(segOrigin, destSnap.projected);
    if (!originSnap.road.oneWay || dOrigin <= dDest) {
      addDirectedEdge(
        originSnap.snapId,
        destSnap.snapId,
        Math.max(0.5, computeHaversineMeters(originSnap.projected, destSnap.projected)),
        effectiveSpeedKmhForMode(originSnap.road.speedLimitKmh, travelMode),
        originSnap.road.name,
        originSnap.road.roadType
      );
    }
  }

  // Dijkstra shortest path by travel time
  const distTime = new Map<string, number>();
  const prev = new Map<
    string,
    {
      nodeId: string;
      roadName: string;
      distanceMeters: number;
      timeSeconds: number;
    }
  >();
  const unvisited = new Set<string>(nodes.keys());

  for (const id of unvisited) {
    distTime.set(id, Infinity);
  }
  distTime.set('__origin__', 0);

  while (unvisited.size > 0) {
    let currentId: string | null = null;
    let minVal = Infinity;
    for (const id of unvisited) {
      const val = distTime.get(id) ?? Infinity;
      if (val < minVal) {
        minVal = val;
        currentId = id;
      }
    }

    if (!currentId || minVal === Infinity) break;
    if (currentId === '__dest__') break;

    unvisited.delete(currentId);
    const node = nodes.get(currentId);
    if (!node) continue;

    for (const edge of node.edges) {
      if (!unvisited.has(edge.to)) continue;
      const candidate = minVal + edge.timeSeconds;
      if (candidate < (distTime.get(edge.to) ?? Infinity)) {
        distTime.set(edge.to, candidate);
        prev.set(edge.to, {
          nodeId: currentId,
          roadName: edge.roadName,
          distanceMeters: edge.distanceMeters,
          timeSeconds: edge.timeSeconds,
        });
      }
    }
  }

  if (!prev.has('__dest__')) return null;

  const segments: {
    from: Coordinates;
    to: Coordinates;
    roadName: string;
    distanceMeters: number;
    timeSeconds: number;
  }[] = [];

  let cursor = '__dest__';
  while (cursor !== '__origin__') {
    const step = prev.get(cursor);
    if (!step) break;
    const fromNode = nodes.get(step.nodeId);
    const toNode = nodes.get(cursor);
    if (fromNode && toNode) {
      segments.unshift({
        from: fromNode.coords,
        to: toNode.coords,
        roadName: step.roadName,
        distanceMeters: step.distanceMeters,
        timeSeconds: step.timeSeconds,
      });
    }
    cursor = step.nodeId;
  }

  if (segments.length === 0) return null;

  // Group consecutive segments sharing the same roadName into clean turn-by-turn steps
  const steps: NavigationStepInfo[] = [];
  const usedRoadNames: string[] = [];

  let groupRoad = segments[0].roadName;
  let groupDist = 0;
  let groupTime = 0;
  let groupPath: Coordinates[] = [segments[0].from];
  let prevGroupBearing: number | null = null;

  const pushGroup = (isFirst: boolean) => {
    const lastPt = groupPath[groupPath.length - 1];
    const startPt = groupPath[0];
    const bearing =
      groupPath.length >= 2
        ? computeBearingDegrees(startPt, groupPath[1])
        : 0;

    let maneuver = 'DEPART';
    let instruction = `Siga pela ${groupRoad}`;

    if (!isFirst && prevGroupBearing !== null) {
      const turn = classifyTurnManeuver(prevGroupBearing, bearing);
      maneuver = turn.maneuver;
      instruction = `${turn.action} ${groupRoad}`;
    }

    if (!usedRoadNames.includes(groupRoad)) {
      usedRoadNames.push(groupRoad);
    }

    steps.push({
      index: steps.length,
      instruction,
      maneuver,
      distanceMeters: Math.round(groupDist),
      distanceText: formatDistance(groupDist),
      durationText: formatDuration(groupTime * 1000),
      startLocation: startPt,
      endLocation: lastPt,
      path: groupPath,
    });

    if (groupPath.length >= 2) {
      prevGroupBearing = computeBearingDegrees(
        groupPath[groupPath.length - 2],
        groupPath[groupPath.length - 1]
      );
    }
  };

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    if (seg.roadName !== groupRoad && groupPath.length >= 2) {
      pushGroup(steps.length === 0);
      groupRoad = seg.roadName;
      groupDist = 0;
      groupTime = 0;
      groupPath = [seg.from];
    }
    groupDist += seg.distanceMeters;
    groupTime += seg.timeSeconds;
    groupPath.push(seg.to);
  }
  pushGroup(steps.length === 0);

  // Mark arrival on final step if helpful
  const totalDistanceMeters = Math.round(
    segments.reduce((sum, s) => sum + s.distanceMeters, 0)
  );
  const totalDurationMillis = Math.max(
    60000,
    Math.round(segments.reduce((sum, s) => sum + s.timeSeconds, 0) * 1000)
  );
  const fullPath = [segments[0].from, ...segments.map((s) => s.to)];

  return {
    id: `custom-route-${Date.now()}`,
    description: usedRoadNames.slice(0, 2).join(' · ') || 'Vias personalizadas',
    distanceMeters: totalDistanceMeters,
    durationMillis: totalDurationMillis,
    staticDurationMillis: totalDurationMillis,
    distanceText: formatDistance(totalDistanceMeters),
    durationText: formatDuration(totalDurationMillis),
    labels: ['Via criada no mapa'],
    steps,
    fullPath,
    bounds: computeBoundsFromPoints(fullPath),
    usesCustomRoads: true,
  };
}
