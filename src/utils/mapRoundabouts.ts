import {Coordinates, MapRoundaboutItem} from '../types/gps';

export const DEFAULT_ROUNDABOUT_OUTER_METERS = 18;
export const DEFAULT_ROUNDABOUT_INNER_METERS = 8;
export const DEFAULT_ROUNDABOUT_LANES = 2;

interface RoundaboutPolygonFeature {
  type: 'Feature';
  properties: {
    id: string;
    name: string;
    color: string;
    base: number;
    height: number;
    isDraft: number;
    kind?: string;
  };
  geometry: {
    type: 'Polygon';
    coordinates: [number, number][][];
  };
}

interface RoundaboutLabelFeature {
  type: 'Feature';
  properties: {
    id: string;
    labelText: string;
    isDraft: number;
  };
  geometry: {
    type: 'Point';
    coordinates: [number, number];
  };
}

export function clampRoundaboutDimensions(
  outerRadiusMeters: number,
  innerRadiusMeters: number,
  lanesCount: number
): {outerRadiusMeters: number; innerRadiusMeters: number; lanesCount: number} {
  const safeOuter = Number.isFinite(Number(outerRadiusMeters))
    ? Math.max(10, Math.min(48, Math.round(Number(outerRadiusMeters))))
    : DEFAULT_ROUNDABOUT_OUTER_METERS;
  const maxInner = Math.max(3, safeOuter - 4);
  const rawInner = Number.isFinite(Number(innerRadiusMeters))
    ? Math.round(Number(innerRadiusMeters))
    : DEFAULT_ROUNDABOUT_INNER_METERS;
  const safeInner = Math.max(3, Math.min(Math.min(34, maxInner), rawInner));
  const safeLanes = Number.isFinite(Number(lanesCount))
    ? Math.max(1, Math.min(3, Math.round(Number(lanesCount))))
    : DEFAULT_ROUNDABOUT_LANES;
  return {
    outerRadiusMeters: safeOuter,
    innerRadiusMeters: safeInner,
    lanesCount: safeLanes,
  };
}

export function buildRoundaboutsGeoJson(
  roundabouts: MapRoundaboutItem[],
  draftRoundabout?: {
    coords: Coordinates | null;
    name: string;
    outerRadiusMeters: number;
    innerRadiusMeters: number;
    lanesCount: number;
  } | null
): {
  pavementGeoJson: {
    type: 'FeatureCollection';
    features: RoundaboutPolygonFeature[];
  };
  markingsGeoJson: {
    type: 'FeatureCollection';
    features: RoundaboutPolygonFeature[];
  };
  extrusionsGeoJson: {
    type: 'FeatureCollection';
    features: RoundaboutPolygonFeature[];
  };
  labelsGeoJson: {
    type: 'FeatureCollection';
    features: RoundaboutLabelFeature[];
  };
} {
  const pavementFeatures: RoundaboutPolygonFeature[] = [];
  const markingFeatures: RoundaboutPolygonFeature[] = [];
  const extrusionFeatures: RoundaboutPolygonFeature[] = [];
  const labelFeatures: RoundaboutLabelFeature[] = [];

  const appendRoundabout = ({
    id,
    name,
    center,
    outerRadiusMeters,
    innerRadiusMeters,
    lanesCount,
    isDraft,
  }: {
    id: string;
    name: string;
    center: Coordinates;
    outerRadiusMeters: number;
    innerRadiusMeters: number;
    lanesCount: number;
    isDraft: number;
  }) => {
    const dims = clampRoundaboutDimensions(
      outerRadiusMeters,
      innerRadiusMeters,
      lanesCount
    );
    const outerR = dims.outerRadiusMeters;
    const innerR = dims.innerRadiusMeters;
    const lanes = dims.lanesCount;

    const latDegPerMeter = 1 / 111320;
    const lngDegPerMeter =
      1 / (111320 * Math.max(0.2, Math.cos((center.lat * Math.PI) / 180)));

    const toLngLat = (eastMeters: number, northMeters: number): [number, number] => [
      center.lng + eastMeters * lngDegPerMeter,
      center.lat + northMeters * latDegPerMeter,
    ];

    const makeCircleRing = (
      radiusMeters: number,
      segments = 48,
      reverse = false,
      offsetEast = 0,
      offsetNorth = 0
    ): [number, number][] => {
      const ring: [number, number][] = [];
      for (let i = 0; i < segments; i += 1) {
        const idx = reverse ? segments - i : i;
        const angle = (idx / segments) * Math.PI * 2;
        ring.push(
          toLngLat(
            offsetEast + Math.cos(angle) * radiusMeters,
            offsetNorth + Math.sin(angle) * radiusMeters
          )
        );
      }
      ring.push(ring[0]);
      return ring;
    };

    const makeAnnulus = (
      outerRadius: number,
      innerRadius: number,
      color: string,
      base: number,
      height: number,
      kind: string,
      segments = 48
    ): RoundaboutPolygonFeature => ({
      type: 'Feature',
      properties: {
        id,
        name,
        color,
        base,
        height,
        isDraft,
        kind,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          makeCircleRing(outerRadius, segments, false),
          makeCircleRing(innerRadius, segments, true),
        ],
      },
    });

    const makeDisc = (
      radius: number,
      color: string,
      base: number,
      height: number,
      kind: string,
      segments = 40,
      offsetEast = 0,
      offsetNorth = 0
    ): RoundaboutPolygonFeature => ({
      type: 'Feature',
      properties: {
        id,
        name,
        color,
        base,
        height,
        isDraft,
        kind,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          makeCircleRing(radius, segments, false, offsetEast, offsetNorth),
        ],
      },
    });

    const makeArcDash = (
      rInner: number,
      rOuter: number,
      startAngleRad: number,
      endAngleRad: number,
      color: string,
      kind: string
    ): RoundaboutPolygonFeature => {
      const steps = 6;
      const ring: [number, number][] = [];
      for (let i = 0; i <= steps; i += 1) {
        const a = startAngleRad + ((endAngleRad - startAngleRad) * i) / steps;
        ring.push(toLngLat(Math.cos(a) * rOuter, Math.sin(a) * rOuter));
      }
      for (let i = steps; i >= 0; i -= 1) {
        const a = startAngleRad + ((endAngleRad - startAngleRad) * i) / steps;
        ring.push(toLngLat(Math.cos(a) * rInner, Math.sin(a) * rInner));
      }
      ring.push(ring[0]);
      return {
        type: 'Feature',
        properties: {
          id,
          name,
          color,
          base: 0,
          height: 0.06,
          isDraft,
          kind,
        },
        geometry: {
          type: 'Polygon',
          coordinates: [ring],
        },
      };
    };

    // 1. Outer concrete curb/apron ring + dark asphalt roadway annulus
    pavementFeatures.push(
      makeAnnulus(
        outerR + 1.6,
        Math.max(1.5, outerR - 0.1),
        '#cbd5e1',
        0,
        0.04,
        'outer_curb'
      )
    );
    pavementFeatures.push(
      makeAnnulus(
        outerR,
        innerR,
        '#1e293b',
        0,
        0.05,
        'asphalt_ring'
      )
    );

    // Inner cobblestone truck apron inside the asphalt ring
    const apronThickness = innerR >= 5.5 ? 1.35 : 0.75;
    const islandR = Math.max(2.2, innerR - apronThickness);
    pavementFeatures.push(
      makeAnnulus(
        innerR + 0.15,
        islandR,
        '#94a3b8',
        0,
        0.07,
        'truck_apron'
      )
    );

    // 2. Crisp pavement edge rings & dashed multi-lane dividers
    markingFeatures.push(
      makeAnnulus(
        outerR - 0.15,
        outerR - 0.45,
        '#f8fafc',
        0,
        0.06,
        'outer_edge_line'
      )
    );
    markingFeatures.push(
      makeAnnulus(
        innerR + 0.42,
        innerR + 0.14,
        '#facc15',
        0,
        0.06,
        'inner_edge_line'
      )
    );

    // Multi-lane circular dashed stripes
    const carriagewayWidth = outerR - innerR;
    if (lanes >= 2 && carriagewayWidth >= 4.5) {
      const dashCount = Math.max(18, Math.round(outerR * 1.4));
      const arcStep = (Math.PI * 2) / dashCount;
      for (let laneIdx = 1; laneIdx < lanes; laneIdx += 1) {
        const laneR = innerR + (carriagewayWidth * laneIdx) / lanes;
        for (let d = 0; d < dashCount; d += 1) {
          const a0 = d * arcStep;
          const a1 = a0 + arcStep * 0.52;
          markingFeatures.push(
            makeArcDash(
              laneR - 0.12,
              laneR + 0.12,
              a0,
              a1,
              '#f8fafc',
              'lane_dash'
            )
          );
        }
      }
    }

    // 4 Counter-clockwise circulating direction arrows on the asphalt
    const arrowMidR = innerR + carriagewayWidth * 0.5;
    const arrowHalfSpan = Math.min(1.1, carriagewayWidth * 0.22);
    for (let q = 0; q < 4; q += 1) {
      const a = (q * Math.PI) / 2 + Math.PI / 4;
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);
      // Tangent direction for counter-clockwise traffic: (-sinA, cosA)
      const tx = -sinA;
      const ty = cosA;
      const rx = cosA;
      const ry = sinA;
      const cx = cosA * arrowMidR;
      const cy = sinA * arrowMidR;
      const pts: [number, number][] = [
        toLngLat(cx + tx * 1.6, cy + ty * 1.6),
        toLngLat(cx - tx * 0.3 + rx * arrowHalfSpan, cy - ty * 0.3 + ry * arrowHalfSpan),
        toLngLat(cx - tx * 0.3 + rx * (arrowHalfSpan * 0.36), cy - ty * 0.3 + ry * (arrowHalfSpan * 0.36)),
        toLngLat(cx - tx * 1.5 + rx * (arrowHalfSpan * 0.36), cy - ty * 1.5 + ry * (arrowHalfSpan * 0.36)),
        toLngLat(cx - tx * 1.5 - rx * (arrowHalfSpan * 0.36), cy - ty * 1.5 - ry * (arrowHalfSpan * 0.36)),
        toLngLat(cx - tx * 0.3 - rx * (arrowHalfSpan * 0.36), cy - ty * 0.3 - ry * (arrowHalfSpan * 0.36)),
        toLngLat(cx - tx * 0.3 - rx * arrowHalfSpan, cy - ty * 0.3 - ry * arrowHalfSpan),
      ];
      pts.push(pts[0]);
      markingFeatures.push({
        type: 'Feature',
        properties: {
          id,
          name,
          color: '#f8fafc',
          base: 0,
          height: 0.06,
          isDraft,
          kind: 'circulating_arrow',
        },
        geometry: {
          type: 'Polygon',
          coordinates: [pts],
        },
      });
    }

    // 3. 3D Central Island (curb wall, raised green lawn, flowerbed & central monument/trees)
    extrusionFeatures.push(
      makeDisc(islandR, '#e2e8f0', 0, 0.45, 'island_curb', 36)
    );
    const lawnR = Math.max(1.8, islandR - 0.45);
    extrusionFeatures.push(
      makeDisc(lawnR, '#16a34a', 0.45, 0.78, 'island_lawn', 36)
    );

    // Decorative flower ring & inner landscaped terrace
    const flowerOuterR = Math.max(1.2, lawnR * 0.62);
    extrusionFeatures.push(
      makeDisc(flowerOuterR, '#f59e0b', 0.78, 1.02, 'flower_ring', 28)
    );
    const innerTerraceR = Math.max(0.85, flowerOuterR * 0.68);
    extrusionFeatures.push(
      makeDisc(innerTerraceR, '#22c55e', 1.02, 1.24, 'inner_terrace', 24)
    );

    // Central 3D landmark monument / sculpture pedestal + glowing crown
    const pedestalR = Math.max(0.55, Math.min(1.5, islandR * 0.22));
    extrusionFeatures.push(
      makeDisc(pedestalR, '#cbd5e1', 1.24, 2.35, 'monument_base', 16)
    );
    extrusionFeatures.push(
      makeDisc(
        pedestalR * 0.68,
        isDraft ? '#f59e0b' : '#0284c7',
        2.35,
        3.85,
        'monument_column',
        16
      )
    );
    extrusionFeatures.push(
      makeDisc(
        pedestalR * 0.38,
        '#fef08a',
        3.85,
        4.65,
        'monument_crown',
        12
      )
    );

    // 4 stylized 3D perimeter trees/shrubs when island radius allows
    if (lawnR >= 4.2) {
      const treeRingR = lawnR * 0.78;
      const trunkR = 0.24;
      const canopyR = Math.min(1.15, lawnR * 0.19);
      for (let t = 0; t < 4; t += 1) {
        const a = (t * Math.PI) / 2;
        const tx = Math.cos(a) * treeRingR;
        const ty = Math.sin(a) * treeRingR;
        extrusionFeatures.push(
          makeDisc(trunkR, '#78350f', 0.78, 1.85, 'tree_trunk', 10, tx, ty)
        );
        extrusionFeatures.push(
          makeDisc(canopyR, '#15803d', 1.85, 3.25, 'tree_canopy', 14, tx, ty)
        );
      }
    }

    // 4. Label
    labelFeatures.push({
      type: 'Feature',
      properties: {
        id,
        labelText: `🔄 ${name} · Ø ${Math.round(outerR * 2)} m`,
        isDraft,
      },
      geometry: {
        type: 'Point',
        coordinates: [center.lng, center.lat],
      },
    });
  };

  if (draftRoundabout?.coords) {
    appendRoundabout({
      id: '__draft_roundabout__',
      name: draftRoundabout.name.trim() || 'Rotatória',
      center: draftRoundabout.coords,
      outerRadiusMeters: draftRoundabout.outerRadiusMeters,
      innerRadiusMeters: draftRoundabout.innerRadiusMeters,
      lanesCount: draftRoundabout.lanesCount,
      isDraft: 1,
    });
  }

  for (const rb of roundabouts) {
    appendRoundabout({
      id: rb.id,
      name: rb.name,
      center: rb.coordinates,
      outerRadiusMeters: rb.outerRadiusMeters,
      innerRadiusMeters: rb.innerRadiusMeters,
      lanesCount: rb.lanesCount,
      isDraft: 0,
    });
  }

  return {
    pavementGeoJson: {type: 'FeatureCollection', features: pavementFeatures},
    markingsGeoJson: {type: 'FeatureCollection', features: markingFeatures},
    extrusionsGeoJson: {
      type: 'FeatureCollection',
      features: extrusionFeatures,
    },
    labelsGeoJson: {type: 'FeatureCollection', features: labelFeatures},
  };
}
