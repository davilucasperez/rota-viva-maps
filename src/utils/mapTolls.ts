import {Coordinates, MapTollItem} from '../types/gps';

export const DEFAULT_TOLL_WIDTH_METERS = 24;
export const DEFAULT_TOLL_LANES = 4;
export const DEFAULT_TOLL_FEE_BRL = 9.5;

export function formatTollFeeBrl(feeAmount: number): string {
  const safe = Number.isFinite(feeAmount) ? Math.max(0, feeAmount) : 0;
  if (safe === 0) return 'Isento';
  return `R$ ${safe.toFixed(2).replace('.', ',')}`;
}

interface TollPolygonFeature {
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

interface TollLabelFeature {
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

export function buildTollsGeoJson(
  tolls: MapTollItem[],
  draftToll?: {
    coords: Coordinates | null;
    name: string;
    bearingDeg: number;
    widthMeters: number;
    lanesCount: number;
    feeAmount: number;
  } | null
): {
  apronGeoJson: {type: 'FeatureCollection'; features: TollPolygonFeature[]};
  markingsGeoJson: {type: 'FeatureCollection'; features: TollPolygonFeature[]};
  extrusionsGeoJson: {
    type: 'FeatureCollection';
    features: TollPolygonFeature[];
  };
  labelsGeoJson: {type: 'FeatureCollection'; features: TollLabelFeature[]};
} {
  const apronFeatures: TollPolygonFeature[] = [];
  const markingFeatures: TollPolygonFeature[] = [];
  const extrusionFeatures: TollPolygonFeature[] = [];
  const labelFeatures: TollLabelFeature[] = [];

  const appendToll = ({
    id,
    name,
    center,
    bearingDeg,
    widthMeters,
    lanesCount,
    feeAmount,
    isDraft,
  }: {
    id: string;
    name: string;
    center: Coordinates;
    bearingDeg: number;
    widthMeters: number;
    lanesCount: number;
    feeAmount: number;
    isDraft: number;
  }) => {
    const safeWidth = Math.max(10, Math.min(58, Number(widthMeters) || 24));
    const safeLanes = Math.max(1, Math.min(8, Math.round(lanesCount) || 4));
    const halfW = safeWidth / 2;

    const theta = (bearingDeg * Math.PI) / 180;
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);
    const latDegPerMeter = 1 / 111320;
    const lngDegPerMeter =
      1 / (111320 * Math.max(0.2, Math.cos((center.lat * Math.PI) / 180)));

    const toLngLat = (along: number, across: number): [number, number] => {
      const eastMeters = along * sinT + across * cosT;
      const northMeters = along * cosT - across * sinT;
      return [
        center.lng + eastMeters * lngDegPerMeter,
        center.lat + northMeters * latDegPerMeter,
      ];
    };

    const makePoly = (
      pts: [number, number][],
      color: string,
      base: number,
      height: number,
      kind?: string
    ): TollPolygonFeature => {
      const ring = pts.map(([a, c]) => toLngLat(a, c));
      ring.push(ring[0]);
      return {
        type: 'Feature',
        properties: {
          id,
          name,
          color,
          base,
          height,
          isDraft,
          ...(kind ? {kind} : {}),
        },
        geometry: {
          type: 'Polygon',
          coordinates: [ring],
        },
      };
    };

    const makeBox = (
      aMin: number,
      aMax: number,
      cMin: number,
      cMax: number,
      color: string,
      base: number,
      height: number,
      kind?: string
    ) =>
      makePoly(
        [
          [aMin, cMin],
          [aMax, cMin],
          [aMax, cMax],
          [aMin, cMax],
        ],
        color,
        base,
        height,
        kind
      );

    // 1. Flared asphalt plaza apron & approach tapers
    const neckHalfW = Math.min(halfW, Math.max(4.6, halfW * 0.46));
    apronFeatures.push(
      makePoly(
        [
          [-26, -neckHalfW],
          [-12, -halfW - 1.2],
          [12, -halfW - 1.2],
          [26, -neckHalfW],
          [26, neckHalfW],
          [12, halfW + 1.2],
          [-12, halfW + 1.2],
          [-26, neckHalfW],
        ],
        '#1e293b',
        0,
        0.04,
        'apron'
      )
    );
    // Outer plaza curb edge lines
    markingFeatures.push(
      makePoly(
        [
          [-26, -neckHalfW],
          [-12, -halfW - 1.2],
          [12, -halfW - 1.2],
          [26, -neckHalfW],
          [26, -neckHalfW + 0.4],
          [12, -halfW - 0.75],
          [-12, -halfW - 0.75],
          [-26, -neckHalfW + 0.4],
        ],
        '#cbd5e1',
        0,
        0.06,
        'curb'
      )
    );
    markingFeatures.push(
      makePoly(
        [
          [-26, neckHalfW],
          [-12, halfW + 1.2],
          [12, halfW + 1.2],
          [26, neckHalfW],
          [26, neckHalfW - 0.4],
          [12, halfW + 0.75],
          [-12, halfW + 0.75],
          [-26, neckHalfW - 0.4],
        ],
        '#cbd5e1',
        0,
        0.06,
        'curb'
      )
    );

    // 2. Islands, toll booths, barrier arms & approach lane markings
    const laneSpan = safeWidth / safeLanes;
    for (let i = 0; i <= safeLanes; i += 1) {
      const cCenter = -halfW + i * laneSpan;
      const isOuter = i === 0 || i === safeLanes;
      const islandHalfW = isOuter ? 0.65 : Math.min(0.75, laneSpan * 0.14);

      // Concrete island platform
      extrusionFeatures.push(
        makeBox(
          -7.4,
          7.4,
          cCenter - islandHalfW,
          cCenter + islandHalfW,
          '#cbd5e1',
          0,
          0.46,
          'island'
        )
      );

      // Front and rear high-visibility yellow crash attenuators
      extrusionFeatures.push(
        makeBox(
          7.4,
          9.0,
          cCenter - islandHalfW * 0.85,
          cCenter + islandHalfW * 0.85,
          '#facc15',
          0.04,
          0.84,
          'bumper'
        )
      );
      extrusionFeatures.push(
        makeBox(
          -9.0,
          -7.4,
          cCenter - islandHalfW * 0.85,
          cCenter + islandHalfW * 0.85,
          '#facc15',
          0.04,
          0.84,
          'bumper'
        )
      );

      // Approach dashed yellow/white guide stripes
      for (const aDash of [-19, -14.5, 11.5, 16]) {
        markingFeatures.push(
          makeBox(
            aDash,
            aDash + 2.8,
            cCenter - 0.14,
            cCenter + 0.14,
            i === 0 || i === 1 ? '#10b981' : '#facc15',
            0,
            0.06,
            'lane_guide'
          )
        );
      }

      // Toll Booth Cabin (for inner islands, or outer control kiosk)
      const boothHalfW = isOuter ? 0.55 : Math.min(0.66, islandHalfW * 0.92);
      extrusionFeatures.push(
        makeBox(
          -2.4,
          2.4,
          cCenter - boothHalfW,
          cCenter + boothHalfW,
          '#f8fafc',
          0.46,
          1.45,
          'booth_lower'
        )
      );
      extrusionFeatures.push(
        makeBox(
          -2.3,
          2.3,
          cCenter - boothHalfW * 0.95,
          cCenter + boothHalfW * 0.95,
          '#0f172a',
          1.45,
          2.4,
          'booth_glass'
        )
      );
      extrusionFeatures.push(
        makeBox(
          -2.6,
          2.6,
          cCenter - boothHalfW * 1.08,
          cCenter + boothHalfW * 1.08,
          i === 0 ? '#10b981' : '#0284c7',
          2.4,
          2.75,
          'booth_cap'
        )
      );

      // Structural canopy columns
      extrusionFeatures.push(
        makeBox(
          -0.45,
          0.45,
          cCenter - boothHalfW * 0.65,
          cCenter + boothHalfW * 0.65,
          '#475569',
          2.75,
          4.5,
          'pillar'
        )
      );

      // Per-lane stop bar & boom gate (cancela)
      if (i < safeLanes) {
        const laneCenter = cCenter + laneSpan / 2;
        const laneHalf = laneSpan / 2 - islandHalfW - 0.12;
        const isExpressTagLane = i === 0;

        // Pavement stop bar & green express lane badge
        markingFeatures.push(
          makeBox(
            2.1,
            2.7,
            laneCenter - laneHalf,
            laneCenter + laneHalf,
            isExpressTagLane ? '#10b981' : '#ffffff',
            0,
            0.06,
            'stop_bar'
          )
        );
        if (isExpressTagLane) {
          markingFeatures.push(
            makeBox(
              -7.5,
              -2.5,
              laneCenter - laneHalf * 0.55,
              laneCenter + laneHalf * 0.55,
              '#10b981',
              0,
              0.06,
              'tag_pad'
            )
          );
        }

        // Barrier gate arm (leftmost Express lane has green sensor bar; other lanes have red/white cancela)
        const armMid = laneCenter;
        if (isExpressTagLane) {
          extrusionFeatures.push(
            makeBox(
              2.3,
              2.55,
              laneCenter - laneHalf,
              laneCenter - laneHalf + 0.5,
              '#10b981',
              0.85,
              2.15,
              'gate_open'
            )
          );
        } else {
          extrusionFeatures.push(
            makeBox(
              2.25,
              2.5,
              laneCenter - laneHalf,
              armMid,
              '#ef4444',
              1.05,
              1.28,
              'gate_red'
            )
          );
          extrusionFeatures.push(
            makeBox(
              2.25,
              2.5,
              armMid,
              laneCenter + laneHalf,
              '#ffffff',
              1.05,
              1.28,
              'gate_white'
            )
          );
        }
      }
    }

    // 3. Grand Overhead Toll Plaza Canopy Roof
    extrusionFeatures.push(
      makeBox(
        -4.3,
        4.3,
        -halfW - 1.1,
        halfW + 1.1,
        '#0f172a',
        4.5,
        5.05,
        'canopy_frame'
      )
    );
    extrusionFeatures.push(
      makeBox(
        -4.55,
        4.55,
        -halfW - 1.35,
        halfW + 1.35,
        isDraft ? '#f59e0b' : '#0284c7',
        5.05,
        5.75,
        'canopy_fascia'
      )
    );
    extrusionFeatures.push(
      makeBox(
        -4.0,
        4.0,
        -halfW - 0.85,
        halfW + 0.85,
        '#f8fafc',
        5.75,
        6.18,
        'canopy_roof'
      )
    );
    // Express TAG ("Sem Parar") green light panel over first lane
    const firstLaneCenter = -halfW + laneSpan / 2;
    extrusionFeatures.push(
      makeBox(
        -4.68,
        4.68,
        firstLaneCenter - laneSpan * 0.38,
        firstLaneCenter + laneSpan * 0.38,
        '#10b981',
        5.12,
        5.92,
        'tag_sign'
      )
    );

    // 4. Label
    labelFeatures.push({
      type: 'Feature',
      properties: {
        id,
        labelText: `🛂 ${name} · ${formatTollFeeBrl(feeAmount)}`,
        isDraft,
      },
      geometry: {
        type: 'Point',
        coordinates: [center.lng, center.lat],
      },
    });
  };

  if (draftToll?.coords) {
    appendToll({
      id: '__draft_toll__',
      name: draftToll.name.trim() || 'Praça de Pedágio',
      center: draftToll.coords,
      bearingDeg: draftToll.bearingDeg,
      widthMeters: draftToll.widthMeters,
      lanesCount: draftToll.lanesCount,
      feeAmount: draftToll.feeAmount,
      isDraft: 1,
    });
  }

  for (const toll of tolls) {
    appendToll({
      id: toll.id,
      name: toll.name,
      center: toll.coordinates,
      bearingDeg: toll.bearingDeg,
      widthMeters: toll.widthMeters,
      lanesCount: toll.lanesCount,
      feeAmount: toll.feeAmount,
      isDraft: 0,
    });
  }

  return {
    apronGeoJson: {type: 'FeatureCollection', features: apronFeatures},
    markingsGeoJson: {type: 'FeatureCollection', features: markingFeatures},
    extrusionsGeoJson: {type: 'FeatureCollection', features: extrusionFeatures},
    labelsGeoJson: {type: 'FeatureCollection', features: labelFeatures},
  };
}
