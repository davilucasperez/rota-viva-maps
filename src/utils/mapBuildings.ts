import {
  BuildingStyleType,
  Coordinates,
  MapBuildingItem,
} from '../types/gps';

export interface BuildingStyleMeta {
  label: string;
  emoji: string;
  defaultColor: string;
  badgeClass: string;
  defaultWidthMeters: number;
  defaultDepthMeters: number;
  defaultHeightMeters: number;
  placeholder: string;
}

export const BUILDING_STYLE_TYPES: BuildingStyleType[] = [
  'house',
  'pharmacy',
  'industrial',
  'hospital',
  'gas_station',
  'school',
  'supermarket',
  'church',
  'restaurant',
  'stadium',
  'commercial',
  'residential',
  'tower',
  'mall',
];

export const BUILDING_COLOR_PRESETS = [
  '#f1e5d1',
  '#f8fafc',
  '#10b981',
  '#64748b',
  '#38bdf8',
  '#0284c7',
  '#f59e0b',
  '#ef4444',
] as const;

export const BUILDING_STYLE_META: Record<BuildingStyleType, BuildingStyleMeta> =
  {
    house: {
      label: 'Casa',
      emoji: '🏡',
      defaultColor: '#f1e5d1',
      badgeClass:
        'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30',
      defaultWidthMeters: 16,
      defaultDepthMeters: 14,
      defaultHeightMeters: 8,
      placeholder: 'Ex: Casa da Família / Residência 120',
    },
    pharmacy: {
      label: 'Farmácia',
      emoji: '💊',
      defaultColor: '#f8fafc',
      badgeClass:
        'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
      defaultWidthMeters: 22,
      defaultDepthMeters: 16,
      defaultHeightMeters: 10,
      placeholder: 'Ex: Farmácia Central / Drogaria Vida',
    },
    industrial: {
      label: 'Fábrica',
      emoji: '🏭',
      defaultColor: '#64748b',
      badgeClass:
        'bg-zinc-500/15 text-zinc-700 dark:text-zinc-300 border-zinc-500/30',
      defaultWidthMeters: 54,
      defaultDepthMeters: 36,
      defaultHeightMeters: 16,
      placeholder: 'Ex: Fábrica Metalúrgica / Indústria Sul',
    },
    hospital: {
      label: 'Hospital',
      emoji: '🏥',
      defaultColor: '#f8fafc',
      badgeClass:
        'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
      defaultWidthMeters: 44,
      defaultDepthMeters: 32,
      defaultHeightMeters: 30,
      placeholder: 'Ex: Hospital Municipal / Pronto-Socorro',
    },
    gas_station: {
      label: 'Posto',
      emoji: '⛽',
      defaultColor: '#f59e0b',
      badgeClass:
        'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
      defaultWidthMeters: 30,
      defaultDepthMeters: 24,
      defaultHeightMeters: 8,
      placeholder: 'Ex: Posto Shell / Auto Posto Brasil',
    },
    school: {
      label: 'Escola',
      emoji: '🏫',
      defaultColor: '#fde68a',
      badgeClass:
        'bg-yellow-500/15 text-yellow-700 dark:text-yellow-300 border-yellow-500/30',
      defaultWidthMeters: 46,
      defaultDepthMeters: 32,
      defaultHeightMeters: 12,
      placeholder: 'Ex: Escola Estadual / Colégio Central',
    },
    supermarket: {
      label: 'Mercado',
      emoji: '🛒',
      defaultColor: '#ef4444',
      badgeClass:
        'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30',
      defaultWidthMeters: 52,
      defaultDepthMeters: 38,
      defaultHeightMeters: 12,
      placeholder: 'Ex: Supermercado Extra / Atacadão',
    },
    church: {
      label: 'Igreja',
      emoji: '⛪',
      defaultColor: '#f5f5f4',
      badgeClass:
        'bg-stone-500/15 text-stone-700 dark:text-stone-300 border-stone-500/30',
      defaultWidthMeters: 24,
      defaultDepthMeters: 34,
      defaultHeightMeters: 24,
      placeholder: 'Ex: Igreja Matriz / Catedral São José',
    },
    restaurant: {
      label: 'Restaurante',
      emoji: '🍽️',
      defaultColor: '#ea580c',
      badgeClass:
        'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30',
      defaultWidthMeters: 22,
      defaultDepthMeters: 18,
      defaultHeightMeters: 8,
      placeholder: 'Ex: Restaurante Sabor / Churrascaria',
    },
    stadium: {
      label: 'Estádio',
      emoji: '🏟️',
      defaultColor: '#38bdf8',
      badgeClass:
        'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30',
      defaultWidthMeters: 110,
      defaultDepthMeters: 84,
      defaultHeightMeters: 22,
      placeholder: 'Ex: Arena Municipal / Estádio Central',
    },
    commercial: {
      label: 'Comercial',
      emoji: '🏬',
      defaultColor: '#38bdf8',
      badgeClass:
        'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
      defaultWidthMeters: 34,
      defaultDepthMeters: 28,
      defaultHeightMeters: 38,
      placeholder: 'Ex: Edifício Empresarial Centro',
    },
    residential: {
      label: 'Prédio',
      emoji: '🏢',
      defaultColor: '#94a3b8',
      badgeClass:
        'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30',
      defaultWidthMeters: 24,
      defaultDepthMeters: 20,
      defaultHeightMeters: 26,
      placeholder: 'Ex: Edifício Residencial Bela Vista',
    },
    tower: {
      label: 'Torre',
      emoji: '🏙️',
      defaultColor: '#0284c7',
      badgeClass:
        'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
      defaultWidthMeters: 38,
      defaultDepthMeters: 38,
      defaultHeightMeters: 110,
      placeholder: 'Ex: Torre Paulista / Mirante',
    },
    mall: {
      label: 'Shopping',
      emoji: '🛍️',
      defaultColor: '#f59e0b',
      badgeClass:
        'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
      defaultWidthMeters: 64,
      defaultDepthMeters: 44,
      defaultHeightMeters: 24,
      placeholder: 'Ex: Shopping / Centro Comercial',
    },
  };

export function isBuildingStyleType(value: string): value is BuildingStyleType {
  return (BUILDING_STYLE_TYPES as string[]).includes(value);
}

export function normalizeBuildingStyleType(raw: string): BuildingStyleType {
  return isBuildingStyleType(raw) ? raw : 'commercial';
}

export function normalizeHexColor(
  raw: string,
  fallback = '#38bdf8'
): string {
  const trimmed = raw.trim();
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed : fallback;
}

function shadeHex(hex: string, amount: number): string {
  const clean = normalizeHexColor(hex, '#64748b').slice(1);
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const mix = (channel: number) => {
    const target = amount >= 0 ? 255 : 15;
    const t = Math.min(1, Math.abs(amount));
    return Math.max(0, Math.min(255, Math.round(channel + (target - channel) * t)));
  };
  return (
    '#' +
    [mix(r), mix(g), mix(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

function localPointsToRing(
  center: Coordinates,
  rotationDeg: number,
  localPoints: [number, number][]
): [number, number][] {
  const rad = (rotationDeg * Math.PI) / 180;
  const cosR = Math.cos(rad);
  const sinR = Math.sin(rad);

  const metersPerLat = 111132.92;
  const cosLat = Math.max(0.15, Math.cos((center.lat * Math.PI) / 180));
  const metersPerLng = 111319.9 * cosLat;

  const ring = localPoints.map(([x, y]) => {
    const rx = x * cosR - y * sinR;
    const ry = x * sinR + y * cosR;
    const lng = Math.max(
      -179.9,
      Math.min(179.9, center.lng + rx / metersPerLng)
    );
    const lat = Math.max(-84, Math.min(84, center.lat + ry / metersPerLat));
    return [Number(lng.toFixed(7)), Number(lat.toFixed(7))] as [number, number];
  });

  if (ring.length > 0) {
    const first = ring[0];
    const last = ring[ring.length - 1];
    if (first[0] !== last[0] || first[1] !== last[1]) {
      ring.push([first[0], first[1]]);
    }
  }
  return ring;
}

function buildLocalBoxRing(
  center: Coordinates,
  rotationDeg: number,
  cx: number,
  cy: number,
  w: number,
  d: number
): [number, number][] {
  const hw = Math.max(0.15, w / 2);
  const hd = Math.max(0.15, d / 2);
  return localPointsToRing(center, rotationDeg, [
    [cx - hw, cy - hd],
    [cx + hw, cy - hd],
    [cx + hw, cy + hd],
    [cx - hw, cy + hd],
  ]);
}

function buildLocalOctagonRing(
  center: Coordinates,
  rotationDeg: number,
  cx: number,
  cy: number,
  radius: number
): [number, number][] {
  const r = Math.max(0.25, radius);
  const pts: [number, number][] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return localPointsToRing(center, rotationDeg, pts);
}

export function buildRotatedBuildingPolygon(
  center: Coordinates,
  widthMeters: number,
  depthMeters: number,
  rotationDeg: number
): [number, number][] {
  const safeW = Math.max(8, Math.min(300, widthMeters));
  const safeD = Math.max(8, Math.min(300, depthMeters));
  return buildLocalBoxRing(center, rotationDeg, 0, 0, safeW, safeD);
}

interface BuildingPartFeature {
  type: 'Feature';
  id?: string;
  properties: Record<string, unknown>;
  geometry: {type: 'Polygon'; coordinates: [number, number][][]};
}

function appendRealisticBuildingParts(
  features: BuildingPartFeature[],
  spec: {
    id: string;
    name: string;
    buildingType: BuildingStyleType;
    coords: Coordinates;
    widthMeters: number;
    depthMeters: number;
    heightMeters: number;
    rotationDeg: number;
    color: string;
    isDraft: boolean;
  }
) {
  const W = Math.max(8, Math.min(300, spec.widthMeters));
  const D = Math.max(8, Math.min(300, spec.depthMeters));
  const H = Math.max(4, Math.min(400, spec.heightMeters));
  const meta =
    BUILDING_STYLE_META[spec.buildingType] ?? BUILDING_STYLE_META.commercial;
  const rawMainColor = normalizeHexColor(spec.color, meta.defaultColor);
  const mainColor = spec.isDraft ? shadeHex(rawMainColor, 0.14) : rawMainColor;
  const trimDark = shadeHex(mainColor, -0.28);
  const trimLight = shadeHex(mainColor, 0.22);

  let partCounter = 0;

  const pushBox = (
    cx: number,
    cy: number,
    w: number,
    d: number,
    base: number,
    height: number,
    color: string,
    isBaseFootprint = false
  ) => {
    const safeBase = Math.max(0, Number(base.toFixed(2)));
    const safeHeight = Math.max(safeBase + 0.08, Number(height.toFixed(2)));
    const idx = partCounter++;
    features.push({
      type: 'Feature',
      id: `${spec.id}__p${idx}`,
      properties: {
        id: spec.id,
        name: spec.name,
        buildingType: spec.buildingType,
        height: safeHeight,
        base: safeBase,
        color,
        isBaseFootprint: isBaseFootprint ? 1 : 0,
        isDraft: spec.isDraft ? 1 : 0,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          buildLocalBoxRing(spec.coords, spec.rotationDeg, cx, cy, w, d),
        ],
      },
    });
  };

  const pushOctagon = (
    cx: number,
    cy: number,
    radius: number,
    base: number,
    height: number,
    color: string
  ) => {
    const safeBase = Math.max(0, Number(base.toFixed(2)));
    const safeHeight = Math.max(safeBase + 0.08, Number(height.toFixed(2)));
    const idx = partCounter++;
    features.push({
      type: 'Feature',
      id: `${spec.id}__p${idx}`,
      properties: {
        id: spec.id,
        name: spec.name,
        buildingType: spec.buildingType,
        height: safeHeight,
        base: safeBase,
        color,
        isBaseFootprint: 0,
        isDraft: spec.isDraft ? 1 : 0,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          buildLocalOctagonRing(spec.coords, spec.rotationDeg, cx, cy, radius),
        ],
      },
    });
  };

  const pushTree = (
    cx: number,
    cy: number,
    radius: number,
    baseZ: number,
    canopyDark = '#15803d',
    canopyLight = '#22c55e'
  ) => {
    const r = Math.max(0.45, radius);
    const trunkR = Math.max(0.22, r * 0.28);
    const trunkTop = baseZ + Math.max(0.9, r * 1.15);
    const crownMid = trunkTop + Math.max(0.8, r * 0.95);
    const crownTop = crownMid + Math.max(0.55, r * 0.65);
    pushOctagon(cx, cy, trunkR, baseZ, trunkTop, '#78350f');
    pushOctagon(cx, cy, r, trunkTop * 0.9, crownMid, canopyDark);
    pushOctagon(cx, cy, r * 0.72, crownMid, crownTop, canopyLight);
  };

  if (spec.buildingType === 'house') {
    // Realistic 3D House: manicured yard, stone wall + wooden gate, flower planters, garden tree, porch steps + veranda pillars, framed glass windows with warm glow, garage & multi-tier terracotta roof + ridge cap + brick chimney
    const wallTop = Math.max(3.6, H * 0.54);
    const roofPeak = Math.max(wallTop + 2.4, H);

    // Manicured lush lawn & concrete border plinth
    pushBox(0, 0, W, D, 0, 0.14, '#78716c', true);
    pushBox(0, 0, W * 0.96, D * 0.96, 0.14, 0.26, '#4d7c4f');
    // Textured garden perimeter walls ("muro") with stone cap + front wooden gate
    pushBox(-W * 0.48, 0, Math.max(0.36, W * 0.03), D * 0.96, 0.26, 1.4, '#e7e5e4');
    pushBox(W * 0.48, 0, Math.max(0.36, W * 0.03), D * 0.96, 0.26, 1.4, '#e7e5e4');
    pushBox(0, D * 0.48, W * 0.98, Math.max(0.36, D * 0.03), 0.26, 1.45, '#e7e5e4');
    pushBox(-W * 0.34, -D * 0.48, W * 0.26, 0.34, 0.26, 1.25, '#d6d3d1');
    pushBox(-W * 0.14, -D * 0.48, Math.max(1.8, W * 0.16), 0.24, 0.26, 1.32, '#78350f');

    // Stone stepping walkway & front garden flowerbeds
    pushBox(-W * 0.14, -D * 0.35, Math.max(1.7, W * 0.15), D * 0.28, 0.26, 0.38, '#e2e8f0');
    pushBox(-W * 0.34, -D * 0.32, Math.max(1.4, W * 0.14), 0.9, 0.26, 0.58, '#15803d');
    pushBox(-W * 0.34, -D * 0.32, Math.max(1.1, W * 0.1), 0.5, 0.58, 0.78, '#fb7185');

    // Ornamental front yard tree
    if (W >= 12) {
      pushOctagon(-W * 0.38, -D * 0.14, 0.28, 0.26, 1.8, '#78350f');
      pushOctagon(-W * 0.38, -D * 0.14, 1.35, 1.7, 3.2, '#15803d');
      pushOctagon(-W * 0.38, -D * 0.14, 0.95, 3.1, 4.1, '#22c55e');
    }

    // Main house footprint
    const houseW = W >= 12 ? W * 0.58 : W * 0.78;
    const houseD = D * 0.56;
    const houseCx = W >= 12 ? -W * 0.13 : 0;
    const houseCy = D * 0.07;

    // Concrete/stone foundation & warm stucco walls
    pushBox(houseCx, houseCy, houseW + 0.45, houseD + 0.45, 0.26, 0.82, '#78716c');
    pushBox(houseCx, houseCy, houseW, houseD, 0.82, wallTop, mainColor);
    pushBox(houseCx, houseCy, houseW + 0.16, houseD + 0.16, wallTop - 0.35, wallTop, trimLight);

    // Front framed windows with warm ambient interior glow & sill
    const winHTop = Math.min(wallTop - 0.55, 0.82 + (wallTop - 0.82) * 0.74);
    const winHBot = 0.82 + (wallTop - 0.82) * 0.26;
    for (const sideX of [-1, 1] as const) {
      const wx = houseCx + sideX * houseW * 0.28;
      const wy = houseCy - houseD * 0.5 - 0.08;
      pushBox(wx, wy, houseW * 0.23, 0.22, winHBot, winHTop, '#ffffff');
      pushBox(wx, wy - 0.06, houseW * 0.18, 0.16, winHBot + 0.14, winHTop - 0.14, '#1e3a5f');
      pushBox(wx, wy - 0.08, houseW * 0.11, 0.12, winHBot + 0.22, winHTop - 0.24, '#fef08a');
      pushBox(wx, wy - 0.09, houseW * 0.25, 0.28, winHBot - 0.1, winHBot + 0.04, '#cbd5e1');
    }

    // Side & rear windows
    pushBox(houseCx - houseW * 0.5 - 0.08, houseCy, 0.2, houseD * 0.38, winHBot, winHTop, '#1e3a5f');
    pushBox(houseCx, houseCy + houseD * 0.5 + 0.08, houseW * 0.44, 0.2, winHBot, winHTop, '#1e3a5f');

    // Front Porch ("Varanda") + steps + mahogany door + porch lamp + twin columns + sloped tile roof
    const porchW = houseW * 0.44;
    const porchD = Math.max(1.9, D * 0.16);
    const porchCy = houseCy - houseD / 2 - porchD / 2;
    pushBox(houseCx, porchCy - porchD * 0.52, porchW * 0.65, 0.7, 0.26, 0.52, '#cbd5e1');
    pushBox(houseCx, porchCy, porchW, porchD, 0.26, 0.76, '#a8a29e');
    pushBox(houseCx, houseCy - houseD / 2 - 0.08, Math.max(1.15, houseW * 0.14), 0.24, 0.76, Math.min(wallTop - 0.4, 3.1), '#78350f');
    pushBox(houseCx + Math.max(0.85, houseW * 0.11), houseCy - houseD / 2 - 0.18, 0.34, 0.24, 2.25, 2.65, '#fef08a');
    pushBox(houseCx - porchW * 0.42, porchCy - porchD * 0.36, 0.42, 0.42, 0.76, wallTop * 0.82, '#ffffff');
    pushBox(houseCx + porchW * 0.42, porchCy - porchD * 0.36, 0.42, 0.42, 0.76, wallTop * 0.82, '#ffffff');
    pushBox(houseCx, porchCy, porchW + 0.65, porchD + 0.55, wallTop * 0.82, wallTop * 0.96, '#9a3412');

    // Pitched Terracotta Roof ("Telhado 4 águas") in 6 stepped courses + ridge cap
    const roofSpan = roofPeak - wallTop;
    const tiers = 6;
    pushBox(houseCx, houseCy, houseW + 1.35, houseD + 1.35, wallTop, wallTop + 0.32, '#7c2d12');
    for (let t = 0; t < tiers; t++) {
      const f0 = t / tiers;
      const f1 = (t + 1) / tiers;
      const scaleW = 1 - f0 * 0.76;
      const scaleD = 1 - f0 * 0.78;
      const tileColor = t % 2 === 0 ? '#c2410c' : '#9a3412';
      pushBox(
        houseCx,
        houseCy,
        (houseW + 0.85) * scaleW,
        (houseD + 0.85) * scaleD,
        wallTop + 0.32 + roofSpan * f0,
        wallTop + 0.32 + roofSpan * f1,
        t === tiers - 1 ? '#ea580c' : tileColor
      );
    }

    // Brick Chimney + terracotta cap
    pushBox(
      houseCx - houseW * 0.24,
      houseCy + houseD * 0.16,
      Math.max(1.0, houseW * 0.11),
      Math.max(1.0, houseD * 0.11),
      wallTop + 0.2,
      roofPeak + 1.15,
      '#7c2d12'
    );
    pushBox(
      houseCx - houseW * 0.24,
      houseCy + houseD * 0.16,
      Math.max(1.3, houseW * 0.135),
      Math.max(1.3, houseD * 0.135),
      roofPeak + 1.15,
      roofPeak + 1.48,
      '#475569'
    );

    // Attached Garage wing on right side
    if (W >= 12) {
      const garW = W * 0.29;
      const garD = D * 0.48;
      const garCx = houseCx + houseW / 2 + garW / 2 - 0.15;
      const garCy = houseCy + houseD * 0.04;
      const garWallTop = wallTop * 0.8;
      pushBox(garCx, -D * 0.33, garW * 0.94, D * 0.34, 0.26, 0.34, '#94a3b8');
      pushBox(garCx, garCy, garW, garD, 0.26, garWallTop, shadeHex(mainColor, -0.06));
      pushBox(garCx, garCy - garD / 2 - 0.1, garW * 0.74, 0.24, 0.34, garWallTop * 0.78, '#f1f5f9');
      pushBox(garCx, garCy - garD / 2 - 0.16, garW * 0.7, 0.14, garWallTop * 0.42, garWallTop * 0.46, '#94a3b8');
      pushBox(garCx, garCy - garD / 2 - 0.16, garW * 0.7, 0.14, garWallTop * 0.62, garWallTop * 0.66, '#94a3b8');
      pushBox(garCx, garCy, garW + 0.7, garD + 0.7, garWallTop, garWallTop + 0.35, '#9a3412');
      pushBox(garCx, garCy, garW * 0.72, garD * 0.72, garWallTop + 0.35, garWallTop + 1.05, '#c2410c');
    }
    return;
  }

  if (spec.buildingType === 'industrial') {
    // Realistic 3D Factory: concrete yard + safety striping, steel hall with structural ribs & clerestory glazing, sawtooth roof bays with sky skylights & roof turbines, loading dock + truck apron, overhead pipe bridge, silo & 2 tall aviation-striped smokestacks
    const hallTop = Math.max(5.8, H * 0.66);
    const sawHeight = Math.max(2.4, H * 0.25);
    const hallW = W * 0.8;
    const hallD = D * 0.74;
    const hallCx = -W * 0.04;
    const hallCy = D * 0.04;

    // Industrial concrete lot slab & safety border
    pushBox(0, 0, W, D, 0, 0.3, '#475569', true);
    pushBox(hallCx, -D * 0.42, hallW * 0.72, 0.45, 0.3, 0.36, '#facc15');

    // Concrete lower dado wall + corrugated steel hall
    const dadoTop = Math.min(hallTop * 0.36, 3.6);
    pushBox(hallCx, hallCy, hallW, hallD, 0.3, dadoTop, '#64748b');
    pushBox(hallCx, hallCy, hallW - 0.15, hallD - 0.15, dadoTop, hallTop, mainColor);

    // Clerestory glazing band & lit interior accent
    pushBox(
      hallCx,
      hallCy,
      hallW + 0.22,
      hallD + 0.22,
      hallTop * 0.64,
      hallTop * 0.84,
      '#1e3a5f'
    );
    pushBox(
      hallCx,
      hallCy - hallD * 0.5 - 0.12,
      hallW * 0.76,
      0.14,
      hallTop * 0.69,
      hallTop * 0.79,
      '#bae6fd'
    );

    // Exterior structural steel pilasters
    const colCount = Math.max(3, Math.min(7, Math.round(hallW / 9)));
    for (let c = 0; c < colCount; c++) {
      const fx =
        colCount === 1
          ? hallCx
          : hallCx - hallW * 0.46 + ((hallW * 0.92) * c) / (colCount - 1);
      pushBox(fx, hallCy, 0.95, hallD + 0.6, 0.3, hallTop + 0.28, '#334155');
    }

    // Sawtooth Roof ("Telhado Dente-de-Serra") with skylight panes & roof exhaust vents
    const bayCount = Math.max(2, Math.min(4, Math.round(hallD / 9)));
    const bayDepth = (hallD - 0.6) / bayCount;
    for (let b = 0; b < bayCount; b++) {
      const by = hallCy - hallD / 2 + 0.3 + bayDepth * (b + 0.5);
      pushBox(hallCx, by - bayDepth * 0.12, hallW - 0.4, bayDepth * 0.72, hallTop, hallTop + sawHeight * 0.5, '#334155');
      pushBox(hallCx, by - bayDepth * 0.22, hallW - 0.4, bayDepth * 0.44, hallTop + sawHeight * 0.5, hallTop + sawHeight, '#1e293b');
      pushBox(hallCx, by + bayDepth * 0.26, hallW - 0.8, bayDepth * 0.18, hallTop + 0.15, hallTop + sawHeight * 0.88, '#7dd3fc');
      pushOctagon(hallCx + hallW * 0.22 * (b % 2 === 0 ? -1 : 1), by - bayDepth * 0.18, 0.95, hallTop + sawHeight, hallTop + sawHeight + 0.85, '#cbd5e1');
    }

    // Front Loading Docks, Yellow Safety Bollards & Canopy
    const dockW = hallW * 0.64;
    const dockCy = hallCy - hallD / 2 - 1.35;
    pushBox(hallCx, dockCy, dockW, 2.9, hallTop * 0.45, hallTop * 0.54, '#1e293b');
    pushBox(hallCx, dockCy - 1.3, dockW + 0.2, 0.28, hallTop * 0.48, hallTop * 0.56, '#f59e0b');
    const bayDoorCount = Math.max(2, Math.min(4, Math.round(dockW / 8)));
    for (let dIdx = 0; dIdx < bayDoorCount; dIdx++) {
      const dx =
        hallCx - dockW * 0.36 + ((dockW * 0.72) * dIdx) / Math.max(1, bayDoorCount - 1);
      pushBox(dx, hallCy - hallD / 2 - 0.25, Math.min(3.8, dockW / (bayDoorCount * 1.4)), 0.36, 0.3, hallTop * 0.44, '#0f172a');
      pushBox(dx, hallCy - hallD / 2 - 0.32, Math.min(4.2, dockW / (bayDoorCount * 1.3)), 0.2, hallTop * 0.43, hallTop * 0.46, '#facc15');
    }

    // Two Tall Octagonal Industrial Smokestacks ("Chaminés") with aviation bands & beacon crown
    const stack1H = Math.max(H * 1.6, 23);
    const stack2H = Math.max(H * 1.32, 18);
    const s1X = hallCx - hallW * 0.36;
    const s1Y = hallCy + hallD * 0.5 + Math.max(1.8, D * 0.07);
    const s1R = Math.max(1.1, Math.min(2.6, Math.min(W, D) * 0.055));

    pushOctagon(s1X, s1Y, s1R * 1.35, 0.3, 3.2, '#475569');
    pushOctagon(s1X, s1Y, s1R, 3.2, stack1H * 0.76, '#cbd5e1');
    pushOctagon(s1X, s1Y, s1R * 0.95, stack1H * 0.76, stack1H * 0.85, '#ef4444');
    pushOctagon(s1X, s1Y, s1R * 0.92, stack1H * 0.85, stack1H * 0.93, '#f8fafc');
    pushOctagon(s1X, s1Y, s1R * 0.9, stack1H * 0.93, stack1H, '#0f172a');
    pushOctagon(s1X, s1Y, s1R * 0.42, stack1H, stack1H + 0.5, '#fef08a');

    const s2X = s1X + s1R * 3.1;
    const s2R = s1R * 0.82;
    pushOctagon(s2X, s1Y, s2R * 1.3, 0.3, 2.8, '#475569');
    pushOctagon(s2X, s1Y, s2R, 2.8, stack2H * 0.8, '#cbd5e1');
    pushOctagon(s2X, s1Y, s2R * 0.94, stack2H * 0.8, stack2H * 0.91, '#ef4444');
    pushOctagon(s2X, s1Y, s2R * 0.9, stack2H * 0.91, stack2H, '#0f172a');

    // Cylindrical Silo + Overhead Pipe Bridge connecting Silo to Factory Hall
    const siloX = hallCx + hallW * 0.5 + Math.max(2.2, W * 0.065);
    const siloY = hallCy + hallD * 0.14;
    const siloR = Math.max(1.7, Math.min(4.3, Math.min(W, D) * 0.088));
    const siloH = Math.max(hallTop * 0.98, 11.5);
    pushOctagon(siloX, siloY, siloR * 1.12, 0.3, 1.4, '#334155');
    pushOctagon(siloX, siloY, siloR, 1.4, siloH, '#e2e8f0');
    pushOctagon(siloX, siloY, siloR * 1.04, siloH * 0.5, siloH * 0.55, '#475569');
    pushOctagon(siloX, siloY, siloR * 0.72, siloH, siloH + 1.2, '#64748b');
    pushBox((hallCx + hallW * 0.5 + siloX) * 0.5, siloY, Math.max(2.6, siloX - (hallCx + hallW * 0.5) + 0.8), 0.7, hallTop * 0.78, hallTop * 0.88, '#94a3b8');
    return;
  }

  if (spec.buildingType === 'pharmacy') {
    // Realistic 3D Pharmacy: paved sidewalk apron + parking stripes, clinical white & emerald facade, warm lit interior storefront glass, illuminated canopy marquee, and beveled 3D glowing Emerald Pharmacy Cross!
    const bodyTop = Math.max(4.8, H * 0.68);
    const crossBase = bodyTop + 0.95;
    const crossTop = Math.max(H * 1.22, bodyTop + 4.7);
    const bW = W * 0.88;
    const bD = D * 0.72;
    const bCy = D * 0.08;

    // Paved sidewalk & front curb with accessibility ramp + customer parking ticks
    pushBox(0, 0, W, D, 0, 0.25, '#e2e8f0', true);
    pushBox(0, -D * 0.42, Math.max(2.8, bW * 0.22), D * 0.14, 0.25, 0.34, '#0284c7');
    pushBox(-bW * 0.32, -D * 0.41, 0.28, D * 0.14, 0.25, 0.3, '#ffffff');
    pushBox(bW * 0.32, -D * 0.41, 0.28, D * 0.14, 0.25, 0.3, '#ffffff');

    // Dark plinth kickplate + bright clinical walls + emerald cornice trim
    pushBox(0, bCy, bW + 0.3, bD + 0.3, 0.25, 0.95, '#334155');
    pushBox(0, bCy, bW, bD, 0.95, bodyTop, mainColor);

    const colW = Math.max(0.85, bW * 0.085);
    pushBox(-bW * 0.46, bCy - bD * 0.46, colW, colW, 0.95, bodyTop + 0.45, '#059669');
    pushBox(bW * 0.46, bCy - bD * 0.46, colW, colW, 0.95, bodyTop + 0.45, '#059669');

    // Illuminated glazing storefront + warm interior shop light + glass sliding doors
    pushBox(0, bCy - bD * 0.5 - 0.08, bW * 0.8, 0.22, 0.95, bodyTop * 0.73, '#0f766e');
    pushBox(-bW * 0.24, bCy - bD * 0.5 - 0.13, bW * 0.2, 0.14, 1.35, bodyTop * 0.65, '#fef9c3');
    pushBox(bW * 0.24, bCy - bD * 0.5 - 0.13, bW * 0.2, 0.14, 1.35, bodyTop * 0.65, '#fef9c3');
    pushBox(0, bCy - bD * 0.5 - 0.15, Math.max(2.3, bW * 0.23), 0.16, 0.95, bodyTop * 0.7, '#bae6fd');

    // Illuminated Emerald Canopy ("Marquise") + crisp white light band + red accent fascia
    pushBox(0, bCy - bD * 0.5 - 1.4, bW * 0.88, 2.9, bodyTop * 0.72, bodyTop * 0.86, '#059669');
    pushBox(0, bCy - bD * 0.5 - 1.48, bW * 0.9, 2.7, bodyTop * 0.86, bodyTop * 0.92, '#ffffff');
    pushBox(0, bCy, bW + 0.5, bD + 0.4, bodyTop * 0.88, bodyTop + 0.8, '#10b981');
    pushBox(0, bCy - bD * 0.5 - 0.3, bW * 0.94, 0.24, bodyTop + 0.12, bodyTop + 0.58, '#ef4444');

    // Rooftop Pylon & Beveled 3D Pharmacy Cross ("Cruz 3D")
    const crossCenterY = bCy - bD * 0.24;
    const crossH = crossTop - crossBase;
    const crossSize = Math.max(3.0, Math.min(6.6, Math.min(W, D) * 0.23));
    const armThick = Math.max(0.95, crossSize * 0.34);

    pushBox(0, crossCenterY, crossSize * 0.54, Math.max(1.25, crossSize * 0.36), bodyTop + 0.8, crossBase, '#f8fafc');
    pushBox(0, crossCenterY, armThick + 0.4, Math.max(0.82, armThick * 0.72), crossBase, crossTop + 0.18, '#ffffff');
    pushBox(0, crossCenterY, crossSize + 0.4, Math.max(0.82, armThick * 0.72), crossBase + crossH * 0.29, crossBase + crossH * 0.73, '#ffffff');
    pushBox(0, crossCenterY - 0.14, armThick, Math.max(0.7, armThick * 0.64), crossBase + 0.12, crossTop, '#10b981');
    pushBox(0, crossCenterY - 0.14, crossSize, Math.max(0.7, armThick * 0.64), crossBase + crossH * 0.34, crossBase + crossH * 0.68, '#10b981');
    pushBox(0, crossCenterY - 0.24, armThick * 0.45, Math.max(0.4, armThick * 0.42), crossBase + crossH * 0.2, crossTop - crossH * 0.18, '#6ee7b7');
    pushBox(0, crossCenterY - 0.24, crossSize * 0.65, Math.max(0.4, armThick * 0.42), crossBase + crossH * 0.42, crossBase + crossH * 0.6, '#6ee7b7');

    // Rear rooftop HVAC + solar panels
    pushBox(bW * 0.24, bCy + bD * 0.22, Math.max(1.8, bW * 0.16), Math.max(1.4, bD * 0.16), bodyTop + 0.8, bodyTop + 1.85, '#94a3b8');
    pushBox(-bW * 0.22, bCy + bD * 0.22, Math.max(2.0, bW * 0.2), Math.max(1.5, bD * 0.16), bodyTop + 0.8, bodyTop + 1.12, '#0c4a6e');
    return;
  }

  if (spec.buildingType === 'hospital') {
    // Realistic 3D Hospital: medical campus apron, emergency ambulance canopy + red cross, stepped clinical podium & inpatient tower with luminous sky glass & white horizontal mullions, rooftop Helipad with perimeter lights & 3D "H"
    const podTop = Math.max(4.6, H * 0.34);
    const towerTop = Math.max(podTop + 4, H * 0.9);
    const podW = W * 0.9;
    const podD = D * 0.72;
    const podCy = D * 0.08;

    pushBox(0, 0, W, D, 0, 0.3, '#e2e8f0', true);
    pushBox(0, -D * 0.4, W * 0.86, D * 0.18, 0.3, 0.36, '#334155');
    pushBox(0, -D * 0.33, W * 0.56, 0.45, 0.36, 0.4, '#ef4444');
    // Landscaped medical campus corner planters
    pushBox(-W * 0.41, -D * 0.32, W * 0.1, 1.4, 0.3, 0.68, '#16a34a');
    pushBox(W * 0.41, -D * 0.32, W * 0.1, 1.4, 0.3, 0.68, '#16a34a');

    // Emergency podium wing + glass entrance
    pushBox(0, podCy, podW, podD, 0.3, podTop, mainColor);
    pushBox(0, podCy - podD * 0.5 - 0.1, podW * 0.46, 0.25, 0.3, podTop * 0.76, '#0284c7');
    pushBox(0, podCy - podD * 0.5 - 2.0, podW * 0.42, 4.0, podTop * 0.68, podTop * 0.84, '#ffffff');
    pushBox(0, podCy - podD * 0.5 - 2.1, podW * 0.44, 3.8, podTop * 0.84, podTop * 0.94, '#ef4444');
    pushBox(0, podCy - podD * 0.5 - 2.0, 1.1, 2.2, podTop * 0.94, podTop * 1.14, '#ef4444');
    pushBox(0, podCy - podD * 0.5 - 2.0, 2.6, 0.9, podTop * 0.98, podTop * 1.1, '#ef4444');

    // Upper Inpatient Tower + crisp ward glass + corner pilasters
    const tw = podW * 0.78;
    const td = podD * 0.72;
    pushBox(0, podCy, tw, td, podTop, towerTop, '#0c4a6e');
    pushBox(0, podCy - td * 0.5 - 0.04, tw * 0.52, 0.12, podTop + 1.2, towerTop - 1.2, '#38bdf8');
    const colW = Math.max(1.2, tw * 0.11);
    pushBox(-tw * 0.45, podCy - td * 0.45, colW, colW, podTop, towerTop + 0.55, mainColor);
    pushBox(tw * 0.45, podCy - td * 0.45, colW, colW, podTop, towerTop + 0.55, mainColor);
    pushBox(-tw * 0.45, podCy + td * 0.45, colW, colW, podTop, towerTop + 0.55, mainColor);
    pushBox(tw * 0.45, podCy + td * 0.45, colW, colW, podTop, towerTop + 0.55, mainColor);

    const wardBands = Math.max(2, Math.min(8, Math.floor((towerTop - podTop) / 3.5)));
    for (let i = 1; i <= wardBands; i++) {
      const bz = podTop + ((towerTop - podTop) * i) / (wardBands + 0.15);
      pushBox(0, podCy, tw + 0.36, td + 0.36, bz - 0.55, bz + 0.25, mainColor);
    }

    // Rooftop parapet + Helipad with perimeter lights & 3D "H"
    pushBox(0, podCy, tw + 0.2, td + 0.2, towerTop, towerTop + 0.7, '#cbd5e1');
    const padR = Math.max(3.6, Math.min(tw, td) * 0.34);
    const padCy = podCy + td * 0.05;
    pushOctagon(0, padCy, padR, towerTop + 0.7, towerTop + 1.35, '#334155');
    pushOctagon(0, padCy, padR * 0.88, towerTop + 1.35, towerTop + 1.46, '#facc15');
    pushOctagon(0, padCy, padR * 0.78, towerTop + 1.46, towerTop + 1.54, '#334155');
    const hSize = padR * 0.9;
    pushBox(-hSize * 0.32, padCy, hSize * 0.18, hSize * 0.85, towerTop + 1.54, towerTop + 1.88, '#ffffff');
    pushBox(hSize * 0.32, padCy, hSize * 0.18, hSize * 0.85, towerTop + 1.54, towerTop + 1.88, '#ffffff');
    pushBox(0, padCy, hSize * 0.64, hSize * 0.18, towerTop + 1.54, towerTop + 1.88, '#ffffff');
    return;
  }

  if (spec.buildingType === 'gas_station') {
    const canopyBot = Math.max(4.4, H * 0.66);
    const canopyTop = Math.max(canopyBot + 1.35, H);

    pushBox(0, 0, W, D, 0, 0.24, '#334155', true);
    pushBox(-W * 0.45, -D * 0.46, W * 0.08, 0.5, 0.24, 0.42, '#facc15');
    pushBox(W * 0.45, -D * 0.46, W * 0.08, 0.5, 0.24, 0.42, '#facc15');

    const shopW = W * 0.74;
    const shopD = D * 0.28;
    const shopCy = D * 0.3;
    const shopTop = Math.max(3.6, canopyBot * 0.88);
    pushBox(0, shopCy, shopW, shopD, 0.24, shopTop, '#f8fafc');
    pushBox(0, shopCy - shopD * 0.5 - 0.08, shopW * 0.74, 0.2, 0.24, shopTop * 0.74, '#0284c7');
    pushBox(0, shopCy - shopD * 0.5 - 0.14, shopW * 0.22, 0.16, 0.24, shopTop * 0.68, '#fef08a');
    pushBox(0, shopCy, shopW + 0.35, shopD + 0.35, shopTop * 0.86, shopTop + 0.45, mainColor);

    const canW = W * 0.78;
    const canD = D * 0.44;
    const canCy = -D * 0.14;
    pushBox(0, canCy, canW, canD, canopyBot, canopyBot + 0.45, '#ffffff');
    pushBox(0, canCy, canW + 0.3, canD + 0.3, canopyBot + 0.45, canopyTop, mainColor);
    pushBox(0, canCy, canW + 0.38, canD + 0.38, canopyBot + 0.42, canopyBot + 0.64, '#ef4444');

    const islandCount = W >= 24 ? 3 : 2;
    for (let i = 0; i < islandCount; i++) {
      const ix = -canW * 0.32 + ((canW * 0.64) * i) / (islandCount - 1);
      pushBox(ix, canCy, 2.2, canD * 0.74, 0.24, 0.46, '#cbd5e1');
      pushBox(ix, canCy, 0.55, 0.55, 0.46, canopyBot, '#e2e8f0');
      pushBox(ix, canCy - canD * 0.2, 1.1, 0.85, 0.46, 2.35, i % 2 === 0 ? '#ef4444' : '#0ea5e9');
      pushBox(ix, canCy + canD * 0.2, 1.1, 0.85, 0.46, 2.35, '#10b981');
    }

    const totemX = -W * 0.42;
    const totemY = -D * 0.38;
    pushBox(totemX, totemY, 1.8, 0.9, 0.24, canopyTop * 1.15, '#1e293b');
    pushBox(totemX, totemY - 0.1, 1.5, 0.95, canopyTop * 0.68, canopyTop * 1.12, mainColor);
    pushBox(totemX, totemY - 0.15, 1.2, 1.0, canopyTop * 0.4, canopyTop * 0.62, '#10b981');
    return;
  }

  if (spec.buildingType === 'school') {
    const wallTop = Math.max(4.5, H * 0.68);
    const roofPeak = Math.max(wallTop + 2.0, H);

    pushBox(0, 0, W, D, 0, 0.24, '#e2e8f0', true);
    pushBox(-W * 0.46, 0, W * 0.04, D * 0.92, 0.24, 0.45, '#22c55e');

    const mainW = W * 0.54;
    const mainD = D * 0.72;
    const mainCx = -W * 0.18;
    const mainCy = D * 0.06;
    pushBox(mainCx, mainCy, mainW, mainD, 0.24, wallTop, mainColor);

    pushBox(mainCx, mainCy - mainD * 0.5 - 0.08, mainW * 0.82, 0.2, wallTop * 0.32, wallTop * 0.78, '#1e3a5f');
    pushBox(mainCx + mainW * 0.5 + 0.08, mainCy, 0.2, mainD * 0.72, wallTop * 0.32, wallTop * 0.78, '#1e3a5f');
    for (let p = 0; p < 4; p++) {
      const px = mainCx - mainW * 0.38 + ((mainW * 0.76) * p) / 3;
      pushBox(px, mainCy - mainD * 0.5 - 1.0, 0.55, 0.55, 0.24, wallTop * 0.9, '#ffffff');
    }
    pushBox(mainCx, mainCy - mainD * 0.5 - 0.8, mainW * 0.94, 1.8, wallTop * 0.88, wallTop * 0.98, '#9a3412');

    const rSpan = roofPeak - wallTop;
    pushBox(mainCx, mainCy, mainW + 0.9, mainD + 0.9, wallTop, wallTop + rSpan * 0.35, '#9a3412');
    pushBox(mainCx, mainCy, mainW * 0.78, mainD * 0.78, wallTop + rSpan * 0.35, wallTop + rSpan * 0.72, '#c2410c');
    pushBox(mainCx, mainCy, mainW * 0.5, mainD * 0.5, wallTop + rSpan * 0.72, roofPeak, '#7c2d12');

    const clkH = roofPeak + 3.2;
    pushBox(mainCx, mainCy - mainD * 0.28, Math.max(3.0, mainW * 0.2), Math.max(3.0, mainW * 0.2), wallTop, clkH, shadeHex(mainColor, -0.08));
    pushBox(mainCx, mainCy - mainD * 0.28 - Math.max(1.5, mainW * 0.1) - 0.1, Math.max(1.8, mainW * 0.12), 0.22, roofPeak + 0.6, clkH - 0.5, '#ffffff');
    pushBox(mainCx, mainCy - mainD * 0.28, 0.3, 0.3, clkH, clkH + 2.8, '#e2e8f0');

    const crtW = W * 0.34;
    const crtD = D * 0.68;
    const crtCx = W * 0.29;
    const crtCy = D * 0.04;
    pushBox(crtCx, crtCy, crtW, crtD, 0.24, 0.34, '#16a34a');
    pushBox(crtCx, crtCy, crtW * 0.82, crtD * 0.84, 0.34, 0.4, '#0284c7');
    pushBox(crtCx, crtCy, crtW * 0.82, 0.3, 0.4, 0.45, '#ffffff');
    pushBox(crtCx, crtCy - crtD * 0.42, crtW * 0.26, 0.6, 0.4, 2.2, '#f8fafc');
    pushBox(crtCx, crtCy + crtD * 0.42, crtW * 0.26, 0.6, 0.4, 2.2, '#f8fafc');
    return;
  }

  if (spec.buildingType === 'supermarket') {
    const bodyTop = Math.max(5.5, H * 0.74);
    const hallW = W * 0.92;
    const hallD = D * 0.56;
    const hallCy = D * 0.18;

    pushBox(0, 0, W, D, 0, 0.24, '#475569', true);
    const stripeCount = Math.max(4, Math.min(8, Math.round(W / 6)));
    for (let s = 0; s < stripeCount; s++) {
      const sx = -W * 0.4 + ((W * 0.8) * s) / Math.max(1, stripeCount - 1);
      pushBox(sx, -D * 0.28, 0.35, D * 0.26, 0.24, 0.3, '#f8fafc');
    }

    pushBox(0, hallCy, hallW, hallD, 0.24, bodyTop, '#f8fafc');
    pushBox(0, hallCy - hallD * 0.36, hallW + 0.4, hallD * 0.28, bodyTop, H, mainColor);
    pushBox(0, hallCy - hallD * 0.5 - 0.18, hallW * 0.88, 0.28, bodyTop + 0.3, H - 0.35, '#facc15');
    pushBox(0, hallCy - hallD * 0.5 - 0.1, hallW * 0.52, 0.24, 0.24, bodyTop * 0.64, '#38bdf8');
    pushBox(0, hallCy - hallD * 0.5 - 1.4, hallW * 0.6, 2.8, bodyTop * 0.64, bodyTop * 0.78, mainColor);

    pushBox(-hallW * 0.25, hallCy + hallD * 0.18, hallW * 0.16, hallD * 0.22, bodyTop, bodyTop + 1.7, '#94a3b8');
    pushBox(hallW * 0.25, hallCy + hallD * 0.18, hallW * 0.16, hallD * 0.22, bodyTop, bodyTop + 1.7, '#94a3b8');
    return;
  }

  if (spec.buildingType === 'church') {
    const naveTop = Math.max(6.0, H * 0.5);
    const roofPeak = Math.max(naveTop + 2.5, H * 0.72);
    const towerTop = Math.max(roofPeak + 2.5, H * 0.96);

    pushBox(0, 0, W, D, 0, 0.3, '#e7e5e4', true);
    pushBox(0, -D * 0.4, W * 0.42, D * 0.14, 0.3, 0.55, '#a8a29e');
    pushBox(0, -D * 0.35, W * 0.38, D * 0.1, 0.55, 0.85, '#cbd5e1');
    // Cypress courtyard planters
    pushOctagon(-W * 0.36, -D * 0.36, 0.9, 0.3, 3.6, '#15803d');
    pushOctagon(W * 0.36, -D * 0.36, 0.9, 0.3, 3.6, '#15803d');

    const naveW = W * 0.68;
    const naveD = D * 0.68;
    const naveCy = D * 0.08;
    pushBox(0, naveCy, naveW, naveD, 0.3, naveTop, mainColor);

    for (let i = 0; i < 3; i++) {
      const wy = naveCy - naveD * 0.28 + ((naveD * 0.56) * i) / 2;
      pushBox(-naveW * 0.5 - 0.15, wy, 0.35, naveD * 0.12, naveTop * 0.28, naveTop * 0.84, i === 1 ? '#a855f7' : '#38bdf8');
      pushBox(naveW * 0.5 + 0.15, wy, 0.35, naveD * 0.12, naveTop * 0.28, naveTop * 0.84, i === 1 ? '#a855f7' : '#38bdf8');
    }

    pushBox(0, naveCy - naveD * 0.5 - 0.12, Math.max(2.2, naveW * 0.22), 0.25, 0.85, naveTop * 0.55, '#78350f');

    const nSpan = roofPeak - naveTop;
    pushBox(0, naveCy, naveW + 0.8, naveD + 0.8, naveTop, naveTop + nSpan * 0.35, '#9a3412');
    pushBox(0, naveCy, naveW * 0.68, naveD * 0.85, naveTop + nSpan * 0.35, naveTop + nSpan * 0.72, '#c2410c');
    pushBox(0, naveCy, naveW * 0.34, naveD * 0.78, naveTop + nSpan * 0.72, roofPeak, '#7c2d12');

    const tw = Math.max(3.6, naveW * 0.32);
    const twCy = naveCy - naveD * 0.38;
    pushBox(0, twCy, tw, tw, 0.3, towerTop * 0.82, shadeHex(mainColor, -0.06));
    // Stained-glass Rose Window ("Rosácea") on front facade
    pushBox(0, twCy - tw * 0.5 - 0.12, tw * 0.42, 0.22, towerTop * 0.44, towerTop * 0.62, '#a855f7');
    pushBox(0, twCy - tw * 0.5 - 0.18, tw * 0.22, 0.18, towerTop * 0.48, towerTop * 0.58, '#facc15');
    pushBox(0, twCy, tw * 0.82, tw * 0.82, towerTop * 0.82, towerTop * 0.94, '#1e293b');
    pushBox(-tw * 0.4, twCy - tw * 0.4, tw * 0.18, tw * 0.18, towerTop * 0.82, towerTop * 0.95, mainColor);
    pushBox(tw * 0.4, twCy - tw * 0.4, tw * 0.18, tw * 0.18, towerTop * 0.82, towerTop * 0.95, mainColor);
    pushBox(-tw * 0.4, twCy + tw * 0.4, tw * 0.18, tw * 0.18, towerTop * 0.82, towerTop * 0.95, mainColor);
    pushBox(tw * 0.4, twCy + tw * 0.4, tw * 0.18, tw * 0.18, towerTop * 0.82, towerTop * 0.95, mainColor);
    pushBox(0, twCy, tw * 0.96, tw * 0.96, towerTop * 0.94, towerTop, '#7c2d12');
    pushBox(0, twCy, tw * 0.56, tw * 0.56, towerTop, towerTop + 2.4, '#9a3412');
    const crBase = towerTop + 2.4;
    pushBox(0, twCy, 0.45, 0.45, crBase, crBase + 3.2, '#facc15');
    pushBox(0, twCy, 2.2, 0.45, crBase + 1.7, crBase + 2.2, '#facc15');
    return;
  }

  if (spec.buildingType === 'restaurant') {
    const wallTop = Math.max(3.8, H * 0.68);
    const roofPeak = Math.max(wallTop + 1.6, H);

    pushBox(0, 0, W, D, 0, 0.25, '#a16207', true);
    // Decorative planter boxes framing outdoor terrace
    pushBox(-W * 0.46, -D * 0.18, 0.7, D * 0.56, 0.25, 0.9, '#15803d');
    pushBox(W * 0.46, -D * 0.18, 0.7, D * 0.56, 0.25, 0.9, '#15803d');

    const bW = W * 0.86;
    const bD = D * 0.52;
    const bCy = D * 0.18;
    pushBox(0, bCy, bW, bD, 0.25, wallTop, mainColor);
    pushBox(0, bCy - bD * 0.5 - 0.08, bW * 0.84, 0.2, 0.65, wallTop * 0.78, '#fef08a');
    pushBox(0, bCy - bD * 0.5 - 1.1, bW * 0.88, 2.2, wallTop * 0.76, wallTop * 0.92, '#dc2626');
    pushBox(0, bCy - bD * 0.5 - 1.1, bW * 0.5, 2.25, wallTop * 0.77, wallTop * 0.93, '#ffffff');
    pushBox(0, bCy, bW + 0.7, bD + 0.7, wallTop, wallTop + (roofPeak - wallTop) * 0.45, '#7c2d12');
    pushBox(0, bCy, bW * 0.72, bD * 0.72, wallTop + (roofPeak - wallTop) * 0.45, roofPeak, '#9a3412');
    pushBox(bW * 0.26, bCy + bD * 0.18, 1.3, 1.3, wallTop + 0.3, roofPeak + 1.4, '#cbd5e1');

    const umbCount = W >= 18 ? 3 : 2;
    const umbColors = ['#ef4444', '#0ea5e9', '#f59e0b'];
    for (let u = 0; u < umbCount; u++) {
      const ux = -bW * 0.3 + ((bW * 0.6) * u) / (umbCount - 1);
      const uy = -D * 0.28;
      pushOctagon(ux, uy, 0.85, 0.25, 0.85, '#e2e8f0');
      pushOctagon(ux, uy, 0.14, 0.85, 2.35, '#f8fafc');
      pushOctagon(ux, uy, 1.85, 2.35, 2.85, umbColors[u % umbColors.length]);
    }
    return;
  }

  if (spec.buildingType === 'stadium') {
    const wallTop = Math.max(10, H * 0.88);
    const canopyTop = Math.max(wallTop + 1.5, H);
    const standThickW = Math.max(8, W * 0.19);
    const standThickD = Math.max(7, D * 0.2);

    pushBox(0, 0, W, D, 0, 0.4, '#94a3b8', true);

    const fieldW = W - standThickW * 2;
    const fieldD = D - standThickD * 2;
    pushBox(0, 0, fieldW, fieldD, 0.4, 0.56, '#16a34a');
    pushBox(-fieldW * 0.25, 0, fieldW * 0.25, fieldD, 0.56, 0.6, '#15803d');
    pushBox(fieldW * 0.25, 0, fieldW * 0.25, fieldD, 0.56, 0.6, '#15803d');
    pushBox(0, 0, 0.6, fieldD * 0.92, 0.6, 0.68, '#ffffff');
    pushOctagon(0, 0, Math.min(fieldW, fieldD) * 0.14, 0.6, 0.67, '#ffffff');
    pushOctagon(0, 0, Math.min(fieldW, fieldD) * 0.12, 0.67, 0.72, '#16a34a');
    pushBox(-fieldW * 0.4, 0, fieldW * 0.14, fieldD * 0.42, 0.6, 0.66, '#ffffff');
    pushBox(-fieldW * 0.41, 0, fieldW * 0.12, fieldD * 0.38, 0.66, 0.71, '#16a34a');
    pushBox(fieldW * 0.4, 0, fieldW * 0.14, fieldD * 0.42, 0.6, 0.66, '#ffffff');
    pushBox(fieldW * 0.41, 0, fieldW * 0.12, fieldD * 0.38, 0.66, 0.71, '#16a34a');

    const outerW = W * 0.96;
    const outerD = D * 0.96;
    const tier1 = wallTop * 0.38;
    const tier2 = wallTop * 0.72;

    for (const dir of [-1, 1] as const) {
      const cy = dir * (outerD * 0.5 - standThickD * 0.45);
      pushBox(0, cy, outerW, standThickD * 0.9, 0.4, wallTop, '#64748b');
      pushBox(0, cy - dir * standThickD * 0.3, outerW - standThickW * 0.8, standThickD * 0.45, 0.4, tier2, mainColor);
      pushBox(0, cy - dir * standThickD * 0.45, outerW - standThickW * 1.4, standThickD * 0.25, 0.4, tier1, trimLight);
      pushBox(0, cy - dir * standThickD * 0.15, outerW + 0.6, standThickD * 1.05, wallTop, canopyTop, '#f8fafc');
    }

    for (const dir of [-1, 1] as const) {
      const cx = dir * (outerW * 0.5 - standThickW * 0.45);
      pushBox(cx, 0, standThickW * 0.9, outerD - standThickD * 1.6, 0.4, wallTop, '#64748b');
      pushBox(cx - dir * standThickW * 0.3, 0, standThickW * 0.45, outerD - standThickD * 1.8, 0.4, tier2, mainColor);
      pushBox(cx - dir * standThickW * 0.45, 0, standThickW * 0.25, outerD - standThickD * 1.9, 0.4, tier1, trimLight);
      pushBox(cx - dir * standThickW * 0.15, 0, standThickW * 1.05, outerD - standThickD * 1.5, wallTop, canopyTop, '#f8fafc');
    }

    const towerH = canopyTop + Math.max(8, H * 0.42);
    for (const sx of [-1, 1] as const) {
      for (const sy of [-1, 1] as const) {
        const fx = sx * (outerW * 0.46);
        const fy = sy * (outerD * 0.46);
        pushBox(fx, fy, 2.2, 2.2, 0.4, towerH - 2.2, '#475569');
        pushBox(fx, fy, 4.6, 2.8, towerH - 2.2, towerH, '#fef9c3');
      }
    }
    return;
  }

  if (spec.buildingType === 'residential') {
    // Realistic 3D Apartment Building ("Prédio Residencial"): lobby podium, lush entry planters, recessed glass core with warm apartment glow accents, concrete pillars, stacked balcony slabs & glazed railings, rooftop terrace garden & penthouse
    const podiumH = Math.min(3.8, H * 0.2);
    pushBox(0, 0, W, D, 0, 0.3, '#64748b', true);
    pushBox(-W * 0.36, -D * 0.48, W * 0.14, 0.8, 0.3, 0.85, '#16a34a');
    pushBox(W * 0.36, -D * 0.48, W * 0.14, 0.8, 0.3, 0.85, '#16a34a');
    pushBox(0, 0, W * 0.94, D * 0.94, 0.3, podiumH, trimDark);
    pushBox(0, -D * 0.5 - 0.5, W * 0.42, 1.4, podiumH * 0.72, podiumH * 0.92, trimLight);
    pushBox(0, -D * 0.47 - 0.12, W * 0.32, 0.24, 0.3, podiumH * 0.72, '#38bdf8');

    const towerTop = Math.max(podiumH + 2.5, H * 0.9);
    pushBox(0, 0, W * 0.88, D * 0.88, podiumH, towerTop, '#1e3a5f');

    const cw = Math.max(1.2, W * 0.14);
    const cd = Math.max(1.2, D * 0.14);
    pushBox(-W * 0.4, -D * 0.4, cw, cd, podiumH, towerTop + 0.5, mainColor);
    pushBox(W * 0.4, -D * 0.4, cw, cd, podiumH, towerTop + 0.5, mainColor);
    pushBox(-W * 0.4, D * 0.4, cw, cd, podiumH, towerTop + 0.5, mainColor);
    pushBox(W * 0.4, D * 0.4, cw, cd, podiumH, towerTop + 0.5, mainColor);

    const shaftH = towerTop - podiumH;
    const bandCount = Math.max(2, Math.min(11, Math.floor(shaftH / 3.2)));
    for (let f = 1; f <= bandCount; f++) {
      const fz = podiumH + (shaftH * f) / (bandCount + 0.2);
      pushBox(0, 0, W * 0.98, D * 0.98, fz - 0.35, fz + 0.25, mainColor);
      pushBox(0, -D * 0.5 - 0.3, W * 0.54, 0.7, fz + 0.25, fz + 1.05, '#bae6fd');
      pushBox(0, D * 0.5 + 0.3, W * 0.54, 0.7, fz + 0.25, fz + 1.05, '#bae6fd');
      if (f % 2 === 1) {
        pushBox(W * 0.16 * (f % 3 === 1 ? 1 : -1), -D * 0.45, W * 0.18, 0.14, fz + 0.4, Math.min(towerTop - 0.2, fz + 1.8), '#fef08a');
      }
    }

    pushBox(0, 0, W * 0.94, D * 0.94, towerTop, towerTop + 0.8, trimDark);
    pushBox(-W * 0.28, 0, W * 0.16, D * 0.54, towerTop + 0.8, towerTop + 1.35, '#16a34a');
    pushBox(0, 0, W * 0.38, D * 0.38, towerTop + 0.8, Math.max(H, towerTop + 2.4), trimLight);
    return;
  }

  if (spec.buildingType === 'commercial') {
    // Realistic 3D Commercial Office Building: stone forecourt, double-height sky-glass lobby, curtain wall with glowing reflection ribs & spandrel bands, setback illuminated crown, rooftop HVAC
    const podiumH = Math.min(6.2, H * 0.2);
    pushBox(0, 0, W, D, 0, 0.35, '#334155', true);
    pushBox(0, 0, W * 0.98, D * 0.98, 0.35, podiumH, trimDark);
    pushBox(0, -D * 0.49 - 0.1, W * 0.52, 0.25, 0.35, podiumH * 0.82, '#38bdf8');
    pushBox(0, -D * 0.5 - 1.1, W * 0.46, 2.2, podiumH * 0.8, podiumH * 0.95, trimLight);

    const midTop = Math.max(podiumH + 3.0, H * 0.88);
    pushBox(0, 0, W * 0.9, D * 0.9, podiumH, midTop, '#0c4a6e');
    pushBox(0, -D * 0.455, W * 0.72, 0.12, podiumH + 0.8, midTop - 0.8, '#0284c7');

    const mullionCount = Math.max(3, Math.min(5, Math.round(W / 9)));
    for (let m = 0; m < mullionCount; m++) {
      const mx =
        mullionCount === 1
          ? 0
          : -W * 0.42 + ((W * 0.84) * m) / (mullionCount - 1);
      pushBox(mx, 0, Math.max(0.7, W * 0.045), D * 0.94, podiumH, midTop + 0.4, mainColor);
    }

    const shaftH = midTop - podiumH;
    const bands = Math.max(2, Math.min(10, Math.floor(shaftH / 4.2)));
    for (let b = 1; b <= bands; b++) {
      const bz = podiumH + (shaftH * b) / (bands + 0.2);
      pushBox(0, 0, W * 0.93, D * 0.93, bz - 0.45, bz + 0.2, mainColor);
    }

    pushBox(0, 0, W * 0.82, D * 0.82, midTop, H, trimDark);
    pushBox(0, 0, W * 0.84, D * 0.84, H - 0.55, H + 0.15, '#e0f2fe');
    pushBox(-W * 0.18, D * 0.12, W * 0.22, D * 0.22, H, H + 1.8, '#94a3b8');
    pushBox(W * 0.18, D * 0.12, W * 0.2, D * 0.18, H, H + 1.5, '#cbd5e1');
    return;
  }

  if (spec.buildingType === 'tower') {
    // Realistic 3D Skyscraper Tower: grand podium with landscaped entrance plaza, 3 stepped glass setback tiers, glowing architectural fins, illuminated crown & twin beacons!
    const podH = Math.max(5.8, H * 0.14);
    const t1Top = Math.max(podH + 6, H * 0.56);
    const t2Top = Math.max(t1Top + 4, H * 0.82);
    const t3Top = Math.max(t2Top + 3, H * 0.94);

    pushBox(0, 0, W, D, 0, 0.45, '#1e293b', true);
    // Landscaped entrance planters flanking podium steps
    pushTree(-W * 0.42, -D * 0.43, Math.min(W, D) * 0.06, 0.45, '#15803d', '#22c55e');
    pushTree(W * 0.42, -D * 0.43, Math.min(W, D) * 0.06, 0.45, '#15803d', '#22c55e');

    pushBox(0, 0, W * 0.96, D * 0.96, 0.45, podH, trimDark);
    // Illuminated double-height lobby curtain wall
    pushBox(0, -D * 0.485, W * 0.56, 0.25, 0.45, podH * 0.82, '#38bdf8');
    pushBox(0, -D * 0.5 - 1.2, W * 0.48, 2.4, podH * 0.72, podH * 0.9, '#7dd3fc');
    pushBox(0, -D * 0.5 - 1.35, W * 0.46, 0.2, podH * 0.76, podH * 0.86, '#fef08a');

    // Tier 1 glazed shaft + structural fins + glowing horizontal spandrels
    pushBox(0, 0, W * 0.82, D * 0.82, podH, t1Top, '#0c4a6e');
    pushBox(0, 0, W * 0.83, D * 0.83, podH + 0.5, t1Top - 0.5, '#0284c7');
    pushBox(0, 0, W * 0.87, D * 0.15, podH, t1Top, mainColor);
    pushBox(0, 0, W * 0.15, D * 0.87, podH, t1Top, mainColor);
    const bands1 = Math.max(2, Math.min(8, Math.floor((t1Top - podH) / 6.5)));
    for (let i = 1; i <= bands1; i++) {
      const z = podH + ((t1Top - podH) * i) / (bands1 + 0.2);
      pushBox(0, 0, W * 0.85, D * 0.85, z - 0.45, z + 0.25, trimLight);
    }

    // Tier 2 setback with illuminated architectural corner ribs
    pushBox(0, 0, W * 0.66, D * 0.66, t1Top, t2Top, '#0369a1');
    pushBox(0, 0, W * 0.7, D * 0.13, t1Top, t2Top, mainColor);
    pushBox(0, 0, W * 0.13, D * 0.7, t1Top, t2Top, mainColor);
    pushBox(0, 0, W * 0.68, D * 0.68, t2Top - 0.8, t2Top, '#38bdf8');

    // Tier 3 crown + glowing sky collar + helipad deck
    pushBox(0, 0, W * 0.48, D * 0.48, t2Top, t3Top, trimDark);
    pushBox(0, 0, W * 0.52, D * 0.52, t3Top, H - 0.4, trimLight);
    pushBox(0, 0, W * 0.53, D * 0.53, H - 0.4, H, '#fef08a');
    pushOctagon(0, 0, Math.min(W, D) * 0.18, H, H + 0.6, '#334155');
    pushOctagon(0, 0, Math.min(W, D) * 0.13, H + 0.6, H + 0.75, '#facc15');
    // Illuminated spire mast + aviation beacon tip
    const spireTop = H + Math.max(6.5, H * 0.13);
    pushOctagon(0, 0, Math.max(0.65, Math.min(W, D) * 0.04), H + 0.6, spireTop, '#e2e8f0');
    pushOctagon(0, 0, Math.max(0.45, Math.min(W, D) * 0.025), spireTop, spireTop + 1.1, '#ef4444');
    return;
  }

  // 'mall' ("Shopping / Galeria"): wide retail complex with landscaped plaza, grand illuminated glass atrium, vaulted skylight ribs & HVAC units
  const bodyTop = Math.max(6.8, H * 0.76);
  pushBox(0, 0, W, D, 0, 0.38, '#e2e8f0', true);
  // Entrance plaza ornamental trees
  pushTree(-W * 0.38, -D * 0.44, Math.min(W, D) * 0.05, 0.38, '#15803d', '#22c55e');
  pushTree(W * 0.38, -D * 0.44, Math.min(W, D) * 0.05, 0.38, '#15803d', '#22c55e');

  pushBox(0, 0, W * 0.94, D * 0.86, 0.38, bodyTop, shadeHex(mainColor, -0.08));
  // Bold retail signage frieze & glowing accent band + parapet
  pushBox(0, 0, W * 0.96, D * 0.88, bodyTop * 0.76, bodyTop, mainColor);
  pushBox(0, -D * 0.445, W * 0.78, 0.18, bodyTop * 0.84, bodyTop * 0.92, '#fef08a');
  pushBox(0, 0, W * 0.95, D * 0.87, bodyTop, bodyTop + 0.95, trimDark);

  // Grand protruding glass atrium entrance + warm interior glow
  pushBox(0, -D * 0.45, W * 0.38, D * 0.16, 0.38, bodyTop * 0.88, '#0284c7');
  pushBox(0, -D * 0.46, W * 0.34, D * 0.14, 0.38, bodyTop * 0.72, '#fef08a');
  pushBox(0, -D * 0.47, W * 0.42, D * 0.18, bodyTop * 0.88, bodyTop * 1.06, '#bae6fd');

  // Central vaulted glass skylight spine + transverse aluminum arch ribs
  pushBox(0, 0, W * 0.76, D * 0.24, bodyTop + 0.95, H, '#7dd3fc');
  pushBox(0, 0, W * 0.78, D * 0.05, H, H + 0.45, trimDark);
  for (const rx of [-W * 0.28, -W * 0.09, W * 0.09, W * 0.28]) {
    pushBox(rx, 0, Math.max(0.55, W * 0.025), D * 0.26, bodyTop + 0.95, H + 0.35, trimLight);
  }

  // Rooftop HVAC array + green roof accents
  pushBox(-W * 0.28, D * 0.25, W * 0.12, D * 0.12, bodyTop + 0.95, bodyTop + 2.2, '#94a3b8');
  pushBox(W * 0.28, D * 0.25, W * 0.12, D * 0.12, bodyTop + 0.95, bodyTop + 2.2, '#94a3b8');
  pushBox(-W * 0.28, -D * 0.25, W * 0.18, D * 0.12, bodyTop + 0.95, bodyTop + 1.35, '#16a34a');
  pushBox(W * 0.28, -D * 0.25, W * 0.18, D * 0.12, bodyTop + 0.95, bodyTop + 1.35, '#16a34a');
}

export function mapBuildingsToGeoJson(
  buildings: MapBuildingItem[],
  draft?: {
    coords: Coordinates | null;
    name: string;
    buildingType: BuildingStyleType;
    widthMeters: number;
    depthMeters: number;
    heightMeters: number;
    rotationDeg: number;
    color: string;
  } | null
) {
  const features: BuildingPartFeature[] = [];

  for (const b of buildings) {
    const meta =
      BUILDING_STYLE_META[b.buildingType] ?? BUILDING_STYLE_META.commercial;
    appendRealisticBuildingParts(features, {
      id: b.id,
      name: b.name,
      buildingType: b.buildingType,
      coords: b.coordinates,
      widthMeters: b.widthMeters,
      depthMeters: b.depthMeters,
      heightMeters: b.heightMeters,
      rotationDeg: b.rotationDeg,
      color: normalizeHexColor(b.color, meta.defaultColor),
      isDraft: false,
    });
  }

  if (draft?.coords) {
    const meta =
      BUILDING_STYLE_META[draft.buildingType] ??
      BUILDING_STYLE_META.commercial;
    appendRealisticBuildingParts(features, {
      id: 'draft-building',
      name: draft.name.trim() || meta.label,
      buildingType: draft.buildingType,
      coords: draft.coords,
      widthMeters: draft.widthMeters,
      depthMeters: draft.depthMeters,
      heightMeters: draft.heightMeters,
      rotationDeg: draft.rotationDeg,
      color: normalizeHexColor(draft.color, meta.defaultColor),
      isDraft: true,
    });
  }

  return {
    type: 'FeatureCollection' as const,
    features,
  };
}

export function mapBuildingsToLabelsGeoJson(
  buildings: MapBuildingItem[],
  draft?: {
    coords: Coordinates | null;
    name: string;
    buildingType: BuildingStyleType;
    heightMeters: number;
  } | null
) {
  const features: {
    type: 'Feature';
    id?: string;
    properties: Record<string, unknown>;
    geometry: {type: 'Point'; coordinates: [number, number]};
  }[] = [];

  for (const b of buildings) {
    const meta =
      BUILDING_STYLE_META[b.buildingType] ?? BUILDING_STYLE_META.commercial;
    features.push({
      type: 'Feature',
      id: b.id,
      properties: {
        id: b.id,
        name: b.name,
        labelText: `${meta.emoji} ${b.name} (${Math.round(b.heightMeters)}m)`,
        color: normalizeHexColor(b.color, meta.defaultColor),
        isDraft: 0,
      },
      geometry: {
        type: 'Point',
        coordinates: [b.coordinates.lng, b.coordinates.lat],
      },
    });
  }

  if (draft?.coords) {
    const meta =
      BUILDING_STYLE_META[draft.buildingType] ??
      BUILDING_STYLE_META.commercial;
    const rawName = draft.name.trim() || `Novo ${meta.label}`;
    features.push({
      type: 'Feature',
      properties: {
        id: 'draft-building',
        name: rawName,
        labelText: `${meta.emoji} ${rawName} (${Math.round(draft.heightMeters)}m)`,
        color: meta.defaultColor,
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
