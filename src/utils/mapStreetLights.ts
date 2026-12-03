import {Coordinates, MapStreetLightItem, StreetLightStyleType} from '../types/gps';

export const STREET_LIGHT_STYLE_TYPES: StreetLightStyleType[] = [
  'single',
  'double',
  'modern_led',
];

export const STREET_LIGHT_STYLE_META: Record<
  StreetLightStyleType,
  {
    label: string;
    emoji: string;
    color: string;
    defaultHeight: number;
  }
> = {
  single: {
    label: 'Poste Simples',
    emoji: '💡',
    color: '#f59e0b',
    defaultHeight: 8,
  },
  double: {
    label: 'Poste Duplo',
    emoji: '🔆',
    color: '#eab308',
    defaultHeight: 10,
  },
  modern_led: {
    label: 'LED Moderno',
    emoji: '🌆',
    color: '#38bdf8',
    defaultHeight: 9,
  },
};

export const DEFAULT_STREET_LIGHT_HEIGHT_METERS = 8;

export function clampStreetLightHeight(heightMeters: number): number {
  if (!Number.isFinite(Number(heightMeters))) {
    return DEFAULT_STREET_LIGHT_HEIGHT_METERS;
  }
  return Math.max(5, Math.min(18, Math.round(Number(heightMeters))));
}

interface LightPolygonFeature {
  type: 'Feature';
  properties: {
    id: string;
    name: string;
    color: string;
    base: number;
    height: number;
    opacity: number;
    isDraft: number;
    kind?: string;
  };
  geometry: {
    type: 'Polygon';
    coordinates: [number, number][][];
  };
}

interface LightLabelFeature {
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

export function buildStreetLightsGeoJson(
  lights: MapStreetLightItem[],
  draftLight?: {
    coords: Coordinates | null;
    name: string;
    lightStyle: StreetLightStyleType;
    bearingDeg: number;
    heightMeters: number;
  } | null,
  darkMode = false
): {
  baseGeoJson: {type: 'FeatureCollection'; features: LightPolygonFeature[]};
  glowGeoJson: {type: 'FeatureCollection'; features: LightPolygonFeature[]};
  extrusionsGeoJson: {
    type: 'FeatureCollection';
    features: LightPolygonFeature[];
  };
  labelsGeoJson: {type: 'FeatureCollection'; features: LightLabelFeature[]};
} {
  const baseFeatures: LightPolygonFeature[] = [];
  const glowFeatures: LightPolygonFeature[] = [];
  const extrusionFeatures: LightPolygonFeature[] = [];
  const labelFeatures: LightLabelFeature[] = [];

  const appendLight = ({
    id,
    name,
    lightStyle,
    center,
    bearingDeg,
    heightMeters,
    isDraft,
  }: {
    id: string;
    name: string;
    lightStyle: StreetLightStyleType;
    center: Coordinates;
    bearingDeg: number;
    heightMeters: number;
    isDraft: number;
  }) => {
    const H = clampStreetLightHeight(heightMeters);
    const theta = (bearingDeg * Math.PI) / 180;
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);
    const latDegPerMeter = 1 / 111320;
    const lngDegPerMeter =
      1 / (111320 * Math.max(0.2, Math.cos((center.lat * Math.PI) / 180)));

    const toLngLat = (along: number, across: number): [number, number] => {
      // along = road tangent, across = perpendicular cantilever reach into roadway
      const eastMeters = along * sinT + across * cosT;
      const northMeters = along * cosT - across * sinT;
      return [
        center.lng + eastMeters * lngDegPerMeter,
        center.lat + northMeters * latDegPerMeter,
      ];
    };

    const makeCircle = (
      cx: number,
      cy: number,
      radius: number,
      color: string,
      base: number,
      height: number,
      opacity: number,
      steps = 14,
      kind?: string
    ): LightPolygonFeature => {
      const ring: [number, number][] = [];
      for (let i = 0; i < steps; i++) {
        const ang = (i / steps) * Math.PI * 2;
        ring.push(
          toLngLat(cx + Math.cos(ang) * radius, cy + Math.sin(ang) * radius)
        );
      }
      ring.push(ring[0]);
      return {
        type: 'Feature',
        properties: {
          id,
          name,
          color,
          base: Math.max(0, Number(base.toFixed(2))),
          height: Math.max(0.05, Number(height.toFixed(2))),
          opacity,
          isDraft,
          kind,
        },
        geometry: {
          type: 'Polygon',
          coordinates: [ring],
        },
      };
    };

    const makeBox = (
      a0: number,
      a1: number,
      c0: number,
      c1: number,
      color: string,
      base: number,
      height: number,
      opacity = 0.97,
      kind?: string
    ): LightPolygonFeature => {
      const ring: [number, number][] = [
        toLngLat(a0, c0),
        toLngLat(a1, c0),
        toLngLat(a1, c1),
        toLngLat(a0, c1),
      ];
      ring.push(ring[0]);
      return {
        type: 'Feature',
        properties: {
          id,
          name,
          color,
          base: Math.max(0, Number(base.toFixed(2))),
          height: Math.max(0.05, Number(height.toFixed(2))),
          opacity,
          isDraft,
          kind,
        },
        geometry: {
          type: 'Polygon',
          coordinates: [ring],
        },
      };
    };

    // 1. Concrete foundation pad around pole
    baseFeatures.push(
      makeCircle(0, 0, 0.72, darkMode ? '#475569' : '#94a3b8', 0, 0.1, 0.92, 12, 'pad')
    );

    const poleBaseColor =
      lightStyle === 'modern_led'
        ? darkMode
          ? '#475569'
          : '#334155'
        : darkMode
          ? '#64748b'
          : '#475569';
    const poleShaftColor =
      lightStyle === 'modern_led'
        ? darkMode
          ? '#94a3b8'
          : '#475569'
        : darkMode
          ? '#cbd5e1'
          : '#64748b';
    const hoodColor =
      lightStyle === 'modern_led'
        ? '#1e293b'
        : darkMode
          ? '#64748b'
          : '#475569';

    // Pedestal collar + tapered 3D pole shaft
    extrusionFeatures.push(
      makeCircle(0, 0, 0.34, poleBaseColor, 0, 0.65, 0.98, 10, 'plinth'),
      makeCircle(0, 0, 0.2, poleShaftColor, 0.65, H * 0.55, 0.98, 10, 'shaft_lower'),
      makeCircle(0, 0, 0.14, poleShaftColor, H * 0.55, H, 0.98, 10, 'shaft_upper')
    );

    // Cantilever arm(s) & luminaire heads
    const armDirs = lightStyle === 'double' ? [-1, 1] : [1];
    const armReach = lightStyle === 'modern_led' ? 2.1 : 2.55;

    for (const dir of armDirs) {
      const tipC = dir * armReach;
      const headC = dir * (armReach + 0.32);

      // Sloped 2-segment cantilever bracket
      extrusionFeatures.push(
        makeBox(
          -0.09,
          0.09,
          Math.min(0, tipC * 0.55),
          Math.max(0, tipC * 0.55),
          poleShaftColor,
          H - 0.55,
          H - 0.25,
          0.98,
          'arm_inner'
        ),
        makeBox(
          -0.08,
          0.08,
          Math.min(tipC * 0.5, tipC),
          Math.max(tipC * 0.5, tipC),
          poleShaftColor,
          H - 0.25,
          H + 0.08,
          0.98,
          'arm_outer'
        ),
        // Luminaire cobra/LED housing hood
        makeBox(
          -0.28,
          0.28,
          Math.min(tipC - 0.1, headC + dir * 0.35),
          Math.max(tipC - 0.1, headC + dir * 0.35),
          hoodColor,
          H - 0.08,
          H + 0.28,
          0.98,
          'luminaire_hood'
        ),
        // Bulb / LED panel lens underneath hood: glows warm gold at night!
        makeBox(
          -0.22,
          0.22,
          Math.min(tipC, headC + dir * 0.24),
          Math.max(tipC, headC + dir * 0.24),
          darkMode
            ? lightStyle === 'modern_led'
              ? '#fef9c3'
              : '#fde047'
            : '#e2e8f0',
          H - 0.32,
          H - 0.06,
          0.99,
          'luminaire_bulb'
        )
      );

      if (darkMode) {
        // Subtle 3D halo corona right beneath the glowing bulb at night
        extrusionFeatures.push(
          makeCircle(
            0,
            headC,
            0.78,
            lightStyle === 'modern_led' ? '#fef08a' : '#fbbf24',
            H - 0.55,
            H - 0.15,
            0.55,
            10,
            'bulb_halo_3d'
          )
        );

        // Multi-ring radial ground light pool illuminating the asphalt/sidewalk below!
        const outerRadius = H * 1.9;
        const midRadius = H * 1.2;
        const innerRadius = H * 0.68;
        const coreRadius = H * 0.28;

        const isLed = lightStyle === 'modern_led';
        glowFeatures.push(
          makeCircle(
            0,
            headC,
            outerRadius,
            isLed ? '#fde68a' : '#f59e0b',
            0,
            0.05,
            0.13,
            18,
            'light_pool_outer'
          ),
          makeCircle(
            0,
            headC,
            midRadius,
            isLed ? '#fef08a' : '#fbbf24',
            0,
            0.05,
            0.2,
            16,
            'light_pool_mid'
          ),
          makeCircle(
            0,
            headC,
            innerRadius,
            isLed ? '#fef9c3' : '#fde047',
            0,
            0.05,
            0.27,
            14,
            'light_pool_inner'
          ),
          makeCircle(
            0,
            headC,
            coreRadius,
            '#ffffff',
            0,
            0.05,
            0.26,
            12,
            'light_pool_core'
          )
        );
      }
    }

    const meta =
      STREET_LIGHT_STYLE_META[lightStyle] ?? STREET_LIGHT_STYLE_META.single;
    labelFeatures.push({
      type: 'Feature',
      properties: {
        id,
        labelText:
          isDraft === 1
            ? `${meta.emoji} ${name || meta.label} (${H}m)`
            : `${meta.emoji} ${name}`,
        isDraft,
      },
      geometry: {
        type: 'Point',
        coordinates: [center.lng, center.lat],
      },
    });
  };

  for (const light of lights) {
    appendLight({
      id: light.id,
      name: light.name,
      lightStyle: light.lightStyle,
      center: light.coordinates,
      bearingDeg: light.bearingDeg,
      heightMeters: light.heightMeters,
      isDraft: 0,
    });
  }

  if (draftLight?.coords) {
    appendLight({
      id: '__draft_streetlight__',
      name:
        draftLight.name.trim() ||
        STREET_LIGHT_STYLE_META[draftLight.lightStyle]?.label ||
        'Poste de Luz',
      lightStyle: draftLight.lightStyle,
      center: draftLight.coords,
      bearingDeg: draftLight.bearingDeg,
      heightMeters: draftLight.heightMeters,
      isDraft: 1,
    });
  }

  return {
    baseGeoJson: {type: 'FeatureCollection', features: baseFeatures},
    glowGeoJson: {type: 'FeatureCollection', features: glowFeatures},
    extrusionsGeoJson: {
      type: 'FeatureCollection',
      features: extrusionFeatures,
    },
    labelsGeoJson: {type: 'FeatureCollection', features: labelFeatures},
  };
}
