import {BridgeStyleType, Coordinates, MapBridgeItem} from '../types/gps';

export const BRIDGE_STYLE_TYPES: BridgeStyleType[] = [
  'cable_stayed',
  'arch',
  'girder',
];

export const BRIDGE_STYLE_META: Record<
  BridgeStyleType,
  {
    label: string;
    emoji: string;
    color: string;
    defaultLength: number;
    defaultWidth: number;
    defaultClearance: number;
  }
> = {
  cable_stayed: {
    label: 'Estaiada',
    emoji: '🌉',
    color: '#0284c7',
    defaultLength: 120,
    defaultWidth: 18,
    defaultClearance: 14,
  },
  arch: {
    label: 'Ponte em Arco',
    emoji: '🏛️',
    color: '#b45309',
    defaultLength: 105,
    defaultWidth: 16,
    defaultClearance: 13,
  },
  girder: {
    label: 'Viaduto / Viga',
    emoji: '🛣️',
    color: '#475569',
    defaultLength: 90,
    defaultWidth: 16,
    defaultClearance: 10,
  },
};

export const DEFAULT_BRIDGE_LENGTH_METERS = 120;
export const DEFAULT_BRIDGE_WIDTH_METERS = 18;
export const DEFAULT_BRIDGE_CLEARANCE_METERS = 14;

export function clampBridgeDimensions(
  lengthMeters: number,
  widthMeters: number,
  clearanceMeters: number
): {
  lengthMeters: number;
  widthMeters: number;
  clearanceMeters: number;
} {
  const safeLength = Number.isFinite(Number(lengthMeters))
    ? Math.max(20, Math.min(240, Math.round(Number(lengthMeters))))
    : DEFAULT_BRIDGE_LENGTH_METERS;
  const safeWidth = Number.isFinite(Number(widthMeters))
    ? Math.max(8, Math.min(40, Math.round(Number(widthMeters))))
    : DEFAULT_BRIDGE_WIDTH_METERS;
  const safeClearance = Number.isFinite(Number(clearanceMeters))
    ? Math.max(4, Math.min(32, Math.round(Number(clearanceMeters))))
    : DEFAULT_BRIDGE_CLEARANCE_METERS;
  return {
    lengthMeters: safeLength,
    widthMeters: safeWidth,
    clearanceMeters: safeClearance,
  };
}

interface BridgePolygonFeature {
  type: 'Feature';
  properties: {
    id: string;
    name: string;
    color: string;
    base: number;
    height: number;
    isDraft: number;
    opacity?: number;
    kind?: string;
  };
  geometry: {
    type: 'Polygon';
    coordinates: [number, number][][];
  };
}

interface BridgeLabelFeature {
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

export function buildBridgesGeoJson(
  bridges: MapBridgeItem[],
  draftBridge?: {
    coords: Coordinates | null;
    name: string;
    bridgeType: BridgeStyleType;
    bearingDeg: number;
    lengthMeters: number;
    widthMeters: number;
    clearanceMeters: number;
  } | null,
  darkMode = false
): {
  shadowGeoJson: {type: 'FeatureCollection'; features: BridgePolygonFeature[]};
  extrusionsGeoJson: {
    type: 'FeatureCollection';
    features: BridgePolygonFeature[];
  };
  labelsGeoJson: {type: 'FeatureCollection'; features: BridgeLabelFeature[]};
} {
  const shadowFeatures: BridgePolygonFeature[] = [];
  const extrusionFeatures: BridgePolygonFeature[] = [];
  const labelFeatures: BridgeLabelFeature[] = [];

  const appendBridge = ({
    id,
    name,
    bridgeType,
    center,
    bearingDeg,
    lengthMeters,
    widthMeters,
    clearanceMeters,
    isDraft,
  }: {
    id: string;
    name: string;
    bridgeType: BridgeStyleType;
    center: Coordinates;
    bearingDeg: number;
    lengthMeters: number;
    widthMeters: number;
    clearanceMeters: number;
    isDraft: number;
  }) => {
    const dims = clampBridgeDimensions(
      lengthMeters,
      widthMeters,
      clearanceMeters
    );
    const L = dims.lengthMeters;
    const W = dims.widthMeters;
    const H = dims.clearanceMeters;
    const halfL = L / 2;
    const halfW = W / 2;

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
      opacity = 0.97,
      kind?: string
    ): BridgePolygonFeature => {
      const ring = pts.map(([a, c]) => toLngLat(a, c));
      ring.push(ring[0]);
      return {
        type: 'Feature',
        properties: {
          id,
          name,
          color,
          base: Math.max(0, Number(base.toFixed(2))),
          height: Math.max(0.05, Number(height.toFixed(2))),
          isDraft,
          opacity,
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
    ) =>
      makePoly(
        [
          [a0, c0],
          [a1, c0],
          [a1, c1],
          [a0, c1],
        ],
        color,
        base,
        height,
        opacity,
        kind
      );

    // 1. Soft surface shadow / water reflection footprint
    shadowFeatures.push(
      makeBox(
        -halfL - 2,
        halfL + 2,
        -halfW - 2.5,
        halfW + 2.5,
        darkMode ? '#020617' : '#1e293b',
        0,
        0.1,
        darkMode ? 0.36 : 0.2,
        'bridge_shadow'
      )
    );

    const concreteLight = darkMode ? '#64748b' : '#cbd5e1';
    const concreteMid = darkMode ? '#475569' : '#94a3b8';
    const concreteDark = darkMode ? '#334155' : '#64748b';
    const asphaltColor = darkMode ? '#1e293b' : '#334155';
    const asphaltEdge = darkMode ? '#0f172a' : '#1e293b';
    const sidewalkColor = darkMode ? '#475569' : '#e2e8f0';
    const railColor = darkMode ? '#94a3b8' : '#f1f5f9';
    const yellowLine = '#facc15';
    const whiteLine = '#f8fafc';

    // Span split: central elevated deck (58% of L) + approach ramps at each end (21% each)
    const deckHalf = halfL * 0.58;
    const rampLen = halfL - deckHalf;
    const sidewalkW = Math.max(1.2, Math.min(2.4, W * 0.12));
    const roadHalfW = halfW - sidewalkW;
    const laneCount = W >= 15 ? 4 : 2;
    const deckThickness = Math.min(2.2, Math.max(1.1, H * 0.16));
    const deckBottom = Math.max(1.2, H - deckThickness);

    // 2. Central Elevated Span Deck + Girder Spine
    extrusionFeatures.push(
      makeBox(
        -deckHalf,
        deckHalf,
        -halfW + 0.5,
        halfW - 0.5,
        concreteDark,
        deckBottom,
        H - 0.45,
        0.98,
        'girder_belly'
      )
    );
    // Concrete structural slab
    extrusionFeatures.push(
      makeBox(
        -deckHalf,
        deckHalf,
        -halfW,
        halfW,
        concreteLight,
        H - 0.45,
        H,
        0.98,
        'deck_slab'
      )
    );
    // Sidewalks
    extrusionFeatures.push(
      makeBox(
        -deckHalf,
        deckHalf,
        -halfW,
        -roadHalfW,
        sidewalkColor,
        H,
        H + 0.34,
        0.98,
        'sidewalk_left'
      ),
      makeBox(
        -deckHalf,
        deckHalf,
        roadHalfW,
        halfW,
        sidewalkColor,
        H,
        H + 0.34,
        0.98,
        'sidewalk_right'
      )
    );
    // Asphalt surface on central span
    extrusionFeatures.push(
      makeBox(
        -deckHalf,
        deckHalf,
        -roadHalfW,
        roadHalfW,
        asphaltColor,
        H,
        H + 0.14,
        0.99,
        'deck_asphalt'
      )
    );
    // Shoulder edge lines
    extrusionFeatures.push(
      makeBox(
        -deckHalf + 0.5,
        deckHalf - 0.5,
        -roadHalfW + 0.2,
        -roadHalfW + 0.45,
        whiteLine,
        H + 0.14,
        H + 0.19
      ),
      makeBox(
        -deckHalf + 0.5,
        deckHalf - 0.5,
        roadHalfW - 0.45,
        roadHalfW - 0.2,
        whiteLine,
        H + 0.14,
        H + 0.19
      )
    );
    // Centerline & multi-lane dashes
    const dashStep = 6.5;
    for (let a = -deckHalf + 2; a < deckHalf - 3; a += dashStep) {
      extrusionFeatures.push(
        makeBox(
          a,
          Math.min(deckHalf - 1.5, a + 3.4),
          -0.2,
          0.2,
          yellowLine,
          H + 0.14,
          H + 0.2
        )
      );
      if (laneCount >= 4) {
        const laneOff = roadHalfW * 0.5;
        extrusionFeatures.push(
          makeBox(
            a,
            Math.min(deckHalf - 1.5, a + 3.0),
            -laneOff - 0.12,
            -laneOff + 0.12,
            whiteLine,
            H + 0.14,
            H + 0.19
          ),
          makeBox(
            a,
            Math.min(deckHalf - 1.5, a + 3.0),
            laneOff - 0.12,
            laneOff + 0.12,
            whiteLine,
            H + 0.14,
            H + 0.19
          )
        );
      }
    }

    // Safety Jersey Barriers + Steel Top Guardrails
    extrusionFeatures.push(
      makeBox(
        -deckHalf,
        deckHalf,
        -halfW,
        -halfW + 0.42,
        concreteMid,
        H + 0.34,
        H + 1.05
      ),
      makeBox(
        -deckHalf,
        deckHalf,
        halfW - 0.42,
        halfW,
        concreteMid,
        H + 0.34,
        H + 1.05
      ),
      makeBox(
        -deckHalf,
        deckHalf,
        -halfW + 0.08,
        -halfW + 0.32,
        railColor,
        H + 1.05,
        H + 1.45
      ),
      makeBox(
        -deckHalf,
        deckHalf,
        halfW - 0.32,
        halfW - 0.08,
        railColor,
        H + 1.05,
        H + 1.45
      )
    );

    // 3. Approach Ramps (stepped smoothly from ground 0 up to H on both sides)
    const rampSteps = 6;
    const stepLen = rampLen / rampSteps;
    for (const dir of [-1, 1] as const) {
      // Concrete abutment wall right where ramp meets elevated span
      const abutA0 = dir * deckHalf;
      const abutA1 = dir * (deckHalf + 2.4);
      extrusionFeatures.push(
        makeBox(
          Math.min(abutA0, abutA1),
          Math.max(abutA0, abutA1),
          -halfW - 0.3,
          halfW + 0.3,
          concreteDark,
          0,
          H - 0.1,
          0.98,
          'abutment'
        )
      );

      for (let s = 0; s < rampSteps; s++) {
        const frac = 1 - (s + 0.5) / rampSteps; // high near deck, low at road end
        const stepH = Math.max(0.22, H * frac);
        const startA = dir * (deckHalf + s * stepLen);
        const endA = dir * (deckHalf + (s + 1) * stepLen);
        const aMin = Math.min(startA, endA);
        const aMax = Math.max(startA, endA);

        // Ramp embankment / concrete base
        extrusionFeatures.push(
          makeBox(
            aMin,
            aMax,
            -halfW,
            halfW,
            concreteMid,
            0,
            Math.max(0.1, stepH - 0.18),
            0.97
          ),
          // Sidewalk curbs on ramp
          makeBox(
            aMin,
            aMax,
            -halfW,
            -roadHalfW,
            sidewalkColor,
            Math.max(0, stepH - 0.18),
            stepH + 0.22,
            0.97
          ),
          makeBox(
            aMin,
            aMax,
            roadHalfW,
            halfW,
            sidewalkColor,
            Math.max(0, stepH - 0.18),
            stepH + 0.22,
            0.97
          ),
          // Asphalt step
          makeBox(
            aMin,
            aMax,
            -roadHalfW,
            roadHalfW,
            s === rampSteps - 1 ? asphaltEdge : asphaltColor,
            Math.max(0, stepH - 0.18),
            stepH + 0.1,
            0.98
          ),
          // Ramp guardrail
          makeBox(
            aMin,
            aMax,
            -halfW,
            -halfW + 0.35,
            railColor,
            stepH + 0.22,
            stepH + 0.95,
            0.96
          ),
          makeBox(
            aMin,
            aMax,
            halfW - 0.35,
            halfW,
            railColor,
            stepH + 0.22,
            stepH + 0.95,
            0.96
          ),
          // Center yellow dash on ramp step
          makeBox(
            aMin + stepLen * 0.2,
            aMax - stepLen * 0.2,
            -0.18,
            0.18,
            yellowLine,
            stepH + 0.1,
            stepH + 0.16,
            0.99
          )
        );
      }
    }

    // 4. Submerged Piers & Waterline Footings under the central span
    const pierPositions: number[] =
      bridgeType === 'cable_stayed'
        ? [-deckHalf * 0.56, deckHalf * 0.56]
        : bridgeType === 'arch'
          ? [-deckHalf * 0.72, deckHalf * 0.72]
          : [-deckHalf * 0.6, 0, deckHalf * 0.6];

    const pierColOffsets = [-halfW * 0.55, halfW * 0.55];
    for (const pA of pierPositions) {
      // Cross pier cap under girder
      extrusionFeatures.push(
        makeBox(
          pA - 1.35,
          pA + 1.35,
          -halfW * 0.74,
          halfW * 0.74,
          concreteMid,
          Math.max(0.5, deckBottom - 1.2),
          deckBottom,
          0.98,
          'pier_cap'
        )
      );
      for (const pC of pierColOffsets) {
        // Pier concrete caisson footing in water
        extrusionFeatures.push(
          makeBox(
            pA - 1.9,
            pA + 1.9,
            pC - 1.8,
            pC + 1.8,
            concreteDark,
            0,
            Math.min(1.6, H * 0.25),
            0.98,
            'pier_footing'
          ),
          // Pier shaft
          makeBox(
            pA - 1.1,
            pA + 1.1,
            pC - 1.05,
            pC + 1.05,
            concreteLight,
            0,
            Math.max(0.6, deckBottom - 1.1),
            0.98,
            'pier_column'
          )
        );
        // Night navigation amber beacon on pier base
        if (darkMode) {
          extrusionFeatures.push(
            makeBox(
              pA - 1.95,
              pA - 1.45,
              pC - 0.3,
              pC + 0.3,
              '#fbbf24',
              1.4,
              2.0,
              0.98,
              'pier_nav_light'
            )
          );
        }
      }
    }

    // 5. Bridge Deck Integrated Street Lamps (turn golden-amber at night!)
    const lampSpanStep = Math.max(18, (deckHalf * 2) / 4);
    for (let lA = -deckHalf + 10; lA <= deckHalf - 8; lA += lampSpanStep) {
      for (const side of [-1, 1] as const) {
        const poleC = side * (halfW - 0.65);
        const armTipC = side * (halfW - 2.35);
        extrusionFeatures.push(
          // Pole
          makeBox(
            lA - 0.16,
            lA + 0.16,
            poleC - 0.16,
            poleC + 0.16,
            darkMode ? '#64748b' : '#475569',
            H + 0.34,
            H + 5.1,
            0.98
          ),
          // Arm cantilever over carriageway
          makeBox(
            lA - 0.12,
            lA + 0.12,
            Math.min(poleC, armTipC),
            Math.max(poleC, armTipC),
            darkMode ? '#94a3b8' : '#64748b',
            H + 4.9,
            H + 5.2,
            0.98
          ),
          // Luminaire lamp head
          makeBox(
            lA - 0.38,
            lA + 0.38,
            armTipC - 0.25,
            armTipC + 0.25,
            darkMode ? '#fef08a' : '#e2e8f0',
            H + 4.65,
            H + 5.12,
            0.99,
            'bridge_lamp'
          )
        );
        // Warm glow patch on deck asphalt at night
        if (darkMode) {
          extrusionFeatures.push(
            makeBox(
              lA - 3.6,
              lA + 3.6,
              side === -1 ? -roadHalfW : 0.2,
              side === -1 ? -0.2 : roadHalfW,
              '#fde047',
              H + 0.14,
              H + 0.2,
              0.24,
              'bridge_lamp_pool'
            )
          );
        }
      }
    }

    // 6. Architectural Superstructure by Type
    if (bridgeType === 'cable_stayed') {
      const pylonColor = darkMode ? '#e2e8f0' : '#f8fafc';
      const pylonAccent = darkMode ? '#38bdf8' : '#0284c7';
      const towerExtra = Math.max(20, Math.min(48, L * 0.31));
      const towerTop = H + towerExtra;
      const pylonPositions = [-deckHalf * 0.45, deckHalf * 0.45];

      for (const pyA of pylonPositions) {
        const leftC = -halfW + 0.55;
        const rightC = halfW - 0.55;
        // Two tall vertical/slightly tapered towers straddling deck
        extrusionFeatures.push(
          makeBox(
            pyA - 1.35,
            pyA + 1.35,
            leftC - 0.95,
            leftC + 0.95,
            pylonColor,
            0,
            towerTop,
            0.99,
            'pylon'
          ),
          makeBox(
            pyA - 1.35,
            pyA + 1.35,
            rightC - 0.95,
            rightC + 0.95,
            pylonColor,
            0,
            towerTop,
            0.99,
            'pylon'
          ),
          // Upper H-frame crossbeams
          makeBox(
            pyA - 1.0,
            pyA + 1.0,
            leftC + 0.5,
            rightC - 0.5,
            pylonColor,
            H + towerExtra * 0.62,
            H + towerExtra * 0.72,
            0.99,
            'pylon_beam'
          ),
          makeBox(
            pyA - 1.05,
            pyA + 1.05,
            leftC + 0.5,
            rightC - 0.5,
            pylonAccent,
            towerTop - 2.4,
            towerTop - 0.5,
            0.99,
            'pylon_crown'
          ),
          // Aircraft red warning beacons on pylon tops
          makeBox(
            pyA - 0.45,
            pyA + 0.45,
            leftC - 0.45,
            leftC + 0.45,
            darkMode ? '#ff3b30' : '#ef4444',
            towerTop,
            towerTop + 1.1,
            0.99,
            'aviation_beacon'
          ),
          makeBox(
            pyA - 0.45,
            pyA + 0.45,
            rightC - 0.45,
            rightC + 0.45,
            darkMode ? '#ff3b30' : '#ef4444',
            towerTop,
            towerTop + 1.1,
            0.99,
            'aviation_beacon'
          )
        );

        // Stay Cables radiating from upper pylon to deck edge (stepped diagonal bars)
        const cableColor = darkMode ? '#bae6fd' : '#e2e8f0';
        const cableOffsets = [10, 20, 30];
        const maxCableReach = Math.min(deckHalf * 0.52, L * 0.25);
        for (let cIdx = 0; cIdx < cableOffsets.length; cIdx++) {
          const reach = ((cIdx + 1) / cableOffsets.length) * maxCableReach;
          const anchorTop = towerTop - 3 - cIdx * 3.2;
          const cableSteps = 5;
          for (const sideDir of [-1, 1] as const) {
            for (const cSide of [leftC, rightC]) {
              for (let k = 0; k < cableSteps; k++) {
                const t0 = k / cableSteps;
                const t1 = (k + 1) / cableSteps;
                const segA0 = pyA + sideDir * reach * t0;
                const segA1 = pyA + sideDir * reach * t1;
                const segH1 = anchorTop - (anchorTop - (H + 1.3)) * t0;
                const segH0 = Math.max(
                  H + 1.1,
                  anchorTop - (anchorTop - (H + 1.3)) * t1
                );
                extrusionFeatures.push(
                  makeBox(
                    Math.min(segA0, segA1) - 0.14,
                    Math.max(segA0, segA1) + 0.14,
                    cSide - 0.14,
                    cSide + 0.14,
                    cableColor,
                    Math.max(H + 1.0, segH0 - 0.25),
                    segH1 + 0.15,
                    0.95,
                    'stay_cable'
                  )
                );
              }
            }
          }
        }
      }
    } else if (bridgeType === 'arch') {
      const archColor = darkMode ? '#f59e0b' : '#b45309';
      const archInner = darkMode ? '#fde68a' : '#d97706';
      const suspenderColor = darkMode ? '#cbd5e1' : '#e2e8f0';
      const archHalfSpan = deckHalf * 0.78;
      const archRise = Math.max(13, Math.min(28, L * 0.21));
      const segments = 12;

      for (let i = 0; i < segments; i++) {
        const u0 = -1 + (2 * i) / segments;
        const u1 = -1 + (2 * (i + 1)) / segments;
        const uMid = (u0 + u1) / 2;
        const a0 = u0 * archHalfSpan;
        const a1 = u1 * archHalfSpan;
        // Parabolic arch profile y(u) = H + archRise * (1 - u^2)
        const hCenter = H + archRise * (1 - uMid * uMid);
        const ribThickness = 1.65;

        for (const ribC of [-halfW + 0.55, halfW - 0.55]) {
          extrusionFeatures.push(
            makeBox(
              a0,
              a1,
              ribC - 0.65,
              ribC + 0.65,
              i % 2 === 0 ? archColor : archInner,
              Math.max(H, hCenter - ribThickness * 0.5),
              hCenter + ribThickness * 0.5,
              0.98,
              'arch_rib'
            )
          );
          // Vertical hanger suspender rod from arch down to deck
          if (i > 0 && i < segments && hCenter > H + 2.2) {
            const rodA = a0;
            const rodH = H + archRise * (1 - u0 * u0);
            extrusionFeatures.push(
              makeBox(
                rodA - 0.16,
                rodA + 0.16,
                ribC - 0.16,
                ribC + 0.16,
                suspenderColor,
                H + 1.0,
                Math.max(H + 1.4, rodH - 0.4),
                0.95,
                'arch_suspender'
              )
            );
          }
        }

        // Wind cross-bracing overhead struts on upper central portion of arch
        if (Math.abs(uMid) < 0.65 && i % 2 === 0) {
          extrusionFeatures.push(
            makeBox(
              (a0 + a1) * 0.5 - 0.35,
              (a0 + a1) * 0.5 + 0.35,
              -halfW + 0.9,
              halfW - 0.9,
              archColor,
              hCenter - 0.4,
              hCenter + 0.4,
              0.96,
              'arch_brace'
            )
          );
        }
      }
    } else {
      // 'girder' Viaduct: longitudinal heavy steel girders + overhead highway sign gantry
      const girderColor = darkMode ? '#334155' : '#475569';
      for (const beamC of [-halfW * 0.6, 0, halfW * 0.6]) {
        extrusionFeatures.push(
          makeBox(
            -deckHalf,
            deckHalf,
            beamC - 0.55,
            beamC + 0.55,
            girderColor,
            Math.max(0.4, deckBottom - 0.65),
            deckBottom,
            0.98,
            'viaduct_girder'
          )
        );
      }
      // Overhead Highway Gantry Sign Frame
      const gantryA = -deckHalf * 0.4;
      extrusionFeatures.push(
        makeBox(
          gantryA - 0.35,
          gantryA + 0.35,
          -halfW + 0.3,
          -halfW + 0.85,
          railColor,
          H + 0.34,
          H + 6.4
        ),
        makeBox(
          gantryA - 0.35,
          gantryA + 0.35,
          halfW - 0.85,
          halfW - 0.3,
          railColor,
          H + 0.34,
          H + 6.4
        ),
        makeBox(
          gantryA - 0.3,
          gantryA + 0.3,
          -halfW + 0.5,
          halfW - 0.5,
          railColor,
          H + 5.7,
          H + 6.3
        ),
        makeBox(
          gantryA - 0.25,
          gantryA + 0.25,
          -halfW * 0.58,
          halfW * 0.58,
          '#15803d',
          H + 4.9,
          H + 6.4,
          0.98,
          'gantry_sign'
        )
      );
    }

    // 7. Label anchor
    const meta = BRIDGE_STYLE_META[bridgeType] ?? BRIDGE_STYLE_META.cable_stayed;
    labelFeatures.push({
      type: 'Feature',
      properties: {
        id,
        labelText:
          isDraft === 1
            ? `${meta.emoji} ${name || meta.label} (${L}m · alt ${H}m)`
            : `${meta.emoji} ${name}`,
        isDraft,
      },
      geometry: {
        type: 'Point',
        coordinates: [center.lng, center.lat],
      },
    });
  };

  for (const bridge of bridges) {
    appendBridge({
      id: bridge.id,
      name: bridge.name,
      bridgeType: bridge.bridgeType,
      center: bridge.coordinates,
      bearingDeg: bridge.bearingDeg,
      lengthMeters: bridge.lengthMeters,
      widthMeters: bridge.widthMeters,
      clearanceMeters: bridge.clearanceMeters,
      isDraft: 0,
    });
  }

  if (draftBridge?.coords) {
    appendBridge({
      id: '__draft_bridge__',
      name:
        draftBridge.name.trim() ||
        BRIDGE_STYLE_META[draftBridge.bridgeType]?.label ||
        'Ponte 3D',
      bridgeType: draftBridge.bridgeType,
      center: draftBridge.coords,
      bearingDeg: draftBridge.bearingDeg,
      lengthMeters: draftBridge.lengthMeters,
      widthMeters: draftBridge.widthMeters,
      clearanceMeters: draftBridge.clearanceMeters,
      isDraft: 1,
    });
  }

  return {
    shadowGeoJson: {type: 'FeatureCollection', features: shadowFeatures},
    extrusionsGeoJson: {
      type: 'FeatureCollection',
      features: extrusionFeatures,
    },
    labelsGeoJson: {type: 'FeatureCollection', features: labelFeatures},
  };
}
