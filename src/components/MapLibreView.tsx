import {useEffect, useRef, useState} from 'react';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import type {StyleSpecification} from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

maplibregl.setWorkerUrl(maplibreWorkerUrl);
import {
  AnyPlaceCategory,
  BoundingBox,
  BridgeStyleType,
  BuildingStyleType,
  ComputedRouteInfo,
  Coordinates,
  CustomRoad,
  CustomRoadType,
  LocationEndpoint,
  MapBridgeItem,
  MapBuildingItem,
  MapCrosswalkItem,
  MapLayerSettings,
  MapRegionItem,
  MapRegionType,
  MapRoundaboutItem,
  MapStreetLightItem,
  MapTollItem,
  MapViewMode,
  MapWaterwayItem,
  PublicPlaceCategory,
  PublicPlaceItem,
  ReportCategory,
  RoadReportItem,
  SavedPlaceItem,
  StreetLightStyleType,
  VehicleCursorStyle,
  WaterwayType,
} from '../types/gps';
import {
  CUSTOM_ROAD_META,
  buildCrosswalksGeoJson,
  buildGridGeoJson,
  computePolylineLengthMeters,
  customRoadNodesToGeoJson,
  customRoadsToGeoJson,
  snapPointToCustomRoads,
} from '../utils/customRoads';
import {
  BUILDING_STYLE_META,
  mapBuildingsToGeoJson,
  mapBuildingsToLabelsGeoJson,
} from '../utils/mapBuildings';
import {
  MAP_REGION_META,
  mapRegionsToLabelsGeoJson,
  mapRegionsToZonesGeoJson,
} from '../utils/mapRegions';
import {
  WATERWAY_META,
  mapWaterwaysToLabelsGeoJson,
  mapWaterwaysToLinesGeoJson,
  mapWaterwaysToPolygonsGeoJson,
} from '../utils/mapWaterways';
import {PLACE_CATEGORY_META} from '../utils/placeCategories';
import {buildTollsGeoJson, formatTollFeeBrl} from '../utils/mapTolls';
import {buildRoundaboutsGeoJson} from '../utils/mapRoundabouts';
import {BRIDGE_STYLE_META, buildBridgesGeoJson} from '../utils/mapBridges';
import {
  STREET_LIGHT_STYLE_META,
  buildStreetLightsGeoJson,
} from '../utils/mapStreetLights';
import {formatCoordinates, formatDistance} from '../utils/formatters';

export interface MapLibreControllerHandle {
  flyTo: (
    target: Coordinates,
    zoom?: number,
    pitch?: number,
    bearing?: number
  ) => void;
  zoomBy: (deltaZoom: number) => void;
  toggleTilt: () => void;
  orbitAround: (target: Coordinates) => void;
  resetNorth: () => void;
  flyOverRoute: (route: ComputedRouteInfo) => void;
  fitBounds: (bounds: BoundingBox) => void;
  getCenter: () => Coordinates | null;
}

interface MapLibreViewProps {
  defaultCenter: Coordinates;
  viewMode: MapViewMode;
  layers: MapLayerSettings;
  activePosition: Coordinates;
  activeHeading: number;
  followGps: boolean;
  onStopFollowGps: () => void;
  origin: LocationEndpoint | null;
  destination: LocationEndpoint | null;
  routes: ComputedRouteInfo[];
  selectedRoute: ComputedRouteInfo | null;
  onSelectRoute: (routeId: string) => void;
  isNavigating: boolean;
  destInfoOpen: boolean;
  onSetDestInfoOpen: (open: boolean) => void;
  onMapClick: (coords: Coordinates) => void;
  onStartNavigation: () => void;
  onRemoveDestination: () => void;
  roadReports: RoadReportItem[];
  onConfirmReport: (id: string) => void;
  onRemoveReport: (id: string) => void;
  controllerRef: React.MutableRefObject<MapLibreControllerHandle | null>;
  showProfileSphere: boolean;
  userPhotoUrl: string | null;
  userInitials: string;
  userDisplayName: string | null;
  vehicleCursor?: VehicleCursorStyle;
  currentStreetName: string | null;
  customRoads: CustomRoad[];
  visibleRoadTypes?: Record<CustomRoadType, boolean>;
  currentUserId?: string | null;
  isDrawingRoad: boolean;
  editingRoadId?: string | null;
  connectedRoadName?: string | null;
  draftRoadPoints: Coordinates[];
  draftRoadType: CustomRoadType;
  draftRoadLabel?: string;
  draftRoadOneWay?: boolean;
  draftRoadRealistic?: boolean;
  onAddDraftPoint: (coords: Coordinates) => void;
  onUpdateDraftPoint: (index: number, coords: Coordinates) => void;
  onRemoveDraftPoint: (index: number) => void;
  onStartEditCustomRoad: (road: CustomRoad) => void;
  onStartBranchFromRoad: (road: CustomRoad, anchor: Coordinates) => void;
  onToggleRoadOneWay?: (road: CustomRoad) => void;
  onToggleRoadRealistic?: (road: CustomRoad) => void;
  onFocusCustomRoadAsDestination: (road: CustomRoad) => void;
  onDeleteCustomRoad: (id: string) => void;
  savedPlaces: SavedPlaceItem[];
  onSelectSavedPlace: (item: SavedPlaceItem) => void;
  onRemoveSavedPlace: (id: string) => void;
  onSaveDestinationSpot: () => void;
  publicPlaces: PublicPlaceItem[];
  placeCategoryFilter?: PublicPlaceCategory | 'all';
  onRouteToPublicPlace: (item: PublicPlaceItem) => void;
  onDeletePublicPlace: (id: string) => void;
  isAddingPlace: boolean;
  draftPlaceCoords: Coordinates | null;
  draftPlaceLabel?: string;
  draftPlaceCategory: AnyPlaceCategory;
  onPickPlaceCoords: (coords: Coordinates) => void;
  mapRegions: MapRegionItem[];
  regionTypeFilter?: MapRegionType | 'all';
  onRouteToMapRegion: (region: MapRegionItem) => void;
  onFocusMapRegion: (region: MapRegionItem) => void;
  onDeleteMapRegion: (id: string) => void;
  isAddingRegion: boolean;
  draftRegionCoords: Coordinates | null;
  draftRegionName?: string;
  draftRegionType: MapRegionType;
  draftRegionRadiusMeters: number;
  onPickRegionCoords: (coords: Coordinates) => void;
  mapBuildings: MapBuildingItem[];
  onRouteToMapBuilding: (building: MapBuildingItem) => void;
  onFocusMapBuilding: (building: MapBuildingItem) => void;
  onCopyMapBuilding: (building: MapBuildingItem) => void;
  onDeleteMapBuilding: (id: string) => void;
  isAddingBuilding: boolean;
  isPastingBuilding?: boolean;
  draftBuildingCoords: Coordinates | null;
  draftBuildingName?: string;
  draftBuildingType: BuildingStyleType;
  draftBuildingWidthMeters: number;
  draftBuildingDepthMeters: number;
  draftBuildingHeightMeters: number;
  draftBuildingRotationDeg: number;
  draftBuildingColor: string;
  onPickBuildingCoords: (coords: Coordinates) => void;
  onSaveDraftBuilding?: () => void;
  mapWaterways: MapWaterwayItem[];
  onRouteToMapWaterway: (waterway: MapWaterwayItem) => void;
  onFocusMapWaterway: (waterway: MapWaterwayItem) => void;
  onDeleteMapWaterway: (id: string) => void;
  isDrawingWaterway: boolean;
  draftWaterType: WaterwayType;
  draftWaterName?: string;
  draftWaterWidthMeters: number;
  draftWaterPoints: Coordinates[];
  onAddWaterwayPoint: (coords: Coordinates) => void;
  onUpdateWaterwayPoint: (index: number, coords: Coordinates) => void;
  onRemoveWaterwayPoint: (index: number) => void;
  onSaveDraftWaterway?: () => void;
  mapCrosswalks: MapCrosswalkItem[];
  isAddingCrosswalk: boolean;
  draftCrosswalkCoords: Coordinates | null;
  draftCrosswalkBearingDeg: number;
  draftCrosswalkWidthMeters: number;
  draftCrosswalkName?: string;
  onPickCrosswalkCoords: (coords: Coordinates) => void;
  onSaveDraftCrosswalk?: () => void;
  onRotateMapCrosswalk: (cw: MapCrosswalkItem) => void;
  onRouteToMapCrosswalk: (cw: MapCrosswalkItem) => void;
  onDeleteMapCrosswalk: (id: string) => void;
  mapTolls: MapTollItem[];
  isAddingToll: boolean;
  draftTollCoords: Coordinates | null;
  draftTollBearingDeg: number;
  draftTollWidthMeters: number;
  draftTollLanesCount: number;
  draftTollFeeAmount: number;
  draftTollName?: string;
  onPickTollCoords: (coords: Coordinates) => void;
  onSaveDraftToll?: () => void;
  onRotateMapToll: (toll: MapTollItem) => void;
  onRouteToMapToll: (toll: MapTollItem) => void;
  onDeleteMapToll: (id: string) => void;
  mapRoundabouts: MapRoundaboutItem[];
  isAddingRoundabout: boolean;
  draftRoundaboutCoords: Coordinates | null;
  draftRoundaboutOuterMeters: number;
  draftRoundaboutInnerMeters: number;
  draftRoundaboutLanesCount: number;
  draftRoundaboutName?: string;
  onPickRoundaboutCoords: (coords: Coordinates) => void;
  onSaveDraftRoundabout?: () => void;
  onRouteToMapRoundabout: (rb: MapRoundaboutItem) => void;
  onDeleteMapRoundabout: (id: string) => void;
  mapBridges: MapBridgeItem[];
  isAddingBridge: boolean;
  draftBridgeCoords: Coordinates | null;
  draftBridgeType: BridgeStyleType;
  draftBridgeBearingDeg: number;
  draftBridgeLengthMeters: number;
  draftBridgeWidthMeters: number;
  draftBridgeClearanceMeters: number;
  draftBridgeName?: string;
  onPickBridgeCoords: (coords: Coordinates) => void;
  onSaveDraftBridge?: () => void;
  onRotateMapBridge: (bridge: MapBridgeItem) => void;
  onRouteToMapBridge: (bridge: MapBridgeItem) => void;
  onDeleteMapBridge: (id: string) => void;
  mapStreetLights: MapStreetLightItem[];
  isAddingStreetLight: boolean;
  draftStreetLightCoords: Coordinates | null;
  draftStreetLightStyle: StreetLightStyleType;
  draftStreetLightBearingDeg: number;
  draftStreetLightHeightMeters: number;
  draftStreetLightName?: string;
  onPickStreetLightCoords: (coords: Coordinates) => void;
  onSaveDraftStreetLight?: () => void;
  onRotateMapStreetLight: (light: MapStreetLightItem) => void;
  onDeleteMapStreetLight: (id: string) => void;
}

const REPORT_TITLES: Record<ReportCategory, string> = {
  radar: 'Radar de velocidade',
  traffic: 'Trânsito intenso',
  construction: 'Obras na via',
  traffic_light: 'Semáforo na via',
  stop_sign: 'Placa PARE à frente',
};

function registerOneWayArrowImage(map: maplibregl.Map) {
  if (map.hasImage('rotaviva-oneway-arrow')) return;
  const size = 24;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, size, size);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.moveTo(4, 12);
  ctx.lineTo(18, 12);
  ctx.moveTo(12, 6);
  ctx.lineTo(19, 12);
  ctx.lineTo(12, 18);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 4.6;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(4, 12);
  ctx.lineTo(18, 12);
  ctx.moveTo(12, 6);
  ctx.lineTo(19, 12);
  ctx.lineTo(12, 18);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  const imgData = ctx.getImageData(0, 0, size, size);
  map.addImage('rotaviva-oneway-arrow', imgData);
}

function registerRealisticRoadImages(map: maplibregl.Map) {
  if (!map.hasImage('rotaviva-asphalt-grain')) {
    const size = 96;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, size, size);
      let seed = 1337;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };
      for (let i = 0; i < 620; i++) {
        const x = Math.floor(rand() * size);
        const y = Math.floor(rand() * size);
        const r = rand();
        if (r < 0.45) {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
          ctx.fillRect(x, y, 2, 1);
        } else if (r < 0.78) {
          ctx.fillStyle = 'rgba(248, 250, 252, 0.08)';
          ctx.fillRect(x, y, 1, 1);
        } else {
          ctx.fillStyle = 'rgba(148, 163, 184, 0.1)';
          ctx.fillRect(x, y, 2, 2);
        }
      }
      ctx.fillStyle = 'rgba(15, 23, 42, 0.07)';
      ctx.fillRect(0, 0, size, 2);
      ctx.fillRect(0, 48, size, 1);
      map.addImage('rotaviva-asphalt-grain', ctx.getImageData(0, 0, size, size), {
        pixelRatio: 2,
      });
    }
  }

  if (!map.hasImage('rotaviva-sidewalk-paver')) {
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, size, size);
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.16)';
      ctx.lineWidth = 1;
      for (let p = 0; p < size; p += 16) {
        ctx.beginPath();
        ctx.moveTo(p + 0.5, 0);
        ctx.lineTo(p + 0.5, size);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, p + 0.5);
        ctx.lineTo(size, p + 0.5);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.beginPath();
      ctx.moveTo(1.5, 0);
      ctx.lineTo(1.5, size);
      ctx.moveTo(33.5, 0);
      ctx.lineTo(33.5, size);
      ctx.stroke();

      let seed = 4242;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };
      for (let i = 0; i < 160; i++) {
        ctx.fillStyle =
          rand() > 0.5 ? 'rgba(15, 23, 42, 0.07)' : 'rgba(255, 255, 255, 0.09)';
        ctx.fillRect(Math.floor(rand() * size), Math.floor(rand() * size), 1, 1);
      }
      map.addImage('rotaviva-sidewalk-paver', ctx.getImageData(0, 0, size, size), {
        pixelRatio: 2,
      });
    }
  }

  if (!map.hasImage('rotaviva-asphalt-arrow')) {
    const w = 48;
    const h = 24;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, w, h);
      // Matte thermoplastic white pavement arrow pointing +X (travel direction)
      ctx.beginPath();
      ctx.moveTo(6, 9);
      ctx.lineTo(29, 9);
      ctx.lineTo(29, 4);
      ctx.lineTo(44, 12);
      ctx.lineTo(29, 20);
      ctx.lineTo(29, 15);
      ctx.lineTo(6, 15);
      ctx.closePath();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.stroke();
      ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
      ctx.fill();
      map.addImage('rotaviva-asphalt-arrow', ctx.getImageData(0, 0, w, h), {
        pixelRatio: 2,
      });
    }
  }
}

function buildCustomStudioStyle(
  darkMode: boolean,
  isSatellite: boolean
): StyleSpecification {
  return {
    version: 8,
    glyphs: 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf',
    light: {
      anchor: 'viewport',
      color: darkMode ? '#dbeafe' : '#fff7ed',
      intensity: darkMode ? 0.42 : 0.56,
      position: [1.35, 215, 36],
    },
    sky: {
      'sky-color': darkMode ? '#060e20' : '#60a5fa',
      'horizon-color': darkMode ? '#172554' : '#e0f2fe',
      'fog-color': darkMode ? '#091122' : '#eef4fa',
      'sky-horizon-blend': 0.45,
      'horizon-fog-blend': 0.45,
      'fog-ground-blend': 0.35,
      'atmosphere-blend': 0.85,
    },
    sources: {
      'rotaviva-satellite': {
        type: 'raster',
        tiles: [
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
        maxzoom: 17,
        attribution: 'Esri World Imagery',
      },
      'rotaviva-satellite-roads': {
        type: 'raster',
        tiles: [
          'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
        maxzoom: 17,
        attribution: 'Esri World Transportation',
      },
    },
    layers: [
      {
        id: 'rotaviva-canvas-bg',
        type: 'background',
        paint: {
          'background-color': darkMode ? '#070d19' : '#e9f0f7',
        },
      },
      {
        id: 'rotaviva-satellite-layer',
        type: 'raster',
        source: 'rotaviva-satellite',
        layout: {
          visibility: isSatellite ? 'visible' : 'none',
        },
      },
      {
        id: 'rotaviva-satellite-roads-layer',
        type: 'raster',
        source: 'rotaviva-satellite-roads',
        layout: {
          visibility: isSatellite ? 'visible' : 'none',
        },
      },
    ],
  };
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

type Vehicle3DFeature = {
  type: 'Feature';
  properties: {
    color: string;
    height: number;
    base: number;
  };
  geometry: {
    type: 'Polygon';
    coordinates: [number, number][][];
  };
};

type Vehicle3DFeatureCollection = {
  type: 'FeatureCollection';
  features: Vehicle3DFeature[];
};

function buildVehicle3DGeoJson(
  pos: {lat: number; lng: number} | null | undefined,
  headingDeg: number,
  vehicleCursor: VehicleCursorStyle,
  zoom: number,
  showProfileSphere: boolean
): Vehicle3DFeatureCollection {
  if (!pos || showProfileSphere) {
    return {type: 'FeatureCollection', features: []};
  }

  const cosLat = Math.max(0.2, Math.cos((pos.lat * Math.PI) / 180));
  const metersPerPx = (78271.51696 * cosLat) / Math.pow(2, zoom);
  const targetLengthMeters = Math.max(
    4.8,
    Math.min(24000, metersPerPx * 40)
  );
  const s = targetLengthMeters / 4.8;
  const hs = Math.max(1.0, s * 0.92);

  const theta = (headingDeg * Math.PI) / 180;
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);
  const latDegPerMeter = 1 / 111320;
  const lngDegPerMeter = 1 / (111320 * cosLat);

  const toLngLat = (along: number, across: number): [number, number] => {
    const a = along * s;
    const c = across * s;
    const eastMeters = a * sinT + c * cosT;
    const northMeters = a * cosT - c * sinT;
    return [
      pos.lng + eastMeters * lngDegPerMeter,
      pos.lat + northMeters * latDegPerMeter,
    ];
  };

  const features: Vehicle3DFeature[] = [];
  const pushPoly = (
    pts: [number, number][],
    baseUnits: number,
    heightUnits: number,
    color: string
  ) => {
    const ring = pts.map(([a, c]) => toLngLat(a, c));
    ring.push(ring[0]);
    features.push({
      type: 'Feature',
      properties: {
        color,
        base: Number((baseUnits * hs).toFixed(3)),
        height: Number((heightUnits * hs).toFixed(3)),
      },
      geometry: {
        type: 'Polygon',
        coordinates: [ring],
      },
    });
  };

  const pushChamferBox = (
    aMin: number,
    aMax: number,
    cMin: number,
    cMax: number,
    chamfer: number,
    baseUnits: number,
    heightUnits: number,
    color: string
  ) => {
    const ch = Math.min(
      chamfer,
      (aMax - aMin) * 0.4,
      (cMax - cMin) * 0.4
    );
    pushPoly(
      [
        [aMax, cMin + ch],
        [aMax, cMax - ch],
        [aMax - ch, cMax],
        [aMin + ch, cMax],
        [aMin, cMax - ch],
        [aMin, cMin + ch],
        [aMin + ch, cMin],
        [aMax - ch, cMin],
      ],
      baseUnits,
      heightUnits,
      color
    );
  };

  const pushRing = (
    rInner: number,
    rOuter: number,
    segments: number,
    baseUnits: number,
    heightUnits: number,
    color: string
  ) => {
    const outer: [number, number][] = [];
    const inner: [number, number][] = [];
    for (let i = 0; i < segments; i += 1) {
      const aOut = -(i / segments) * Math.PI * 2;
      outer.push(
        toLngLat(rOuter * Math.cos(aOut), rOuter * Math.sin(aOut))
      );
      const aIn = (i / segments) * Math.PI * 2;
      inner.push(
        toLngLat(rInner * Math.cos(aIn), rInner * Math.sin(aIn))
      );
    }
    outer.push(outer[0]);
    inner.push(inner[0]);
    features.push({
      type: 'Feature',
      properties: {
        color,
        base: Number((baseUnits * hs).toFixed(3)),
        height: Number((heightUnits * hs).toFixed(3)),
      },
      geometry: {
        type: 'Polygon',
        coordinates: [outer, inner],
      },
    });
  };

  if (vehicleCursor === 'car') {
    // 1. Road shadow & subtle forward headlight beams
    pushChamferBox(-2.45, 2.45, -1.26, 1.26, 0.36, 0, 0.06, '#020617');
    pushPoly(
      [
        [2.32, -0.88],
        [2.32, -0.48],
        [3.75, -0.34],
        [3.75, -1.16],
      ],
      0.04,
      0.1,
      '#fef08a'
    );
    pushPoly(
      [
        [2.32, 0.48],
        [2.32, 0.88],
        [3.75, 1.16],
        [3.75, 0.34],
      ],
      0.04,
      0.1,
      '#fef08a'
    );

    // 2. Four 3D tires + silver alloy rims
    const wheelSpecs: [number, number, number, number][] = [
      [0.88, 1.72, -1.24, -0.96],
      [0.88, 1.72, 0.96, 1.24],
      [-1.72, -0.88, -1.24, -0.96],
      [-1.72, -0.88, 0.96, 1.24],
    ];
    wheelSpecs.forEach(([aMin, aMax, cMin, cMax]) => {
      pushChamferBox(aMin, aMax, cMin, cMax, 0.08, 0.06, 0.84, '#0f172a');
      const rimCMin = cMin < 0 ? cMin - 0.02 : cMax - 0.06;
      const rimCMax = cMin < 0 ? cMin + 0.06 : cMax + 0.02;
      pushChamferBox(
        aMin + 0.16,
        aMax - 0.16,
        rimCMin,
        rimCMax,
        0.04,
        0.22,
        0.66,
        '#cbd5e1'
      );
    });

    // 3. White outer lower chassis trim
    pushChamferBox(-2.38, 2.38, -1.09, 1.09, 0.32, 0.14, 0.42, '#ffffff');

    // 4. Sculpted two-tone metallic car body (left illuminated, right shaded)
    pushPoly(
      [
        [2.32, 0],
        [2.28, -0.68],
        [1.96, -1.03],
        [-2.02, -1.03],
        [-2.3, -0.74],
        [-2.32, 0],
      ],
      0.42,
      1.24,
      '#38bdf8'
    );
    pushPoly(
      [
        [2.32, 0],
        [-2.32, 0],
        [-2.3, 0.74],
        [-2.02, 1.03],
        [1.96, 1.03],
        [2.28, 0.68],
      ],
      0.42,
      1.24,
      '#0284c7'
    );

    // 5. Front grille, dual LED headlights & rear red LED taillights
    pushChamferBox(2.22, 2.36, -0.44, 0.44, 0.05, 0.5, 0.96, '#0f172a');
    pushChamferBox(2.14, 2.35, -0.94, -0.54, 0.05, 0.58, 1.02, '#fef08a');
    pushChamferBox(2.14, 2.35, 0.54, 0.94, 0.05, 0.58, 1.02, '#fef08a');
    pushChamferBox(-2.35, -2.2, -0.94, -0.5, 0.05, 0.64, 1.08, '#ef4444');
    pushChamferBox(-2.35, -2.2, 0.5, 0.94, 0.05, 0.64, 1.08, '#ef4444');

    // 6. Sculpted hood bulge, trunk deck & rear aerodynamic spoiler
    pushPoly(
      [
        [2.1, -0.52],
        [2.1, 0.52],
        [0.82, 0.68],
        [0.82, -0.68],
      ],
      1.24,
      1.42,
      '#7dd3fc'
    );
    pushChamferBox(-2.12, -1.34, -0.8, 0.8, 0.14, 1.24, 1.38, '#0ea5e9');
    pushChamferBox(-2.28, -1.98, -0.98, 0.98, 0.06, 1.38, 1.6, '#0369a1');

    // 7. Dual side mirrors
    pushChamferBox(0.38, 0.64, -1.28, -1.0, 0.05, 1.04, 1.32, '#e0f2fe');
    pushChamferBox(0.38, 0.64, 1.0, 1.28, 0.05, 1.04, 1.32, '#bae6fd');

    // 8. Multi-tier sloped 3D dark-tinted cabin & pearl roof
    pushPoly(
      [
        [0.92, -0.78],
        [0.92, 0.78],
        [0.44, 0.88],
        [-1.18, 0.86],
        [-1.44, 0.72],
        [-1.44, -0.72],
        [-1.18, -0.86],
        [0.44, -0.88],
      ],
      1.24,
      1.66,
      '#0f172a'
    );
    pushPoly(
      [
        [0.64, -0.7],
        [0.64, 0.7],
        [0.24, 0.8],
        [-1.02, 0.78],
        [-1.24, 0.64],
        [-1.24, -0.64],
        [-1.02, -0.78],
        [0.24, -0.8],
      ],
      1.66,
      2.02,
      '#1e293b'
    );
    pushChamferBox(-1.06, 0.42, -0.72, 0.72, 0.14, 2.02, 2.22, '#f8fafc');
    pushChamferBox(-0.84, 0.22, -0.52, 0.52, 0.1, 2.22, 2.32, '#0284c7');
  } else {
    // Sleek, Sculpted & Glossy 3D GPS Navigation Arrow ("mais bonita")
    const sampleQuadBezier = (
      p0: [number, number],
      p1: [number, number],
      p2: [number, number],
      steps: number
    ): [number, number][] => {
      const pts: [number, number][] = [];
      for (let i = 0; i <= steps; i += 1) {
        const t = i / steps;
        const inv = 1 - t;
        pts.push([
          inv * inv * p0[0] + 2 * inv * t * p1[0] + t * t * p2[0],
          inv * inv * p0[1] + 2 * inv * t * p1[1] + t * t * p2[1],
        ]);
      }
      return pts;
    };

    const buildCurvedChevronHalf = (
      side: -1 | 1,
      tipA: number,
      wingA: number,
      wingC: number,
      notchA: number,
      ctrlLeadA: number,
      ctrlLeadC: number
    ): [number, number][] => {
      const lead = sampleQuadBezier(
        [tipA, 0],
        [ctrlLeadA, side * ctrlLeadC],
        [wingA, side * wingC],
        7
      );
      const wingTip = sampleQuadBezier(
        [wingA, side * wingC],
        [wingA - 0.24, side * (wingC + 0.08)],
        [wingA + 0.08, side * (wingC * 0.84)],
        3
      );
      const tail = sampleQuadBezier(
        [wingA + 0.08, side * (wingC * 0.84)],
        [notchA - 0.14, side * (wingC * 0.42)],
        [notchA, 0],
        6
      );
      const all = [...lead, ...wingTip.slice(1), ...tail.slice(1)];
      return side === -1 ? all : [...all].reverse();
    };

    // 1. Multi-halo precision GPS compass ring + cardinal index ticks
    pushRing(2.68, 2.86, 40, 0, 0.03, '#0369a1');
    pushRing(2.5, 2.68, 40, 0.015, 0.07, '#0ea5e9');
    pushRing(2.38, 2.5, 40, 0.03, 0.1, '#7dd3fc');
    pushRing(2.31, 2.38, 40, 0.04, 0.11, '#f0f9ff');
    // Forward cardinal pointer + lateral & rear micro-ticks
    pushPoly(
      [
        [3.04, 0],
        [2.56, 0.24],
        [2.64, 0],
        [2.56, -0.24],
      ],
      0.04,
      0.14,
      '#ffffff'
    );
    pushPoly(
      [
        [0.09, 2.56],
        [0.09, 2.84],
        [-0.09, 2.84],
        [-0.09, 2.56],
      ],
      0.03,
      0.1,
      '#bae6fd'
    );
    pushPoly(
      [
        [0.09, -2.56],
        [0.09, -2.84],
        [-0.09, -2.84],
        [-0.09, -2.56],
      ],
      0.03,
      0.1,
      '#bae6fd'
    );
    pushPoly(
      [
        [-2.56, 0.09],
        [-2.84, 0.09],
        [-2.84, -0.09],
        [-2.56, -0.09],
      ],
      0.03,
      0.1,
      '#bae6fd'
    );

    // 2. Soft directional cast shadow on asphalt
    const shadowPts = [
      ...buildCurvedChevronHalf(-1, 2.42, -2.06, 2.06, -1.08, 0.46, 1.16),
      ...buildCurvedChevronHalf(1, 2.42, -2.06, 2.06, -1.08, 0.46, 1.16).slice(
        1,
        -1
      ),
    ].map(([a, c]): [number, number] => [a - 0.24, c + 0.24]);
    pushPoly(shadowPts, 0, 0.03, '#020617');

    // 3. Hovering anodized titanium underbody (clean air gap 0.11..0.36)
    pushPoly(
      buildCurvedChevronHalf(-1, 2.48, -1.94, 1.94, -0.98, 0.48, 1.08),
      0.36,
      0.7,
      '#1e293b'
    );
    pushPoly(
      buildCurvedChevronHalf(1, 2.48, -1.94, 1.94, -0.98, 0.48, 1.08),
      0.36,
      0.7,
      '#0f172a'
    );

    // 4. Glossy pearl-ceramic & brushed silver outer rim collar
    pushPoly(
      buildCurvedChevronHalf(-1, 2.62, -2.08, 2.08, -1.06, 0.5, 1.18),
      0.7,
      1.06,
      '#ffffff'
    );
    pushPoly(
      buildCurvedChevronHalf(1, 2.62, -2.08, 2.08, -1.06, 0.5, 1.18),
      0.7,
      1.06,
      '#e2e8f0'
    );

    // 5. Lower sculpted sapphire-to-sky aerodynamic wing hull
    pushPoly(
      buildCurvedChevronHalf(-1, 2.5, -1.88, 1.84, -0.99, 0.48, 1.06),
      1.06,
      1.52,
      '#38bdf8'
    );
    pushPoly(
      buildCurvedChevronHalf(1, 2.5, -1.88, 1.84, -0.99, 0.48, 1.06),
      1.06,
      1.46,
      '#0284c7'
    );

    // 6. Mid contoured electric-azure wing facets
    pushPoly(
      buildCurvedChevronHalf(-1, 2.42, -1.54, 1.34, -0.92, 0.52, 0.8),
      1.52,
      1.98,
      '#7dd3fc'
    );
    pushPoly(
      buildCurvedChevronHalf(1, 2.42, -1.54, 1.34, -0.92, 0.52, 0.8),
      1.46,
      1.9,
      '#0ea5e9'
    );

    // 7. Upper luminous ice-cyan bevel
    pushPoly(
      buildCurvedChevronHalf(-1, 2.34, -1.22, 0.8, -0.86, 0.58, 0.5),
      1.98,
      2.4,
      '#bae6fd'
    );
    pushPoly(
      buildCurvedChevronHalf(1, 2.34, -1.22, 0.8, -0.86, 0.58, 0.5),
      1.9,
      2.32,
      '#38bdf8'
    );

    // 8. Tapered crystal-diamond dorsal crest + glowing nose tip
    pushPoly(
      [
        [2.34, 0],
        [0.7, 0.25],
        [-0.78, 0.09],
        [-0.86, 0],
        [-0.78, -0.09],
        [0.7, -0.25],
      ],
      2.32,
      2.84,
      '#ffffff'
    );
    pushPoly(
      [
        [2.38, 0],
        [1.82, 0.14],
        [1.56, 0],
        [1.82, -0.14],
      ],
      2.82,
      2.94,
      '#e0f2fe'
    );

    // 9. Luminous cyan-aquamarine stern thruster crystal in the rear V-arch
    pushPoly(
      [
        [-0.96, 0],
        [-1.2, 0.34],
        [-1.38, 0],
        [-1.2, -0.34],
      ],
      0.86,
      1.42,
      '#06b6d4'
    );
    pushPoly(
      [
        [-1.02, 0],
        [-1.18, 0.18],
        [-1.3, 0],
        [-1.18, -0.18],
      ],
      1.3,
      1.62,
      '#cffafe'
    );
  }

  return {type: 'FeatureCollection', features};
}

function buildVehicleInnerHtml({
  showProfileSphere,
  userPhotoUrl,
  userInitials,
  userDisplayName,
  streetName,
}: {
  showProfileSphere: boolean;
  userPhotoUrl: string | null;
  userInitials: string;
  userDisplayName: string | null;
  vehicleCursor?: VehicleCursorStyle;
  headingRelDeg?: number;
  streetName: string | null;
}): string {
  // When profile sphere is off, the 3D Arrow / 3D Car renders directly on the MapLibre fill-extrusion layer;
  // keep a transparent anchor so streetPill stays cleanly positioned right beneath the 3D model.
  const avatarContent = showProfileSphere
    ? userPhotoUrl
      ? `<div style="width:46px;height:46px;border-radius:9999px;border:2.5px solid #ffffff;box-shadow:0 8px 22px rgba(2,132,199,0.45);overflow:hidden;background:#0284c7;display:flex;align-items:center;justify-content:center;">
           <img src="${escapeHtml(userPhotoUrl)}" alt="${escapeHtml(userDisplayName || 'Perfil')}" style="width:100%;height:100%;object-fit:cover;" referrerpolicy="no-referrer" />
         </div>`
      : `<div style="width:46px;height:46px;border-radius:9999px;border:2.5px solid #ffffff;box-shadow:0 8px 22px rgba(2,132,199,0.45);background:linear-gradient(135deg,#0ea5e9,#0369a1);color:#ffffff;font-weight:800;font-size:15px;display:flex;align-items:center;justify-content:center;font-family:'Plus Jakarta Sans',sans-serif;">
           ${escapeHtml(userInitials)}
         </div>`
    : `<div style="width:48px;height:48px;pointer-events:none;"></div>`;

  const streetPill = streetName
    ? `<div style="position:absolute;top:calc(100% + 5px);left:50%;transform:translateX(-50%);white-space:nowrap;max-width:240px;overflow:hidden;text-overflow:ellipsis;padding:4px 12px;border-radius:9999px;background:rgba(15,23,42,0.88);backdrop-filter:blur(10px);color:#f8fafc;border:1px solid rgba(56,189,248,0.35);font-family:'Plus Jakarta Sans',sans-serif;font-size:11px;font-weight:700;letter-spacing:0.01em;box-shadow:0 6px 18px rgba(2,6,23,0.38);pointer-events:none;">
         ${escapeHtml(streetName)}
       </div>`
    : '';

  return `<div style="position:relative;display:flex;align-items:center;justify-content:center;">${avatarContent}${streetPill}</div>`;
}

export function MapLibreView({
  defaultCenter,
  viewMode,
  layers,
  activePosition,
  activeHeading,
  followGps,
  onStopFollowGps,
  origin,
  destination,
  routes,
  selectedRoute,
  onSelectRoute,
  isNavigating,
  destInfoOpen,
  onSetDestInfoOpen,
  onMapClick,
  onStartNavigation,
  onRemoveDestination,
  roadReports,
  onConfirmReport,
  onRemoveReport,
  controllerRef,
  showProfileSphere,
  userPhotoUrl,
  userInitials,
  userDisplayName,
  vehicleCursor = 'arrow',
  currentStreetName,
  customRoads,
  visibleRoadTypes,
  currentUserId = null,
  isDrawingRoad,
  editingRoadId = null,
  connectedRoadName = null,
  draftRoadPoints,
  draftRoadType,
  draftRoadLabel = '',
  draftRoadOneWay = false,
  draftRoadRealistic = false,
  onAddDraftPoint,
  onUpdateDraftPoint,
  onRemoveDraftPoint,
  onStartEditCustomRoad,
  onStartBranchFromRoad,
  onToggleRoadOneWay,
  onToggleRoadRealistic,
  onFocusCustomRoadAsDestination,
  onDeleteCustomRoad,
  savedPlaces,
  onSelectSavedPlace,
  onRemoveSavedPlace,
  onSaveDestinationSpot,
  publicPlaces,
  placeCategoryFilter = 'all',
  onRouteToPublicPlace,
  onDeletePublicPlace,
  isAddingPlace,
  draftPlaceCoords,
  draftPlaceLabel = '',
  draftPlaceCategory,
  onPickPlaceCoords,
  mapRegions,
  regionTypeFilter = 'all',
  onRouteToMapRegion,
  onFocusMapRegion,
  onDeleteMapRegion,
  isAddingRegion,
  draftRegionCoords,
  draftRegionName = '',
  draftRegionType,
  draftRegionRadiusMeters,
  onPickRegionCoords,
  mapBuildings,
  onRouteToMapBuilding,
  onFocusMapBuilding,
  onCopyMapBuilding,
  onDeleteMapBuilding,
  isAddingBuilding,
  isPastingBuilding = false,
  draftBuildingCoords,
  draftBuildingName = '',
  draftBuildingType,
  draftBuildingWidthMeters,
  draftBuildingDepthMeters,
  draftBuildingHeightMeters,
  draftBuildingRotationDeg,
  draftBuildingColor,
  onPickBuildingCoords,
  onSaveDraftBuilding,
  mapWaterways,
  onRouteToMapWaterway,
  onFocusMapWaterway,
  onDeleteMapWaterway,
  isDrawingWaterway,
  draftWaterType,
  draftWaterName = '',
  draftWaterWidthMeters,
  draftWaterPoints,
  onAddWaterwayPoint,
  onUpdateWaterwayPoint,
  onRemoveWaterwayPoint,
  onSaveDraftWaterway,
  mapCrosswalks,
  isAddingCrosswalk,
  draftCrosswalkCoords,
  draftCrosswalkBearingDeg,
  draftCrosswalkWidthMeters,
  draftCrosswalkName = '',
  onPickCrosswalkCoords,
  onSaveDraftCrosswalk,
  onRotateMapCrosswalk,
  onRouteToMapCrosswalk,
  onDeleteMapCrosswalk,
  mapTolls,
  isAddingToll,
  draftTollCoords,
  draftTollBearingDeg,
  draftTollWidthMeters,
  draftTollLanesCount,
  draftTollFeeAmount,
  draftTollName = '',
  onPickTollCoords,
  onSaveDraftToll,
  onRotateMapToll,
  onRouteToMapToll,
  onDeleteMapToll,
  mapRoundabouts,
  isAddingRoundabout,
  draftRoundaboutCoords,
  draftRoundaboutOuterMeters,
  draftRoundaboutInnerMeters,
  draftRoundaboutLanesCount,
  draftRoundaboutName = '',
  onPickRoundaboutCoords,
  onSaveDraftRoundabout,
  onRouteToMapRoundabout,
  onDeleteMapRoundabout,
  mapBridges,
  isAddingBridge,
  draftBridgeCoords,
  draftBridgeType,
  draftBridgeBearingDeg,
  draftBridgeLengthMeters,
  draftBridgeWidthMeters,
  draftBridgeClearanceMeters,
  draftBridgeName = '',
  onPickBridgeCoords,
  onSaveDraftBridge,
  onRotateMapBridge,
  onRouteToMapBridge,
  onDeleteMapBridge,
  mapStreetLights,
  isAddingStreetLight,
  draftStreetLightCoords,
  draftStreetLightStyle,
  draftStreetLightBearingDeg,
  draftStreetLightHeightMeters,
  draftStreetLightName = '',
  onPickStreetLightCoords,
  onSaveDraftStreetLight,
  onRotateMapStreetLight,
  onDeleteMapStreetLight,
}: MapLibreViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [styleLoadedTick, setStyleLoadedTick] = useState(0);

  const vehicleMarkerRef = useRef<maplibregl.Marker | null>(null);
  const vehicleElRef = useRef<HTMLDivElement | null>(null);
  const originMarkerRef = useRef<maplibregl.Marker | null>(null);
  const destMarkerRef = useRef<maplibregl.Marker | null>(null);
  const destPopupRef = useRef<maplibregl.Popup | null>(null);
  const roadPopupRef = useRef<maplibregl.Popup | null>(null);
  const savedPlacePopupRef = useRef<maplibregl.Popup | null>(null);
  const publicPlacePopupRef = useRef<maplibregl.Popup | null>(null);
  const regionPopupRef = useRef<maplibregl.Popup | null>(null);
  const buildingPopupRef = useRef<maplibregl.Popup | null>(null);
  const waterwayPopupRef = useRef<maplibregl.Popup | null>(null);
  const crosswalkPopupRef = useRef<maplibregl.Popup | null>(null);
  const tollPopupRef = useRef<maplibregl.Popup | null>(null);
  const roundaboutPopupRef = useRef<maplibregl.Popup | null>(null);
  const bridgePopupRef = useRef<maplibregl.Popup | null>(null);
  const streetLightPopupRef = useRef<maplibregl.Popup | null>(null);
  const draftPlaceMarkerRef = useRef<maplibregl.Marker | null>(null);
  const draftRegionMarkerRef = useRef<maplibregl.Marker | null>(null);
  const draftBuildingMarkerRef = useRef<maplibregl.Marker | null>(null);
  const draftCrosswalkMarkerRef = useRef<maplibregl.Marker | null>(null);
  const draftTollMarkerRef = useRef<maplibregl.Marker | null>(null);
  const draftRoundaboutMarkerRef = useRef<maplibregl.Marker | null>(null);
  const draftBridgeMarkerRef = useRef<maplibregl.Marker | null>(null);
  const draftStreetLightMarkerRef = useRef<maplibregl.Marker | null>(null);
  const savedPlaceMarkersRef = useRef<maplibregl.Marker[]>([]);
  const publicPlaceMarkersRef = useRef<maplibregl.Marker[]>([]);
  const draftNodeMarkersRef = useRef<maplibregl.Marker[]>([]);
  const waterwayDraftNodeMarkersRef = useRef<maplibregl.Marker[]>([]);
  const reportMarkersRef = useRef<maplibregl.Marker[]>([]);
  const orbitRafRef = useRef<number | null>(null);
  const hoverPreviewPointRef = useRef<Coordinates | null>(null);

  const latestPropsRef = useRef({
    isDrawingRoad,
    isAddingPlace,
    isAddingRegion,
    isAddingBuilding,
    isDrawingWaterway,
    isAddingCrosswalk,
    isAddingToll,
    isAddingRoundabout,
    isAddingBridge,
    isAddingStreetLight,
    editingRoadId,
    isNavigating,
    onMapClick,
    onAddDraftPoint,
    onUpdateDraftPoint,
    onRemoveDraftPoint,
    onStartEditCustomRoad,
    onStartBranchFromRoad,
    onToggleRoadOneWay,
    onToggleRoadRealistic,
    onPickPlaceCoords,
    onPickRegionCoords,
    onPickBuildingCoords,
    onPickCrosswalkCoords,
    onPickTollCoords,
    onPickRoundaboutCoords,
    onPickBridgeCoords,
    onPickStreetLightCoords,
    onAddWaterwayPoint,
    onUpdateWaterwayPoint,
    onRemoveWaterwayPoint,
    onSelectSavedPlace,
    onRemoveSavedPlace,
    onSaveDestinationSpot,
    onRouteToPublicPlace,
    onDeletePublicPlace,
    onRouteToMapRegion,
    onFocusMapRegion,
    onDeleteMapRegion,
    onRouteToMapBuilding,
    onFocusMapBuilding,
    onCopyMapBuilding,
    onDeleteMapBuilding,
    onRouteToMapWaterway,
    onFocusMapWaterway,
    onDeleteMapWaterway,
    onRotateMapCrosswalk,
    onRouteToMapCrosswalk,
    onDeleteMapCrosswalk,
    onRotateMapToll,
    onRouteToMapToll,
    onDeleteMapToll,
    onRouteToMapRoundabout,
    onDeleteMapRoundabout,
    onRotateMapBridge,
    onRouteToMapBridge,
    onDeleteMapBridge,
    onRotateMapStreetLight,
    onDeleteMapStreetLight,
    onStopFollowGps,
    onSelectRoute,
    onSetDestInfoOpen,
    onStartNavigation,
    onRemoveDestination,
    onConfirmReport,
    onRemoveReport,
    onFocusCustomRoadAsDestination,
    onDeleteCustomRoad,
    customRoads,
    visibleRoadTypes,
    mapRegions,
    regionTypeFilter,
    isAddingRegionDraft: {
      coords: draftRegionCoords,
      name: draftRegionName,
      regionType: draftRegionType,
      radiusMeters: draftRegionRadiusMeters,
    },
    mapBuildings,
    isAddingBuildingDraft: {
      coords: draftBuildingCoords,
      name: draftBuildingName,
      buildingType: draftBuildingType,
      widthMeters: draftBuildingWidthMeters,
      depthMeters: draftBuildingDepthMeters,
      heightMeters: draftBuildingHeightMeters,
      rotationDeg: draftBuildingRotationDeg,
      color: draftBuildingColor,
    },
    mapWaterways,
    waterwayDraft: {
      waterType: draftWaterType,
      name: draftWaterName,
      widthMeters: draftWaterWidthMeters,
      points: draftWaterPoints,
    },
    mapCrosswalks,
    crosswalkDraft: {
      coords: draftCrosswalkCoords,
      bearingDeg: draftCrosswalkBearingDeg,
      widthMeters: draftCrosswalkWidthMeters,
      name: draftCrosswalkName,
    },
    mapTolls,
    tollDraft: {
      coords: draftTollCoords,
      bearingDeg: draftTollBearingDeg,
      widthMeters: draftTollWidthMeters,
      lanesCount: draftTollLanesCount,
      feeAmount: draftTollFeeAmount,
      name: draftTollName,
    },
    mapRoundabouts,
    roundaboutDraft: {
      coords: draftRoundaboutCoords,
      outerRadiusMeters: draftRoundaboutOuterMeters,
      innerRadiusMeters: draftRoundaboutInnerMeters,
      lanesCount: draftRoundaboutLanesCount,
      name: draftRoundaboutName,
    },
    mapBridges,
    bridgeDraft: {
      coords: draftBridgeCoords,
      bridgeType: draftBridgeType,
      bearingDeg: draftBridgeBearingDeg,
      lengthMeters: draftBridgeLengthMeters,
      widthMeters: draftBridgeWidthMeters,
      clearanceMeters: draftBridgeClearanceMeters,
      name: draftBridgeName,
    },
    mapStreetLights,
    streetLightDraft: {
      coords: draftStreetLightCoords,
      lightStyle: draftStreetLightStyle,
      bearingDeg: draftStreetLightBearingDeg,
      heightMeters: draftStreetLightHeightMeters,
      name: draftStreetLightName,
    },
    currentUserId,
    routes,
    selectedRoute,
    draftRoadPoints,
    draftRoadType,
    draftRoadLabel,
    draftRoadOneWay,
    draftRoadRealistic,
    darkMode: layers.darkMode,
    mapType: layers.mapType,
    viewMode,
    activePosition,
    activeHeading,
    showProfileSphere,
    userPhotoUrl,
    userInitials,
    userDisplayName,
    vehicleCursor,
    currentStreetName,
  });

  latestPropsRef.current = {
    isDrawingRoad,
    isAddingPlace,
    isAddingRegion,
    isAddingBuilding,
    isDrawingWaterway,
    isAddingCrosswalk,
    isAddingToll,
    isAddingRoundabout,
    isAddingBridge,
    isAddingStreetLight,
    editingRoadId,
    isNavigating,
    onMapClick,
    onAddDraftPoint,
    onUpdateDraftPoint,
    onRemoveDraftPoint,
    onStartEditCustomRoad,
    onStartBranchFromRoad,
    onToggleRoadOneWay,
    onToggleRoadRealistic,
    onPickPlaceCoords,
    onPickRegionCoords,
    onPickBuildingCoords,
    onPickCrosswalkCoords,
    onPickTollCoords,
    onPickRoundaboutCoords,
    onPickBridgeCoords,
    onPickStreetLightCoords,
    onAddWaterwayPoint,
    onUpdateWaterwayPoint,
    onRemoveWaterwayPoint,
    onSelectSavedPlace,
    onRemoveSavedPlace,
    onSaveDestinationSpot,
    onRouteToPublicPlace,
    onDeletePublicPlace,
    onRouteToMapRegion,
    onFocusMapRegion,
    onDeleteMapRegion,
    onRouteToMapBuilding,
    onFocusMapBuilding,
    onCopyMapBuilding,
    onDeleteMapBuilding,
    onRouteToMapWaterway,
    onFocusMapWaterway,
    onDeleteMapWaterway,
    onRotateMapCrosswalk,
    onRouteToMapCrosswalk,
    onDeleteMapCrosswalk,
    onRotateMapToll,
    onRouteToMapToll,
    onDeleteMapToll,
    onRouteToMapRoundabout,
    onDeleteMapRoundabout,
    onRotateMapBridge,
    onRouteToMapBridge,
    onDeleteMapBridge,
    onRotateMapStreetLight,
    onDeleteMapStreetLight,
    onStopFollowGps,
    onSelectRoute,
    onSetDestInfoOpen,
    onStartNavigation,
    onRemoveDestination,
    onConfirmReport,
    onRemoveReport,
    onFocusCustomRoadAsDestination,
    onDeleteCustomRoad,
    customRoads,
    visibleRoadTypes,
    mapRegions,
    regionTypeFilter,
    isAddingRegionDraft: {
      coords: draftRegionCoords,
      name: draftRegionName,
      regionType: draftRegionType,
      radiusMeters: draftRegionRadiusMeters,
    },
    mapBuildings,
    isAddingBuildingDraft: {
      coords: draftBuildingCoords,
      name: draftBuildingName,
      buildingType: draftBuildingType,
      widthMeters: draftBuildingWidthMeters,
      depthMeters: draftBuildingDepthMeters,
      heightMeters: draftBuildingHeightMeters,
      rotationDeg: draftBuildingRotationDeg,
      color: draftBuildingColor,
    },
    mapWaterways,
    waterwayDraft: {
      waterType: draftWaterType,
      name: draftWaterName,
      widthMeters: draftWaterWidthMeters,
      points: draftWaterPoints,
    },
    mapCrosswalks,
    crosswalkDraft: {
      coords: draftCrosswalkCoords,
      bearingDeg: draftCrosswalkBearingDeg,
      widthMeters: draftCrosswalkWidthMeters,
      name: draftCrosswalkName,
    },
    mapTolls,
    tollDraft: {
      coords: draftTollCoords,
      bearingDeg: draftTollBearingDeg,
      widthMeters: draftTollWidthMeters,
      lanesCount: draftTollLanesCount,
      feeAmount: draftTollFeeAmount,
      name: draftTollName,
    },
    mapRoundabouts,
    roundaboutDraft: {
      coords: draftRoundaboutCoords,
      outerRadiusMeters: draftRoundaboutOuterMeters,
      innerRadiusMeters: draftRoundaboutInnerMeters,
      lanesCount: draftRoundaboutLanesCount,
      name: draftRoundaboutName,
    },
    mapBridges,
    bridgeDraft: {
      coords: draftBridgeCoords,
      bridgeType: draftBridgeType,
      bearingDeg: draftBridgeBearingDeg,
      lengthMeters: draftBridgeLengthMeters,
      widthMeters: draftBridgeWidthMeters,
      clearanceMeters: draftBridgeClearanceMeters,
      name: draftBridgeName,
    },
    mapStreetLights,
    streetLightDraft: {
      coords: draftStreetLightCoords,
      lightStyle: draftStreetLightStyle,
      bearingDeg: draftStreetLightBearingDeg,
      heightMeters: draftStreetLightHeightMeters,
      name: draftStreetLightName,
    },
    currentUserId,
    routes,
    selectedRoute,
    draftRoadPoints,
    draftRoadType,
    draftRoadLabel,
    draftRoadOneWay,
    draftRoadRealistic,
    darkMode: layers.darkMode,
    mapType: layers.mapType,
    viewMode,
    activePosition,
    activeHeading,
    showProfileSphere,
    userPhotoUrl,
    userInitials,
    userDisplayName,
    vehicleCursor,
    currentStreetName,
  };

  const currentDarkRef = useRef<boolean>(layers.darkMode);
  const styleReadyRef = useRef<boolean>(false);
  const satelliteFallbackUsedRef = useRef<boolean>(false);
  const satelliteErrorCountRef = useRef<number>(0);
  const satelliteHasLoadedRef = useRef<boolean>(false);

  const openRoadPopup = (road: CustomRoad, lngLat: maplibregl.LngLat) => {
    const map = mapRef.current;
    if (!map) return;
    roadPopupRef.current?.remove();
    const meta = CUSTOM_ROAD_META[road.roadType] ?? CUSTOM_ROAD_META.rua;
    const ownerUid = latestPropsRef.current.currentUserId;
    const canDelete = !road.ownerId || (Boolean(ownerUid) && road.ownerId === ownerUid);
    const creatorLabel =
      !road.ownerId || (Boolean(ownerUid) && road.ownerId === ownerUid)
        ? 'Criada por você'
        : `Por ${road.creatorName || 'outro motorista'}`;
    const anchorOnRoad = snapPointToCustomRoads(
      {
        lat: Number(lngLat.lat.toFixed(6)),
        lng: Number(lngLat.lng.toFixed(6)),
      },
      [road],
      10000
    ).snapped;
    const directionLabel = road.oneWay ? '1 mão (Única →)' : '2 mãos (Dupla ⇄)';
    const realisticBadge = road.isRealistic
      ? '<span style="font-size:10px;font-weight:700;padding:2px 7px;border-radius:9999px;background:#1e293b;color:#facc15;">🛣️ Realista</span>'
      : '';
    const popupEl = document.createElement('div');
    popupEl.className = 'p-1 min-w-[245px] text-slate-900 space-y-2';
    popupEl.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:5px;flex-wrap:wrap;">
        <span style="font-size:11px;font-weight:700;padding:2px 8px;border-radius:9999px;background:#e0f2fe;color:#0369a1;">${escapeHtml(meta.label)}</span>
        ${realisticBadge}
        <span style="font-size:10px;font-weight:700;padding:2px 7px;border-radius:9999px;background:${road.oneWay ? '#fef3c7' : '#f1f5f9'};color:${road.oneWay ? '#b45309' : '#475569'};">${escapeHtml(directionLabel)}</span>
        <span style="font-size:12px;font-weight:800;color:#dc2626;border:2px solid #dc2626;border-radius:9999px;padding:1px 6px;">${road.speedLimitKmh} km/h</span>
      </div>
      <div style="font-size:14px;font-weight:700;color:#0f172a;">${escapeHtml(road.name)}</div>
      <div style="font-size:11px;color:#64748b;">Extensão: ${formatDistance(road.lengthMeters)} · ${escapeHtml(creatorLabel)}</div>
      <div style="display:flex;gap:6px;padding-top:4px;flex-wrap:wrap;">
        <button data-action="dest" style="flex:1;padding:6px 10px;border-radius:8px;background:#0284c7;color:#fff;font-size:12px;font-weight:600;border:none;cursor:pointer;">Ir para cá</button>
        <button data-action="branch" style="flex:1;padding:6px 10px;border-radius:8px;background:#059669;color:#fff;font-size:12px;font-weight:600;border:none;cursor:pointer;">Via na via</button>
        ${canDelete ? `<button data-action="toggle-oneway" style="width:100%;padding:6px 10px;border-radius:8px;background:${road.oneWay ? '#f1f5f9' : '#fef3c7'};color:${road.oneWay ? '#0f172a' : '#b45309'};font-size:12px;font-weight:700;border:1px solid ${road.oneWay ? '#cbd5e1' : '#fcd34d'};cursor:pointer;">${road.oneWay ? 'Deixar 2 mãos (⇄)' : 'Deixar 1 mão (→)'}</button>` : ''}
        ${canDelete ? `<button data-action="toggle-realistic" style="width:100%;padding:6px 10px;border-radius:8px;background:${road.isRealistic ? '#f1f5f9' : '#1e293b'};color:${road.isRealistic ? '#0f172a' : '#facc15'};font-size:12px;font-weight:700;border:1px solid ${road.isRealistic ? '#cbd5e1' : '#334155'};cursor:pointer;">${road.isRealistic ? 'Usar estilo clássico GPS' : '🛣️ Deixar rua realista'}</button>` : ''}
        ${canDelete ? '<button data-action="edit" style="flex:1;padding:6px 10px;border-radius:8px;background:#e0f2fe;color:#0369a1;font-size:12px;font-weight:600;border:none;cursor:pointer;">Editar</button>' : ''}
        ${canDelete ? '<button data-action="delete" style="padding:6px 10px;border-radius:8px;background:#fee2e2;color:#b91c1c;font-size:12px;font-weight:600;border:none;cursor:pointer;">Excluir</button>' : ''}
      </div>
    `;
    popupEl
      .querySelector('[data-action="dest"]')
      ?.addEventListener('click', () => {
        latestPropsRef.current.onFocusCustomRoadAsDestination(road);
        roadPopupRef.current?.remove();
      });
    popupEl
      .querySelector('[data-action="branch"]')
      ?.addEventListener('click', () => {
        latestPropsRef.current.onStartBranchFromRoad(road, anchorOnRoad);
        roadPopupRef.current?.remove();
      });
    popupEl
      .querySelector('[data-action="toggle-oneway"]')
      ?.addEventListener('click', () => {
        latestPropsRef.current.onToggleRoadOneWay?.(road);
        roadPopupRef.current?.remove();
      });
    popupEl
      .querySelector('[data-action="toggle-realistic"]')
      ?.addEventListener('click', () => {
        latestPropsRef.current.onToggleRoadRealistic?.(road);
        roadPopupRef.current?.remove();
      });
    popupEl
      .querySelector('[data-action="edit"]')
      ?.addEventListener('click', () => {
        latestPropsRef.current.onStartEditCustomRoad(road);
        roadPopupRef.current?.remove();
      });
    popupEl
      .querySelector('[data-action="delete"]')
      ?.addEventListener('click', () => {
        latestPropsRef.current.onDeleteCustomRoad(road.id);
        roadPopupRef.current?.remove();
      });

    roadPopupRef.current = new maplibregl.Popup({
      closeButton: true,
      offset: 10,
    })
      .setLngLat(lngLat)
      .setDOMContent(popupEl)
      .addTo(map);
  };

  const syncGridLayer = (map: maplibregl.Map) => {
    if (!styleReadyRef.current) return;
    const center = map.getCenter();
    const gridData = buildGridGeoJson(
      {lat: center.lat, lng: center.lng},
      map.getZoom()
    );
    const dark = latestPropsRef.current.darkMode;
    const isSat = latestPropsRef.current.mapType === 'satellite';

    const existingGrid = map.getSource('rotaviva-grid') as
      | maplibregl.GeoJSONSource
      | undefined;
    if (existingGrid) {
      existingGrid.setData(gridData);
      if (map.getLayer('rotaviva-grid-minor')) {
        map.setPaintProperty(
          'rotaviva-grid-minor',
          'line-color',
          dark ? '#14223d' : '#d6e1ed'
        );
        map.setLayoutProperty(
          'rotaviva-grid-minor',
          'visibility',
          isSat ? 'none' : 'visible'
        );
      }
      if (map.getLayer('rotaviva-grid-major')) {
        map.setPaintProperty(
          'rotaviva-grid-major',
          'line-color',
          dark ? '#1e355e' : '#bfd0e2'
        );
        map.setLayoutProperty(
          'rotaviva-grid-major',
          'visibility',
          isSat ? 'none' : 'visible'
        );
      }
    } else {
      map.addSource('rotaviva-grid', {
        type: 'geojson',
        data: gridData,
      });

      map.addLayer({
        id: 'rotaviva-grid-minor',
        type: 'line',
        source: 'rotaviva-grid',
        filter: ['==', ['get', 'major'], 0],
        layout: {visibility: isSat ? 'none' : 'visible'},
        paint: {
          'line-color': dark ? '#14223d' : '#d6e1ed',
          'line-width': 0.75,
          'line-opacity': dark ? 0.25 : 0.28,
        },
      });

      map.addLayer({
        id: 'rotaviva-grid-major',
        type: 'line',
        source: 'rotaviva-grid',
        filter: ['==', ['get', 'major'], 1],
        layout: {visibility: isSat ? 'none' : 'visible'},
        paint: {
          'line-color': dark ? '#1e355e' : '#bfd0e2',
          'line-width': 1,
          'line-opacity': dark ? 0.34 : 0.38,
        },
      });
    }
  };

  const updateDraftPreview = (
    map: maplibregl.Map,
    hoverCoords: Coordinates | null
  ) => {
    if (!styleReadyRef.current) return;
    const {
      isDrawingRoad: drawing,
      editingRoadId: editId,
      customRoads: roads,
      visibleRoadTypes: typeFilter,
      draftRoadPoints: draftPts,
      draftRoadType: draftType,
      draftRoadRealistic: draftRealistic,
    } = latestPropsRef.current;

    const previewSrc = map.getSource('rotaviva-draft-preview') as
      | maplibregl.GeoJSONSource
      | undefined;
    if (!previewSrc) return;

    if (!drawing || !hoverCoords) {
      previewSrc.setData({type: 'FeatureCollection', features: []});
      return;
    }

    const snapRoads = (
      typeFilter
        ? roads.filter((r) => typeFilter[r.roadType] !== false)
        : roads
    ).filter((r) => !editId || r.id !== editId);

    const {snapped, road: snappedRoad} = snapPointToCustomRoads(
      hoverCoords,
      snapRoads,
      28
    );
    const draftMeta = CUSTOM_ROAD_META[draftType] ?? CUSTOM_ROAD_META.rua;
    const previewColor = draftRealistic ? '#f59e0b' : draftMeta.color;
    const features: {
      type: 'Feature';
      properties: Record<string, unknown>;
      geometry:
        | {type: 'LineString'; coordinates: [number, number][]}
        | {type: 'Point'; coordinates: [number, number]};
    }[] = [];

    if (draftPts.length >= 1) {
      const last = draftPts[draftPts.length - 1];
      features.push({
        type: 'Feature',
        properties: {color: previewColor},
        geometry: {
          type: 'LineString',
          coordinates: [
            [last.lng, last.lat],
            [snapped.lng, snapped.lat],
          ],
        },
      });
    }

    features.push({
      type: 'Feature',
      properties: {
        isSnapped: snappedRoad ? 1 : 0,
        color: snappedRoad ? '#10b981' : previewColor,
      },
      geometry: {
        type: 'Point',
        coordinates: [snapped.lng, snapped.lat],
      },
    });

    previewSrc.setData({type: 'FeatureCollection', features});
  };

  const syncVehicle3DLayer = (map: maplibregl.Map) => {
    if (!styleReadyRef.current) return;
    const {
      activePosition: pos,
      activeHeading: heading,
      vehicleCursor: cursorStyle = 'arrow',
      showProfileSphere: sphere,
    } = latestPropsRef.current;

    const data = buildVehicle3DGeoJson(
      pos,
      heading,
      cursorStyle,
      map.getZoom(),
      sphere
    );

    const existingSrc = map.getSource('rotaviva-vehicle-3d') as
      | maplibregl.GeoJSONSource
      | undefined;
    if (existingSrc) {
      existingSrc.setData(data);
    } else {
      map.addSource('rotaviva-vehicle-3d', {
        type: 'geojson',
        data,
      });
      const beforeId = map.getLayer('rotaviva-buildings-labels-layer')
        ? 'rotaviva-buildings-labels-layer'
        : undefined;
      map.addLayer(
        {
          id: 'rotaviva-vehicle-3d',
          type: 'fill-extrusion',
          source: 'rotaviva-vehicle-3d',
          paint: {
            'fill-extrusion-color': ['get', 'color'],
            'fill-extrusion-height': ['get', 'height'],
            'fill-extrusion-base': ['get', 'base'],
            'fill-extrusion-opacity': 0.98,
            'fill-extrusion-vertical-gradient': true,
          },
        },
        beforeId
      );
    }
  };

  const syncGeoJsonData = (map: maplibregl.Map) => {
    if (!styleReadyRef.current) return;

    syncGridLayer(map);

    const {
      customRoads: roads,
      visibleRoadTypes: typeFilter,
      mapRegions: regionsList,
      regionTypeFilter: regFilter,
      isAddingRegion: addingRegion,
      isAddingRegionDraft: regionDraft,
      mapBuildings: buildingsList,
      isAddingBuilding: addingBuilding,
      isAddingBuildingDraft: buildingDraft,
      mapWaterways: waterwaysList,
      isDrawingWaterway: drawingWaterway,
      waterwayDraft,
      mapCrosswalks: crosswalksList,
      isAddingCrosswalk: addingCrosswalk,
      crosswalkDraft,
      mapTolls: tollsList,
      isAddingToll: addingToll,
      tollDraft,
      mapRoundabouts: roundaboutsList,
      isAddingRoundabout: addingRoundabout,
      roundaboutDraft,
      mapBridges: bridgesList,
      isAddingBridge: addingBridge,
      bridgeDraft,
      mapStreetLights: streetLightsList,
      isAddingStreetLight: addingStreetLight,
      streetLightDraft,
      isDrawingRoad: drawing,
      editingRoadId: editId,
      routes: allRoutes,
      selectedRoute: activeRoute,
      draftRoadPoints: draftPts,
      draftRoadType: draftType,
      draftRoadLabel: draftLabel,
      draftRoadOneWay: draftOneWay,
      draftRoadRealistic: draftRealistic,
      darkMode: dark,
    } = latestPropsRef.current;

    registerOneWayArrowImage(map);
    registerRealisticRoadImages(map);

    const visibleRegions =
      regFilter && regFilter !== 'all'
        ? regionsList.filter((r) => r.regionType === regFilter)
        : regionsList;
    const activeRegionDraft = addingRegion ? regionDraft : null;
    const regionZonesGeoJson = mapRegionsToZonesGeoJson(
      visibleRegions,
      activeRegionDraft
    );
    const regionLabelsGeoJson = mapRegionsToLabelsGeoJson(
      visibleRegions,
      activeRegionDraft
    );

    const existingZonesSrc = map.getSource('rotaviva-map-regions-zones') as
      | maplibregl.GeoJSONSource
      | undefined;
    if (existingZonesSrc) {
      existingZonesSrc.setData(regionZonesGeoJson);
    } else {
      map.addSource('rotaviva-map-regions-zones', {
        type: 'geojson',
        data: regionZonesGeoJson,
      });

      map.addLayer({
        id: 'rotaviva-map-regions-zones-fill',
        type: 'fill',
        source: 'rotaviva-map-regions-zones',
        paint: {
          'fill-color': ['get', 'color'],
          'fill-opacity': ['case', ['==', ['get', 'isDraft'], 1], 0.16, 0.11],
        },
      });

      map.addLayer({
        id: 'rotaviva-map-regions-zones-outline',
        type: 'line',
        source: 'rotaviva-map-regions-zones',
        paint: {
          'line-color': ['get', 'color'],
          'line-width': ['case', ['==', ['get', 'isDraft'], 1], 2.5, 1.6],
          'line-dasharray': [5, 3],
          'line-opacity': ['case', ['==', ['get', 'isDraft'], 1], 0.9, 0.58],
        },
      });
    }

    // 0b. Waterways (Rios, Lagos e Córregos) rendered below roads so bridges pass over water cleanly
    const activeWaterDraft = drawingWaterway ? waterwayDraft : null;
    const waterPolysGeoJson = mapWaterwaysToPolygonsGeoJson(
      waterwaysList,
      activeWaterDraft
    );
    const waterLinesGeoJson = mapWaterwaysToLinesGeoJson(
      waterwaysList,
      activeWaterDraft
    );
    const waterLabelsGeoJson = mapWaterwaysToLabelsGeoJson(
      waterwaysList,
      activeWaterDraft
    );

    const existingWaterPolySrc = map.getSource(
      'rotaviva-waterways-polygons'
    ) as maplibregl.GeoJSONSource | undefined;
    if (existingWaterPolySrc) {
      existingWaterPolySrc.setData(waterPolysGeoJson);
    } else {
      map.addSource('rotaviva-waterways-polygons', {
        type: 'geojson',
        data: waterPolysGeoJson,
      });

      map.addLayer({
        id: 'rotaviva-waterways-polygons-fill',
        type: 'fill',
        source: 'rotaviva-waterways-polygons',
        paint: {
          'fill-color': ['get', 'color'],
          'fill-opacity': ['case', ['==', ['get', 'isDraft'], 1], 0.62, 0.86],
        },
      });

      map.addLayer({
        id: 'rotaviva-waterways-polygons-shoreline',
        type: 'line',
        source: 'rotaviva-waterways-polygons',
        paint: {
          'line-color': ['get', 'shorelineColor'],
          'line-width': ['case', ['==', ['get', 'isDraft'], 1], 2.8, 2.2],
          'line-opacity': 0.92,
        },
      });
    }

    const existingWaterLineSrc = map.getSource('rotaviva-waterways-lines') as
      | maplibregl.GeoJSONSource
      | undefined;
    if (existingWaterLineSrc) {
      existingWaterLineSrc.setData(waterLinesGeoJson);
    } else {
      map.addSource('rotaviva-waterways-lines', {
        type: 'geojson',
        data: waterLinesGeoJson,
      });

      map.addLayer({
        id: 'rotaviva-waterways-lines-casing',
        type: 'line',
        source: 'rotaviva-waterways-lines',
        layout: {'line-join': 'round', 'line-cap': 'round'},
        paint: {
          'line-color': ['get', 'shorelineColor'],
          'line-width': [
            'interpolate',
            ['exponential', 2],
            ['zoom'],
            8,
            ['+', ['*', ['get', 'widthFactor'], 0.35], 1.8],
            12,
            ['+', ['*', ['get', 'widthFactor'], 0.7], 2.4],
            15,
            ['+', ['*', ['get', 'widthFactor'], 1.6], 3.4],
            17,
            ['+', ['*', ['get', 'widthFactor'], 3.2], 4.5],
            19,
            ['+', ['*', ['get', 'widthFactor'], 5.8], 5.8],
          ],
          'line-opacity': ['case', ['==', ['get', 'isDraft'], 1], 0.78, 0.94],
        },
      });

      map.addLayer({
        id: 'rotaviva-waterways-lines-fill',
        type: 'line',
        source: 'rotaviva-waterways-lines',
        layout: {'line-join': 'round', 'line-cap': 'round'},
        paint: {
          'line-color': ['get', 'color'],
          'line-width': [
            'interpolate',
            ['exponential', 2],
            ['zoom'],
            8,
            ['*', ['get', 'widthFactor'], 0.35],
            12,
            ['*', ['get', 'widthFactor'], 0.7],
            15,
            ['*', ['get', 'widthFactor'], 1.6],
            17,
            ['*', ['get', 'widthFactor'], 3.2],
            19,
            ['*', ['get', 'widthFactor'], 5.8],
          ],
          'line-opacity': ['case', ['==', ['get', 'isDraft'], 1], 0.85, 0.96],
        },
      });

      map.addLayer({
        id: 'rotaviva-waterways-lines-shimmer',
        type: 'line',
        source: 'rotaviva-waterways-lines',
        layout: {'line-join': 'round', 'line-cap': 'round'},
        paint: {
          'line-color': '#bae6fd',
          'line-width': [
            'interpolate',
            ['exponential', 2],
            ['zoom'],
            12,
            1.2,
            16,
            2.2,
            19,
            3.6,
          ],
          'line-dasharray': [3, 5],
          'line-opacity': ['case', ['==', ['get', 'isDraft'], 1], 0.35, 0.28],
        },
      });
    }

    const visibleRoads = (
      typeFilter ? roads.filter((r) => typeFilter[r.roadType] !== false) : roads
    ).filter((r) => !(drawing && editId && r.id === editId));

    const borderStrokeColor = dark ? '#cbd5e1' : '#0f172a';
    const realisticSidewalkEdgeColor = dark ? '#334155' : '#94a3b8';
    const realisticSidewalkColor = dark ? '#475569' : '#e2e8f0';
    const realisticCurbColor = dark ? '#020617' : '#0f172a';
    const realisticGutterColor = dark ? '#334155' : '#94a3b8';
    const realisticAsphaltLipColor = dark ? '#0b0f17' : '#1b212a';
    const realisticShoulderColor = dark ? '#cbd5e1' : '#f1f5f9';
    const realisticAsphaltColor = dark ? '#1b212b' : '#272f3b';
    const realisticWearColor = dark ? '#11161f' : '#1b212b';

    const crosswalksGeo = buildCrosswalksGeoJson(
      visibleRoads,
      crosswalksList,
      addingCrosswalk ? crosswalkDraft : null
    );

    // 1. Custom Roads source & layers (classic GPS ribbons + ultra-realistic multi-layer asphalt roads)
    const customRoadGeoJson = customRoadsToGeoJson(visibleRoads);
    const existingRoadsSrc = map.getSource('rotaviva-custom-roads') as
      | maplibregl.GeoJSONSource
      | undefined;
    if (existingRoadsSrc) {
      existingRoadsSrc.setData(customRoadGeoJson);
      if (map.getLayer('rotaviva-custom-roads-casing')) {
        map.setPaintProperty(
          'rotaviva-custom-roads-casing',
          'line-color',
          borderStrokeColor
        );
      }
      if (map.getLayer('rotaviva-custom-roads-realistic-sidewalk-edge')) {
        map.setPaintProperty(
          'rotaviva-custom-roads-realistic-sidewalk-edge',
          'line-color',
          realisticSidewalkEdgeColor
        );
      }
      if (map.getLayer('rotaviva-custom-roads-realistic-sidewalk')) {
        map.setPaintProperty(
          'rotaviva-custom-roads-realistic-sidewalk',
          'line-color',
          realisticSidewalkColor
        );
      }
      if (map.getLayer('rotaviva-custom-roads-realistic-curb')) {
        map.setPaintProperty(
          'rotaviva-custom-roads-realistic-curb',
          'line-color',
          realisticCurbColor
        );
      }
      if (map.getLayer('rotaviva-custom-roads-realistic-gutter')) {
        map.setPaintProperty(
          'rotaviva-custom-roads-realistic-gutter',
          'line-color',
          realisticGutterColor
        );
      }
      if (map.getLayer('rotaviva-custom-roads-realistic-asphalt-lip')) {
        map.setPaintProperty(
          'rotaviva-custom-roads-realistic-asphalt-lip',
          'line-color',
          realisticAsphaltLipColor
        );
      }
      if (map.getLayer('rotaviva-custom-roads-realistic-shoulder')) {
        map.setPaintProperty(
          'rotaviva-custom-roads-realistic-shoulder',
          'line-color',
          realisticShoulderColor
        );
      }
      if (map.getLayer('rotaviva-custom-roads-realistic-asphalt')) {
        map.setPaintProperty(
          'rotaviva-custom-roads-realistic-asphalt',
          'line-color',
          realisticAsphaltColor
        );
      }
      if (map.getLayer('rotaviva-custom-roads-realistic-wear')) {
        map.setPaintProperty(
          'rotaviva-custom-roads-realistic-wear',
          'line-color',
          realisticWearColor
        );
      }
      if (map.getLayer('rotaviva-custom-roads-realistic-center-double-gap')) {
        map.setPaintProperty(
          'rotaviva-custom-roads-realistic-center-double-gap',
          'line-color',
          realisticAsphaltColor
        );
      }

      const existingCwPadsSrc = map.getSource('rotaviva-crosswalks-pads') as
        | maplibregl.GeoJSONSource
        | undefined;
      existingCwPadsSrc?.setData(crosswalksGeo.padsGeoJson);
      const existingCwStripesSrc = map.getSource('rotaviva-crosswalks-stripes') as
        | maplibregl.GeoJSONSource
        | undefined;
      existingCwStripesSrc?.setData(crosswalksGeo.stripesGeoJson);
      const existingCwMarkersSrc = map.getSource('rotaviva-crosswalks-markers') as
        | maplibregl.GeoJSONSource
        | undefined;
      existingCwMarkersSrc?.setData(crosswalksGeo.markersGeoJson);
    } else {
      map.addSource('rotaviva-custom-roads', {
        type: 'geojson',
        data: customRoadGeoJson,
      });

      map.addLayer({
        id: 'rotaviva-custom-roads-casing',
        type: 'line',
        source: 'rotaviva-custom-roads',
        filter: ['!=', ['get', 'isRealistic'], 1],
        layout: {'line-join': 'round', 'line-cap': 'round'},
        paint: {
          'line-color': borderStrokeColor,
          'line-width': [
            'interpolate',
            ['exponential', 2],
            ['zoom'],
            8,
            ['+', ['*', ['get', 'width'], 0.45], 1.8],
            12,
            ['+', ['*', ['get', 'width'], 0.8], 2.5],
            15,
            ['+', ['*', ['get', 'width'], 2.0], 3.5],
            17,
            ['+', ['*', ['get', 'width'], 3.8], 4.5],
            19,
            ['+', ['*', ['get', 'width'], 6.8], 5.5],
          ],
          'line-opacity': 0.98,
        },
      });

      map.addLayer({
        id: 'rotaviva-custom-roads-fill',
        type: 'line',
        source: 'rotaviva-custom-roads',
        filter: ['!=', ['get', 'isRealistic'], 1],
        layout: {'line-join': 'round', 'line-cap': 'round'},
        paint: {
          'line-color': ['get', 'color'],
          'line-width': [
            'interpolate',
            ['exponential', 2],
            ['zoom'],
            8,
            ['*', ['get', 'width'], 0.45],
            12,
            ['*', ['get', 'width'], 0.8],
            15,
            ['*', ['get', 'width'], 2.0],
            17,
            ['*', ['get', 'width'], 3.8],
            19,
            ['*', ['get', 'width'], 6.8],
          ],
          'line-opacity': 0.98,
        },
      });

      // Ultra-Realistic Road Stack: Shadow -> Sidewalk + Concrete Slabs -> Curb -> Gutter -> Asphalt Lip -> Edge Line -> Textured Asphalt -> Tire Wear -> Markings & Arrows
      map.addLayer({
        id: 'rotaviva-custom-roads-realistic-shadow',
        type: 'line',
        source: 'rotaviva-custom-roads',
        filter: ['==', ['get', 'isRealistic'], 1],
        layout: {'line-join': 'round', 'line-cap': 'round'},
        paint: {
          'line-color': '#020617',
          'line-blur': 4,
          'line-width': [
            'interpolate',
            ['exponential', 2],
            ['zoom'],
            8,
            ['+', ['*', ['get', 'width'], 0.45], 4.8],
            12,
            ['+', ['*', ['get', 'width'], 0.8], 7.2],
            15,
            ['+', ['*', ['get', 'width'], 2.0], 12.2],
            17,
            ['+', ['*', ['get', 'width'], 3.8], 17.5],
            19,
            ['+', ['*', ['get', 'width'], 6.8], 24.5],
          ],
          'line-opacity': 0.25,
        },
      });

      map.addLayer({
        id: 'rotaviva-custom-roads-realistic-sidewalk-edge',
        type: 'line',
        source: 'rotaviva-custom-roads',
        filter: ['==', ['get', 'isRealistic'], 1],
        layout: {'line-join': 'round', 'line-cap': 'round'},
        paint: {
          'line-color': realisticSidewalkEdgeColor,
          'line-width': [
            'interpolate',
            ['exponential', 2],
            ['zoom'],
            8,
            ['+', ['*', ['get', 'width'], 0.45], 3.8],
            12,
            ['+', ['*', ['get', 'width'], 0.8], 5.8],
            15,
            ['+', ['*', ['get', 'width'], 2.0], 10.0],
            17,
            ['+', ['*', ['get', 'width'], 3.8], 14.8],
            19,
            ['+', ['*', ['get', 'width'], 6.8], 21.2],
          ],
          'line-opacity': 0.96,
        },
      });

      map.addLayer({
        id: 'rotaviva-custom-roads-realistic-sidewalk',
        type: 'line',
        source: 'rotaviva-custom-roads',
        filter: ['==', ['get', 'isRealistic'], 1],
        layout: {'line-join': 'round', 'line-cap': 'round'},
        paint: {
          'line-color': realisticSidewalkColor,
          'line-width': [
            'interpolate',
            ['exponential', 2],
            ['zoom'],
            8,
            ['+', ['*', ['get', 'width'], 0.45], 3.3],
            12,
            ['+', ['*', ['get', 'width'], 0.8], 5.0],
            15,
            ['+', ['*', ['get', 'width'], 2.0], 8.8],
            17,
            ['+', ['*', ['get', 'width'], 3.8], 13.2],
            19,
            ['+', ['*', ['get', 'width'], 6.8], 19.0],
          ],
          'line-opacity': 0.98,
        },
      });

      map.addLayer({
        id: 'rotaviva-custom-roads-realistic-sidewalk-tex',
        type: 'line',
        source: 'rotaviva-custom-roads',
        filter: ['==', ['get', 'isRealistic'], 1],
        minzoom: 14,
        layout: {'line-join': 'round', 'line-cap': 'round'},
        paint: {
          'line-pattern': 'rotaviva-sidewalk-paver',
          'line-width': [
            'interpolate',
            ['exponential', 2],
            ['zoom'],
            14,
            ['+', ['*', ['get', 'width'], 1.4], 7.0],
            15,
            ['+', ['*', ['get', 'width'], 2.0], 8.8],
            17,
            ['+', ['*', ['get', 'width'], 3.8], 13.2],
            19,
            ['+', ['*', ['get', 'width'], 6.8], 19.0],
          ],
          'line-opacity': 0.72,
        },
      });

      map.addLayer({
        id: 'rotaviva-custom-roads-realistic-curb',
        type: 'line',
        source: 'rotaviva-custom-roads',
        filter: ['==', ['get', 'isRealistic'], 1],
        layout: {'line-join': 'round', 'line-cap': 'round'},
        paint: {
          'line-color': realisticCurbColor,
          'line-width': [
            'interpolate',
            ['exponential', 2],
            ['zoom'],
            8,
            ['+', ['*', ['get', 'width'], 0.45], 2.1],
            12,
            ['+', ['*', ['get', 'width'], 0.8], 3.3],
            15,
            ['+', ['*', ['get', 'width'], 2.0], 5.6],
            17,
            ['+', ['*', ['get', 'width'], 3.8], 8.4],
            19,
            ['+', ['*', ['get', 'width'], 6.8], 11.8],
          ],
          'line-opacity': 0.98,
        },
      });

      map.addLayer({
        id: 'rotaviva-custom-roads-realistic-gutter',
        type: 'line',
        source: 'rotaviva-custom-roads',
        filter: ['==', ['get', 'isRealistic'], 1],
        layout: {'line-join': 'round', 'line-cap': 'round'},
        paint: {
          'line-color': realisticGutterColor,
          'line-width': [
            'interpolate',
            ['exponential', 2],
            ['zoom'],
            8,
            ['+', ['*', ['get', 'width'], 0.45], 1.6],
            12,
            ['+', ['*', ['get', 'width'], 0.8], 2.5],
            15,
            ['+', ['*', ['get', 'width'], 2.0], 4.3],
            17,
            ['+', ['*', ['get', 'width'], 3.8], 6.4],
            19,
            ['+', ['*', ['get', 'width'], 6.8], 9.0],
          ],
          'line-opacity': 0.95,
        },
      });

      map.addLayer({
        id: 'rotaviva-custom-roads-realistic-asphalt-lip',
        type: 'line',
        source: 'rotaviva-custom-roads',
        filter: ['==', ['get', 'isRealistic'], 1],
        layout: {'line-join': 'round', 'line-cap': 'round'},
        paint: {
          'line-color': realisticAsphaltLipColor,
          'line-width': [
            'interpolate',
            ['exponential', 2],
            ['zoom'],
            8,
            ['+', ['*', ['get', 'width'], 0.45], 1.3],
            12,
            ['+', ['*', ['get', 'width'], 0.8], 2.0],
            15,
            ['+', ['*', ['get', 'width'], 2.0], 3.5],
            17,
            ['+', ['*', ['get', 'width'], 3.8], 5.2],
            19,
            ['+', ['*', ['get', 'width'], 6.8], 7.2],
          ],
          'line-opacity': 0.98,
        },
      });

      map.addLayer({
        id: 'rotaviva-custom-roads-realistic-shoulder',
        type: 'line',
        source: 'rotaviva-custom-roads',
        filter: ['==', ['get', 'isRealistic'], 1],
        layout: {'line-join': 'round', 'line-cap': 'round'},
        paint: {
          'line-color': realisticShoulderColor,
          'line-width': [
            'interpolate',
            ['exponential', 2],
            ['zoom'],
            8,
            ['+', ['*', ['get', 'width'], 0.45], 1.0],
            12,
            ['+', ['*', ['get', 'width'], 0.8], 1.6],
            15,
            ['+', ['*', ['get', 'width'], 2.0], 2.8],
            17,
            ['+', ['*', ['get', 'width'], 3.8], 4.2],
            19,
            ['+', ['*', ['get', 'width'], 6.8], 6.0],
          ],
          'line-opacity': 0.96,
        },
      });

      map.addLayer({
        id: 'rotaviva-custom-roads-realistic-asphalt',
        type: 'line',
        source: 'rotaviva-custom-roads',
        filter: ['==', ['get', 'isRealistic'], 1],
        layout: {'line-join': 'round', 'line-cap': 'round'},
        paint: {
          'line-color': realisticAsphaltColor,
          'line-width': [
            'interpolate',
            ['exponential', 2],
            ['zoom'],
            8,
            ['+', ['*', ['get', 'width'], 0.45], 0.3],
            12,
            ['+', ['*', ['get', 'width'], 0.8], 0.7],
            15,
            ['+', ['*', ['get', 'width'], 2.0], 1.5],
            17,
            ['+', ['*', ['get', 'width'], 3.8], 2.5],
            19,
            ['+', ['*', ['get', 'width'], 6.8], 3.6],
          ],
          'line-opacity': 1,
        },
      });

      map.addLayer({
        id: 'rotaviva-custom-roads-realistic-asphalt-tex',
        type: 'line',
        source: 'rotaviva-custom-roads',
        filter: ['==', ['get', 'isRealistic'], 1],
        minzoom: 13.5,
        layout: {'line-join': 'round', 'line-cap': 'round'},
        paint: {
          'line-pattern': 'rotaviva-asphalt-grain',
          'line-width': [
            'interpolate',
            ['exponential', 2],
            ['zoom'],
            13.5,
            ['+', ['*', ['get', 'width'], 1.2], 1.1],
            15,
            ['+', ['*', ['get', 'width'], 2.0], 1.5],
            17,
            ['+', ['*', ['get', 'width'], 3.8], 2.5],
            19,
            ['+', ['*', ['get', 'width'], 6.8], 3.6],
          ],
          'line-opacity': 0.9,
        },
      });

      map.addLayer({
        id: 'rotaviva-custom-roads-realistic-wear',
        type: 'line',
        source: 'rotaviva-custom-roads',
        filter: ['==', ['get', 'isRealistic'], 1],
        minzoom: 14,
        layout: {'line-join': 'round', 'line-cap': 'round'},
        paint: {
          'line-color': realisticWearColor,
          'line-blur': 1.5,
          'line-width': [
            'interpolate',
            ['exponential', 2],
            ['zoom'],
            14,
            ['*', ['get', 'width'], 0.9],
            15,
            ['*', ['get', 'width'], 1.25],
            17,
            ['*', ['get', 'width'], 2.35],
            19,
            ['*', ['get', 'width'], 4.2],
          ],
          'line-opacity': 0.42,
        },
      });

      // Double yellow centerline ("faixa dupla amarela") on multi-lane realistic roads
      map.addLayer({
        id: 'rotaviva-custom-roads-realistic-center-double-yellow',
        type: 'line',
        source: 'rotaviva-custom-roads',
        filter: [
          'all',
          ['==', ['get', 'isRealistic'], 1],
          ['!=', ['get', 'oneWay'], 1],
          ['==', ['get', 'isMultiLane'], 1],
        ],
        layout: {'line-join': 'round', 'line-cap': 'butt'},
        paint: {
          'line-color': '#facc15',
          'line-width': [
            'interpolate',
            ['linear'],
            ['zoom'],
            11,
            1.4,
            14,
            2.2,
            16,
            3.2,
            19,
            4.6,
          ],
          'line-opacity': 0.96,
        },
      });

      map.addLayer({
        id: 'rotaviva-custom-roads-realistic-center-double-gap',
        type: 'line',
        source: 'rotaviva-custom-roads',
        filter: [
          'all',
          ['==', ['get', 'isRealistic'], 1],
          ['!=', ['get', 'oneWay'], 1],
          ['==', ['get', 'isMultiLane'], 1],
        ],
        layout: {'line-join': 'round', 'line-cap': 'butt'},
        paint: {
          'line-color': realisticAsphaltColor,
          'line-width': [
            'interpolate',
            ['linear'],
            ['zoom'],
            11,
            0.45,
            14,
            0.75,
            16,
            1.1,
            19,
            1.5,
          ],
          'line-opacity': 1,
        },
      });

      // Single dashed yellow centerline on standard 2-way realistic streets
      map.addLayer({
        id: 'rotaviva-custom-roads-realistic-center-twoway',
        type: 'line',
        source: 'rotaviva-custom-roads',
        filter: [
          'all',
          ['==', ['get', 'isRealistic'], 1],
          ['!=', ['get', 'oneWay'], 1],
          ['!=', ['get', 'isMultiLane'], 1],
        ],
        layout: {'line-join': 'round', 'line-cap': 'butt'},
        paint: {
          'line-color': '#facc15',
          'line-dasharray': [2.5, 2.2],
          'line-width': [
            'interpolate',
            ['linear'],
            ['zoom'],
            11,
            0.75,
            14,
            1.25,
            16,
            1.85,
            19,
            2.65,
          ],
          'line-opacity': 0.96,
        },
      });

      // White dashed lane separator on 1-way realistic streets
      map.addLayer({
        id: 'rotaviva-custom-roads-realistic-center-oneway',
        type: 'line',
        source: 'rotaviva-custom-roads',
        filter: [
          'all',
          ['==', ['get', 'isRealistic'], 1],
          ['==', ['get', 'oneWay'], 1],
        ],
        layout: {'line-join': 'round', 'line-cap': 'butt'},
        paint: {
          'line-color': '#f8fafc',
          'line-dasharray': [2.2, 2.4],
          'line-width': [
            'interpolate',
            ['linear'],
            ['zoom'],
            11,
            0.7,
            14,
            1.2,
            16,
            1.8,
            19,
            2.5,
          ],
          'line-opacity': 0.92,
        },
      });

      // Classic one-way GPS arrow icons on non-realistic roads
      map.addLayer({
        id: 'rotaviva-custom-roads-oneway',
        type: 'symbol',
        source: 'rotaviva-custom-roads',
        filter: [
          'all',
          ['==', ['get', 'oneWay'], 1],
          ['!=', ['get', 'isRealistic'], 1],
        ],
        layout: {
          'symbol-placement': 'line',
          'symbol-spacing': 64,
          'icon-image': 'rotaviva-oneway-arrow',
          'icon-size': [
            'interpolate',
            ['linear'],
            ['zoom'],
            12,
            0.55,
            16,
            0.85,
            19,
            1.05,
          ],
          'icon-rotation-alignment': 'map',
          'icon-pitch-alignment': 'map',
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
        },
      });

      // Painted thermoplastic white directional arrows on 1-way realistic asphalt roads
      map.addLayer({
        id: 'rotaviva-custom-roads-realistic-arrows',
        type: 'symbol',
        source: 'rotaviva-custom-roads',
        filter: [
          'all',
          ['==', ['get', 'oneWay'], 1],
          ['==', ['get', 'isRealistic'], 1],
        ],
        minzoom: 13.5,
        layout: {
          'symbol-placement': 'line',
          'symbol-spacing': 72,
          'icon-image': 'rotaviva-asphalt-arrow',
          'icon-size': [
            'interpolate',
            ['linear'],
            ['zoom'],
            13.5,
            0.55,
            16,
            0.9,
            19,
            1.35,
          ],
          'icon-rotation-alignment': 'map',
          'icon-pitch-alignment': 'map',
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
        },
      });

      // Pedestrian Crosswalks (Automatic on Realistic Roads + Manual Placeable Faixas)
      map.addSource('rotaviva-crosswalks-pads', {
        type: 'geojson',
        data: crosswalksGeo.padsGeoJson,
      });

      map.addLayer({
        id: 'rotaviva-crosswalks-pads-fill',
        type: 'fill',
        source: 'rotaviva-crosswalks-pads',
        paint: {
          'fill-color': [
            'case',
            ['==', ['get', 'isDraft'], 1],
            'rgba(250, 204, 21, 0.28)',
            ['==', ['get', 'isManual'], 1],
            'rgba(15, 23, 42, 0.2)',
            'rgba(15, 23, 42, 0.01)',
          ],
        },
      });

      map.addLayer({
        id: 'rotaviva-crosswalks-pads-outline',
        type: 'line',
        source: 'rotaviva-crosswalks-pads',
        filter: [
          'any',
          ['==', ['get', 'isManual'], 1],
          ['==', ['get', 'isDraft'], 1],
        ],
        paint: {
          'line-color': [
            'case',
            ['==', ['get', 'isDraft'], 1],
            '#facc15',
            '#38bdf8',
          ],
          'line-width': 1.6,
          'line-dasharray': [2, 2],
          'line-opacity': 0.85,
        },
      });

      map.addSource('rotaviva-crosswalks-stripes', {
        type: 'geojson',
        data: crosswalksGeo.stripesGeoJson,
      });

      map.addLayer({
        id: 'rotaviva-crosswalks-stripes-fill',
        type: 'fill',
        source: 'rotaviva-crosswalks-stripes',
        minzoom: 13,
        paint: {
          'fill-color': [
            'case',
            ['==', ['get', 'isDraft'], 1],
            '#fde047',
            '#f8fafc',
          ],
          'fill-opacity': [
            'interpolate',
            ['linear'],
            ['zoom'],
            13,
            0.25,
            14.5,
            0.96,
          ],
          'fill-outline-color': [
            'case',
            ['==', ['get', 'isDraft'], 1],
            'rgba(161, 98, 7, 0.45)',
            'rgba(15, 23, 42, 0.28)',
          ],
        },
      });

      map.addSource('rotaviva-crosswalks-markers', {
        type: 'geojson',
        data: crosswalksGeo.markersGeoJson,
      });

      map.addLayer({
        id: 'rotaviva-crosswalks-markers-circle',
        type: 'circle',
        source: 'rotaviva-crosswalks-markers',
        maxzoom: 15.2,
        paint: {
          'circle-radius': ['case', ['==', ['get', 'isDraft'], 1], 7, 5.5],
          'circle-color': [
            'case',
            ['==', ['get', 'isDraft'], 1],
            '#facc15',
            '#f8fafc',
          ],
          'circle-stroke-width': 2,
          'circle-stroke-color': '#0f172a',
          'circle-opacity': 0.92,
        },
      });

      map.addLayer({
        id: 'rotaviva-custom-roads-label',
        type: 'symbol',
        source: 'rotaviva-custom-roads',
        layout: {
          'symbol-placement': 'line',
          'symbol-spacing': 140,
          'text-field': ['get', 'name'],
          'text-font': ['Open Sans Semibold'],
          'text-size': [
            'interpolate',
            ['linear'],
            ['zoom'],
            11,
            10,
            15,
            12.5,
            17,
            14.5,
            19,
            16,
          ],
          'text-max-angle': 60,
          'text-padding': 2,
          'text-rotation-alignment': 'map',
          'text-pitch-alignment': 'map',
          'text-allow-overlap': false,
        },
        paint: {
          'text-color': [
            'case',
            ['==', ['get', 'isRealistic'], 1],
            '#ffffff',
            '#0f172a',
          ],
          'text-halo-color': [
            'case',
            ['==', ['get', 'isRealistic'], 1],
            '#0f172a',
            '#ffffff',
          ],
          'text-halo-width': 1.8,
          'text-halo-blur': 0.2,
        },
      });
    }

    // 2. Routes source & layers
    const routeFeatures = allRoutes
      .filter((r) => r.fullPath.length >= 2)
      .map((r) => ({
        type: 'Feature' as const,
        properties: {
          id: r.id,
          isSelected: r.id === activeRoute?.id ? 1 : 0,
        },
        geometry: {
          type: 'LineString' as const,
          coordinates: r.fullPath.map((p) => [p.lng, p.lat]),
        },
      }));

    const routeGeoJson = {
      type: 'FeatureCollection' as const,
      features: routeFeatures,
    };

    const existingRouteSrc = map.getSource('rotaviva-routes') as
      | maplibregl.GeoJSONSource
      | undefined;
    if (existingRouteSrc) {
      existingRouteSrc.setData(routeGeoJson);
    } else {
      map.addSource('rotaviva-routes', {
        type: 'geojson',
        data: routeGeoJson,
      });

      map.addLayer({
        id: 'rotaviva-routes-alt',
        type: 'line',
        source: 'rotaviva-routes',
        filter: ['==', ['get', 'isSelected'], 0],
        layout: {'line-join': 'round', 'line-cap': 'round'},
        paint: {
          'line-color': '#94a3b8',
          'line-width': 4.5,
          'line-opacity': 0.75,
        },
      });

      map.addLayer({
        id: 'rotaviva-routes-selected-glow',
        type: 'line',
        source: 'rotaviva-routes',
        filter: ['==', ['get', 'isSelected'], 1],
        layout: {'line-join': 'round', 'line-cap': 'round'},
        paint: {
          'line-color': '#0284c7',
          'line-width': 15,
          'line-opacity': 0.24,
        },
      });

      map.addLayer({
        id: 'rotaviva-routes-selected-casing',
        type: 'line',
        source: 'rotaviva-routes',
        filter: ['==', ['get', 'isSelected'], 1],
        layout: {'line-join': 'round', 'line-cap': 'round'},
        paint: {
          'line-color': '#0369a1',
          'line-width': 10,
          'line-opacity': 0.8,
        },
      });

      map.addLayer({
        id: 'rotaviva-routes-selected',
        type: 'line',
        source: 'rotaviva-routes',
        filter: ['==', ['get', 'isSelected'], 1],
        layout: {'line-join': 'round', 'line-cap': 'round'},
        paint: {
          'line-color': '#38bdf8',
          'line-width': 6,
          'line-opacity': 0.96,
        },
      });

      map.addLayer({
        id: 'rotaviva-routes-selected-core',
        type: 'line',
        source: 'rotaviva-routes',
        filter: ['==', ['get', 'isSelected'], 1],
        layout: {'line-join': 'round', 'line-cap': 'round'},
        paint: {
          'line-color': '#e0f2fe',
          'line-width': 1.8,
          'line-opacity': 0.72,
        },
      });
    }

    // 3. Existing junction/vertex nodes visible in Map Editor mode for snapping clarity
    const editorNodesGeoJson = drawing
      ? customRoadNodesToGeoJson(visibleRoads)
      : {type: 'FeatureCollection' as const, features: []};
    const existingNodesSrc = map.getSource('rotaviva-editor-nodes') as
      | maplibregl.GeoJSONSource
      | undefined;
    if (existingNodesSrc) {
      existingNodesSrc.setData(editorNodesGeoJson);
      if (map.getLayer('rotaviva-editor-nodes')) {
        map.setLayoutProperty(
          'rotaviva-editor-nodes',
          'visibility',
          drawing ? 'visible' : 'none'
        );
      }
    } else {
      map.addSource('rotaviva-editor-nodes', {
        type: 'geojson',
        data: editorNodesGeoJson,
      });

      map.addLayer({
        id: 'rotaviva-editor-nodes',
        type: 'circle',
        source: 'rotaviva-editor-nodes',
        layout: {visibility: drawing ? 'visible' : 'none'},
        paint: {
          'circle-radius': ['case', ['==', ['get', 'isEndpoint'], 1], 4.5, 3.5],
          'circle-color': '#ffffff',
          'circle-stroke-width': 1.8,
          'circle-stroke-color': ['get', 'color'],
          'circle-opacity': 0.92,
        },
      });
    }

    // 4. Draft road ribbon (matches classic ribbon or multi-layered realistic road)
    const draftMeta = CUSTOM_ROAD_META[draftType] ?? CUSTOM_ROAD_META.rua;
    const draftNameText = (draftLabel || draftMeta.label).trim();
    const draftFeatures: {
      type: 'Feature';
      properties: Record<string, unknown>;
      geometry: {type: 'LineString'; coordinates: [number, number][]};
    }[] = [];
    if (draftPts.length >= 2) {
      draftFeatures.push({
        type: 'Feature',
        properties: {
          color: draftMeta.color,
          width: draftMeta.width,
          name: draftNameText,
          oneWay: draftOneWay ? 1 : 0,
          isRealistic: draftRealistic ? 1 : 0,
          isMultiLane:
            draftType === 'avenida' ||
            draftType === 'rodovia' ||
            draftType === 'rodoanel'
              ? 1
              : 0,
        },
        geometry: {
          type: 'LineString',
          coordinates: draftPts.map((p) => [p.lng, p.lat]),
        },
      });
    }

    const draftGeoJson = {
      type: 'FeatureCollection' as const,
      features: draftFeatures,
    };

    const existingDraftSrc = map.getSource('rotaviva-draft-road') as
      | maplibregl.GeoJSONSource
      | undefined;
    if (existingDraftSrc) {
      existingDraftSrc.setData(draftGeoJson);
      if (map.getLayer('rotaviva-draft-corridor')) {
        map.setPaintProperty(
          'rotaviva-draft-corridor',
          'line-color',
          borderStrokeColor
        );
      }
      if (map.getLayer('rotaviva-draft-line')) {
        map.setPaintProperty(
          'rotaviva-draft-line',
          'line-color',
          draftMeta.color
        );
      }
      if (map.getLayer('rotaviva-draft-realistic-sidewalk-edge')) {
        map.setPaintProperty(
          'rotaviva-draft-realistic-sidewalk-edge',
          'line-color',
          realisticSidewalkEdgeColor
        );
      }
      if (map.getLayer('rotaviva-draft-realistic-sidewalk')) {
        map.setPaintProperty(
          'rotaviva-draft-realistic-sidewalk',
          'line-color',
          realisticSidewalkColor
        );
      }
      if (map.getLayer('rotaviva-draft-realistic-curb')) {
        map.setPaintProperty(
          'rotaviva-draft-realistic-curb',
          'line-color',
          realisticCurbColor
        );
      }
      if (map.getLayer('rotaviva-draft-realistic-gutter')) {
        map.setPaintProperty(
          'rotaviva-draft-realistic-gutter',
          'line-color',
          realisticGutterColor
        );
      }
      if (map.getLayer('rotaviva-draft-realistic-asphalt-lip')) {
        map.setPaintProperty(
          'rotaviva-draft-realistic-asphalt-lip',
          'line-color',
          realisticAsphaltLipColor
        );
      }
      if (map.getLayer('rotaviva-draft-realistic-shoulder')) {
        map.setPaintProperty(
          'rotaviva-draft-realistic-shoulder',
          'line-color',
          realisticShoulderColor
        );
      }
      if (map.getLayer('rotaviva-draft-realistic-asphalt')) {
        map.setPaintProperty(
          'rotaviva-draft-realistic-asphalt',
          'line-color',
          realisticAsphaltColor
        );
      }
      if (map.getLayer('rotaviva-draft-realistic-wear')) {
        map.setPaintProperty(
          'rotaviva-draft-realistic-wear',
          'line-color',
          realisticWearColor
        );
      }
      if (map.getLayer('rotaviva-draft-realistic-center-double-gap')) {
        map.setPaintProperty(
          'rotaviva-draft-realistic-center-double-gap',
          'line-color',
          realisticAsphaltColor
        );
      }
    } else {
      map.addSource('rotaviva-draft-road', {
        type: 'geojson',
        data: draftGeoJson,
      });

      map.addLayer({
        id: 'rotaviva-draft-corridor',
        type: 'line',
        source: 'rotaviva-draft-road',
        filter: ['!=', ['get', 'isRealistic'], 1],
        layout: {'line-join': 'round', 'line-cap': 'round'},
        paint: {
          'line-color': borderStrokeColor,
          'line-width': [
            'interpolate',
            ['exponential', 2],
            ['zoom'],
            8,
            ['+', ['*', ['get', 'width'], 0.45], 1.8],
            12,
            ['+', ['*', ['get', 'width'], 0.8], 2.5],
            15,
            ['+', ['*', ['get', 'width'], 2.0], 3.5],
            17,
            ['+', ['*', ['get', 'width'], 3.8], 4.5],
            19,
            ['+', ['*', ['get', 'width'], 6.8], 5.5],
          ],
          'line-opacity': 0.95,
        },
      });

      map.addLayer({
        id: 'rotaviva-draft-line',
        type: 'line',
        source: 'rotaviva-draft-road',
        filter: ['!=', ['get', 'isRealistic'], 1],
        layout: {'line-join': 'round', 'line-cap': 'round'},
        paint: {
          'line-color': draftMeta.color,
          'line-width': [
            'interpolate',
            ['exponential', 2],
            ['zoom'],
            8,
            ['*', ['get', 'width'], 0.45],
            12,
            ['*', ['get', 'width'], 0.8],
            15,
            ['*', ['get', 'width'], 2.0],
            17,
            ['*', ['get', 'width'], 3.8],
            19,
            ['*', ['get', 'width'], 6.8],
          ],
          'line-opacity': 0.95,
        },
      });

      map.addLayer({
        id: 'rotaviva-draft-realistic-shadow',
        type: 'line',
        source: 'rotaviva-draft-road',
        filter: ['==', ['get', 'isRealistic'], 1],
        layout: {'line-join': 'round', 'line-cap': 'round'},
        paint: {
          'line-color': '#020617',
          'line-blur': 4,
          'line-width': [
            'interpolate',
            ['exponential', 2],
            ['zoom'],
            8,
            ['+', ['*', ['get', 'width'], 0.45], 4.8],
            12,
            ['+', ['*', ['get', 'width'], 0.8], 7.2],
            15,
            ['+', ['*', ['get', 'width'], 2.0], 12.2],
            17,
            ['+', ['*', ['get', 'width'], 3.8], 17.5],
            19,
            ['+', ['*', ['get', 'width'], 6.8], 24.5],
          ],
          'line-opacity': 0.22,
        },
      });

      map.addLayer({
        id: 'rotaviva-draft-realistic-sidewalk-edge',
        type: 'line',
        source: 'rotaviva-draft-road',
        filter: ['==', ['get', 'isRealistic'], 1],
        layout: {'line-join': 'round', 'line-cap': 'round'},
        paint: {
          'line-color': realisticSidewalkEdgeColor,
          'line-width': [
            'interpolate',
            ['exponential', 2],
            ['zoom'],
            8,
            ['+', ['*', ['get', 'width'], 0.45], 3.8],
            12,
            ['+', ['*', ['get', 'width'], 0.8], 5.8],
            15,
            ['+', ['*', ['get', 'width'], 2.0], 10.0],
            17,
            ['+', ['*', ['get', 'width'], 3.8], 14.8],
            19,
            ['+', ['*', ['get', 'width'], 6.8], 21.2],
          ],
          'line-opacity': 0.92,
        },
      });

      map.addLayer({
        id: 'rotaviva-draft-realistic-sidewalk',
        type: 'line',
        source: 'rotaviva-draft-road',
        filter: ['==', ['get', 'isRealistic'], 1],
        layout: {'line-join': 'round', 'line-cap': 'round'},
        paint: {
          'line-color': realisticSidewalkColor,
          'line-width': [
            'interpolate',
            ['exponential', 2],
            ['zoom'],
            8,
            ['+', ['*', ['get', 'width'], 0.45], 3.3],
            12,
            ['+', ['*', ['get', 'width'], 0.8], 5.0],
            15,
            ['+', ['*', ['get', 'width'], 2.0], 8.8],
            17,
            ['+', ['*', ['get', 'width'], 3.8], 13.2],
            19,
            ['+', ['*', ['get', 'width'], 6.8], 19.0],
          ],
          'line-opacity': 0.94,
        },
      });

      map.addLayer({
        id: 'rotaviva-draft-realistic-sidewalk-tex',
        type: 'line',
        source: 'rotaviva-draft-road',
        filter: ['==', ['get', 'isRealistic'], 1],
        minzoom: 14,
        layout: {'line-join': 'round', 'line-cap': 'round'},
        paint: {
          'line-pattern': 'rotaviva-sidewalk-paver',
          'line-width': [
            'interpolate',
            ['exponential', 2],
            ['zoom'],
            14,
            ['+', ['*', ['get', 'width'], 1.4], 7.0],
            15,
            ['+', ['*', ['get', 'width'], 2.0], 8.8],
            17,
            ['+', ['*', ['get', 'width'], 3.8], 13.2],
            19,
            ['+', ['*', ['get', 'width'], 6.8], 19.0],
          ],
          'line-opacity': 0.72,
        },
      });

      map.addLayer({
        id: 'rotaviva-draft-realistic-curb',
        type: 'line',
        source: 'rotaviva-draft-road',
        filter: ['==', ['get', 'isRealistic'], 1],
        layout: {'line-join': 'round', 'line-cap': 'round'},
        paint: {
          'line-color': realisticCurbColor,
          'line-width': [
            'interpolate',
            ['exponential', 2],
            ['zoom'],
            8,
            ['+', ['*', ['get', 'width'], 0.45], 2.1],
            12,
            ['+', ['*', ['get', 'width'], 0.8], 3.3],
            15,
            ['+', ['*', ['get', 'width'], 2.0], 5.6],
            17,
            ['+', ['*', ['get', 'width'], 3.8], 8.4],
            19,
            ['+', ['*', ['get', 'width'], 6.8], 11.8],
          ],
          'line-opacity': 0.96,
        },
      });

      map.addLayer({
        id: 'rotaviva-draft-realistic-gutter',
        type: 'line',
        source: 'rotaviva-draft-road',
        filter: ['==', ['get', 'isRealistic'], 1],
        layout: {'line-join': 'round', 'line-cap': 'round'},
        paint: {
          'line-color': realisticGutterColor,
          'line-width': [
            'interpolate',
            ['exponential', 2],
            ['zoom'],
            8,
            ['+', ['*', ['get', 'width'], 0.45], 1.6],
            12,
            ['+', ['*', ['get', 'width'], 0.8], 2.5],
            15,
            ['+', ['*', ['get', 'width'], 2.0], 4.3],
            17,
            ['+', ['*', ['get', 'width'], 3.8], 6.4],
            19,
            ['+', ['*', ['get', 'width'], 6.8], 9.0],
          ],
          'line-opacity': 0.92,
        },
      });

      map.addLayer({
        id: 'rotaviva-draft-realistic-asphalt-lip',
        type: 'line',
        source: 'rotaviva-draft-road',
        filter: ['==', ['get', 'isRealistic'], 1],
        layout: {'line-join': 'round', 'line-cap': 'round'},
        paint: {
          'line-color': realisticAsphaltLipColor,
          'line-width': [
            'interpolate',
            ['exponential', 2],
            ['zoom'],
            8,
            ['+', ['*', ['get', 'width'], 0.45], 1.3],
            12,
            ['+', ['*', ['get', 'width'], 0.8], 2.0],
            15,
            ['+', ['*', ['get', 'width'], 2.0], 3.5],
            17,
            ['+', ['*', ['get', 'width'], 3.8], 5.2],
            19,
            ['+', ['*', ['get', 'width'], 6.8], 7.2],
          ],
          'line-opacity': 0.96,
        },
      });

      map.addLayer({
        id: 'rotaviva-draft-realistic-shoulder',
        type: 'line',
        source: 'rotaviva-draft-road',
        filter: ['==', ['get', 'isRealistic'], 1],
        layout: {'line-join': 'round', 'line-cap': 'round'},
        paint: {
          'line-color': realisticShoulderColor,
          'line-width': [
            'interpolate',
            ['exponential', 2],
            ['zoom'],
            8,
            ['+', ['*', ['get', 'width'], 0.45], 1.0],
            12,
            ['+', ['*', ['get', 'width'], 0.8], 1.6],
            15,
            ['+', ['*', ['get', 'width'], 2.0], 2.8],
            17,
            ['+', ['*', ['get', 'width'], 3.8], 4.2],
            19,
            ['+', ['*', ['get', 'width'], 6.8], 6.0],
          ],
          'line-opacity': 0.95,
        },
      });

      map.addLayer({
        id: 'rotaviva-draft-realistic-asphalt',
        type: 'line',
        source: 'rotaviva-draft-road',
        filter: ['==', ['get', 'isRealistic'], 1],
        layout: {'line-join': 'round', 'line-cap': 'round'},
        paint: {
          'line-color': realisticAsphaltColor,
          'line-width': [
            'interpolate',
            ['exponential', 2],
            ['zoom'],
            8,
            ['+', ['*', ['get', 'width'], 0.45], 0.3],
            12,
            ['+', ['*', ['get', 'width'], 0.8], 0.7],
            15,
            ['+', ['*', ['get', 'width'], 2.0], 1.5],
            17,
            ['+', ['*', ['get', 'width'], 3.8], 2.5],
            19,
            ['+', ['*', ['get', 'width'], 6.8], 3.6],
          ],
          'line-opacity': 0.98,
        },
      });

      map.addLayer({
        id: 'rotaviva-draft-realistic-asphalt-tex',
        type: 'line',
        source: 'rotaviva-draft-road',
        filter: ['==', ['get', 'isRealistic'], 1],
        minzoom: 13.5,
        layout: {'line-join': 'round', 'line-cap': 'round'},
        paint: {
          'line-pattern': 'rotaviva-asphalt-grain',
          'line-width': [
            'interpolate',
            ['exponential', 2],
            ['zoom'],
            13.5,
            ['+', ['*', ['get', 'width'], 1.2], 1.1],
            15,
            ['+', ['*', ['get', 'width'], 2.0], 1.5],
            17,
            ['+', ['*', ['get', 'width'], 3.8], 2.5],
            19,
            ['+', ['*', ['get', 'width'], 6.8], 3.6],
          ],
          'line-opacity': 0.88,
        },
      });

      map.addLayer({
        id: 'rotaviva-draft-realistic-wear',
        type: 'line',
        source: 'rotaviva-draft-road',
        filter: ['==', ['get', 'isRealistic'], 1],
        minzoom: 14,
        layout: {'line-join': 'round', 'line-cap': 'round'},
        paint: {
          'line-color': realisticWearColor,
          'line-blur': 1.5,
          'line-width': [
            'interpolate',
            ['exponential', 2],
            ['zoom'],
            14,
            ['*', ['get', 'width'], 0.9],
            15,
            ['*', ['get', 'width'], 1.25],
            17,
            ['*', ['get', 'width'], 2.35],
            19,
            ['*', ['get', 'width'], 4.2],
          ],
          'line-opacity': 0.4,
        },
      });

      map.addLayer({
        id: 'rotaviva-draft-realistic-center-double-yellow',
        type: 'line',
        source: 'rotaviva-draft-road',
        filter: [
          'all',
          ['==', ['get', 'isRealistic'], 1],
          ['!=', ['get', 'oneWay'], 1],
          ['==', ['get', 'isMultiLane'], 1],
        ],
        layout: {'line-join': 'round', 'line-cap': 'butt'},
        paint: {
          'line-color': '#facc15',
          'line-width': [
            'interpolate',
            ['linear'],
            ['zoom'],
            11,
            1.4,
            14,
            2.2,
            16,
            3.2,
            19,
            4.6,
          ],
          'line-opacity': 0.95,
        },
      });

      map.addLayer({
        id: 'rotaviva-draft-realistic-center-double-gap',
        type: 'line',
        source: 'rotaviva-draft-road',
        filter: [
          'all',
          ['==', ['get', 'isRealistic'], 1],
          ['!=', ['get', 'oneWay'], 1],
          ['==', ['get', 'isMultiLane'], 1],
        ],
        layout: {'line-join': 'round', 'line-cap': 'butt'},
        paint: {
          'line-color': realisticAsphaltColor,
          'line-width': [
            'interpolate',
            ['linear'],
            ['zoom'],
            11,
            0.45,
            14,
            0.75,
            16,
            1.1,
            19,
            1.5,
          ],
          'line-opacity': 1,
        },
      });

      map.addLayer({
        id: 'rotaviva-draft-realistic-center-twoway',
        type: 'line',
        source: 'rotaviva-draft-road',
        filter: [
          'all',
          ['==', ['get', 'isRealistic'], 1],
          ['!=', ['get', 'oneWay'], 1],
          ['!=', ['get', 'isMultiLane'], 1],
        ],
        layout: {'line-join': 'round', 'line-cap': 'butt'},
        paint: {
          'line-color': '#facc15',
          'line-dasharray': [2.5, 2.2],
          'line-width': [
            'interpolate',
            ['linear'],
            ['zoom'],
            11,
            0.75,
            14,
            1.25,
            16,
            1.85,
            19,
            2.65,
          ],
          'line-opacity': 0.95,
        },
      });

      map.addLayer({
        id: 'rotaviva-draft-realistic-center-oneway',
        type: 'line',
        source: 'rotaviva-draft-road',
        filter: [
          'all',
          ['==', ['get', 'isRealistic'], 1],
          ['==', ['get', 'oneWay'], 1],
        ],
        layout: {'line-join': 'round', 'line-cap': 'butt'},
        paint: {
          'line-color': '#f8fafc',
          'line-dasharray': [2.2, 2.4],
          'line-width': [
            'interpolate',
            ['linear'],
            ['zoom'],
            11,
            0.7,
            14,
            1.2,
            16,
            1.8,
            19,
            2.5,
          ],
          'line-opacity': 0.92,
        },
      });

      map.addLayer({
        id: 'rotaviva-draft-oneway',
        type: 'symbol',
        source: 'rotaviva-draft-road',
        filter: [
          'all',
          ['==', ['get', 'oneWay'], 1],
          ['!=', ['get', 'isRealistic'], 1],
        ],
        layout: {
          'symbol-placement': 'line',
          'symbol-spacing': 64,
          'icon-image': 'rotaviva-oneway-arrow',
          'icon-size': [
            'interpolate',
            ['linear'],
            ['zoom'],
            12,
            0.55,
            16,
            0.85,
            19,
            1.05,
          ],
          'icon-rotation-alignment': 'map',
          'icon-pitch-alignment': 'map',
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
        },
      });

      map.addLayer({
        id: 'rotaviva-draft-realistic-arrows',
        type: 'symbol',
        source: 'rotaviva-draft-road',
        filter: [
          'all',
          ['==', ['get', 'oneWay'], 1],
          ['==', ['get', 'isRealistic'], 1],
        ],
        minzoom: 13.5,
        layout: {
          'symbol-placement': 'line',
          'symbol-spacing': 72,
          'icon-image': 'rotaviva-asphalt-arrow',
          'icon-size': [
            'interpolate',
            ['linear'],
            ['zoom'],
            13.5,
            0.55,
            16,
            0.9,
            19,
            1.35,
          ],
          'icon-rotation-alignment': 'map',
          'icon-pitch-alignment': 'map',
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
        },
      });

      map.addLayer({
        id: 'rotaviva-draft-label',
        type: 'symbol',
        source: 'rotaviva-draft-road',
        layout: {
          'symbol-placement': 'line',
          'symbol-spacing': 140,
          'text-field': ['get', 'name'],
          'text-font': ['Open Sans Semibold'],
          'text-size': [
            'interpolate',
            ['linear'],
            ['zoom'],
            11,
            10,
            15,
            12.5,
            17,
            14.5,
            19,
            16,
          ],
          'text-max-angle': 60,
          'text-padding': 2,
          'text-rotation-alignment': 'map',
          'text-pitch-alignment': 'map',
          'text-allow-overlap': false,
        },
        paint: {
          'text-color': [
            'case',
            ['==', ['get', 'isRealistic'], 1],
            '#ffffff',
            '#0f172a',
          ],
          'text-halo-color': [
            'case',
            ['==', ['get', 'isRealistic'], 1],
            '#0f172a',
            '#ffffff',
          ],
          'text-halo-width': 1.8,
          'text-halo-blur': 0.2,
        },
      });
    }

    // 5. Region Cartographic Labels (Bairro, Cidade, Estado, País)
    const existingRegionLabelsSrc = map.getSource(
      'rotaviva-map-regions-labels'
    ) as maplibregl.GeoJSONSource | undefined;
    if (existingRegionLabelsSrc) {
      existingRegionLabelsSrc.setData(regionLabelsGeoJson);
      if (map.getLayer('rotaviva-map-regions-labels-layer')) {
        map.setPaintProperty(
          'rotaviva-map-regions-labels-layer',
          'text-halo-color',
          dark ? '#0f172a' : '#ffffff'
        );
      }
    } else {
      map.addSource('rotaviva-map-regions-labels', {
        type: 'geojson',
        data: regionLabelsGeoJson,
      });

      map.addLayer({
        id: 'rotaviva-map-regions-labels-layer',
        type: 'symbol',
        source: 'rotaviva-map-regions-labels',
        layout: {
          'symbol-sort-key': ['get', 'sortKey'],
          'text-field': [
            'format',
            ['get', 'typeLabel'],
            {'font-scale': 0.68},
            '\n',
            {},
            ['get', 'displayText'],
            {'font-scale': 1.0},
          ],
          'text-font': ['Open Sans Semibold'],
          'text-size': [
            'match',
            ['get', 'regionType'],
            'country',
            20,
            'state',
            17,
            'city',
            15,
            13,
          ],
          'text-letter-spacing': [
            'match',
            ['get', 'regionType'],
            'country',
            0.14,
            'state',
            0.09,
            0.02,
          ],
          'text-anchor': 'center',
          'text-allow-overlap': true,
          'text-ignore-placement': false,
          'text-padding': 4,
        },
        paint: {
          'text-color': ['get', 'color'],
          'text-halo-color': dark ? '#0f172a' : '#ffffff',
          'text-halo-width': 2.6,
          'text-halo-blur': 0.3,
        },
      });
    }

    // 5b. 3D Extruded Buildings & Footprint Labels
    const activeBuildingDraft = addingBuilding ? buildingDraft : null;
    const buildingsGeoJson = mapBuildingsToGeoJson(
      buildingsList,
      activeBuildingDraft
    );
    const buildingLabelsGeoJson = mapBuildingsToLabelsGeoJson(
      buildingsList,
      activeBuildingDraft
    );

    const existingBuildingsSrc = map.getSource('rotaviva-buildings') as
      | maplibregl.GeoJSONSource
      | undefined;
    if (existingBuildingsSrc) {
      existingBuildingsSrc.setData(buildingsGeoJson);
      if (map.getLayer('rotaviva-buildings-shadow')) {
        map.setPaintProperty(
          'rotaviva-buildings-shadow',
          'fill-color',
          dark ? '#020617' : '#334155'
        );
        map.setPaintProperty(
          'rotaviva-buildings-shadow',
          'fill-opacity',
          dark ? 0.45 : 0.2
        );
      }
      if (map.getLayer('rotaviva-buildings-footprint')) {
        map.setPaintProperty(
          'rotaviva-buildings-footprint',
          'line-color',
          [
            'case',
            ['==', ['get', 'isDraft'], 1],
            '#4f46e5',
            dark ? '#94a3b8' : '#334155',
          ]
        );
      }
    } else {
      map.addSource('rotaviva-buildings', {
        type: 'geojson',
        data: buildingsGeoJson,
      });

      map.addLayer({
        id: 'rotaviva-buildings-shadow',
        type: 'fill',
        source: 'rotaviva-buildings',
        filter: ['==', ['get', 'isBaseFootprint'], 1],
        paint: {
          'fill-color': dark ? '#020617' : '#334155',
          'fill-opacity': dark ? 0.45 : 0.2,
          'fill-translate': [6, 7],
        },
      });

      map.addLayer({
        id: 'rotaviva-buildings-footprint',
        type: 'line',
        source: 'rotaviva-buildings',
        filter: ['==', ['get', 'isBaseFootprint'], 1],
        paint: {
          'line-color': [
            'case',
            ['==', ['get', 'isDraft'], 1],
            '#4f46e5',
            dark ? '#94a3b8' : '#334155',
          ],
          'line-width': ['case', ['==', ['get', 'isDraft'], 1], 2.5, 1.1],
          'line-opacity': ['case', ['==', ['get', 'isDraft'], 1], 0.9, 0.52],
        },
      });

      map.addLayer({
        id: 'rotaviva-buildings-3d',
        type: 'fill-extrusion',
        source: 'rotaviva-buildings',
        paint: {
          'fill-extrusion-color': ['get', 'color'],
          'fill-extrusion-height': ['get', 'height'],
          'fill-extrusion-base': ['get', 'base'],
          'fill-extrusion-opacity': 0.97,
          'fill-extrusion-vertical-gradient': true,
        },
      });
    }

    // 5b-2. 3D Toll Plazas (Pedágios) & Overhead Canopy
    const tollsGeo = buildTollsGeoJson(
      tollsList,
      addingToll ? tollDraft : null
    );

    const existingTollsApronSrc = map.getSource('rotaviva-tolls-apron') as
      | maplibregl.GeoJSONSource
      | undefined;
    if (existingTollsApronSrc) {
      existingTollsApronSrc.setData(tollsGeo.apronGeoJson);
      const existingTollsMarkingsSrc = map.getSource(
        'rotaviva-tolls-markings'
      ) as maplibregl.GeoJSONSource | undefined;
      existingTollsMarkingsSrc?.setData(tollsGeo.markingsGeoJson);
      const existingTolls3dSrc = map.getSource('rotaviva-tolls-3d') as
        | maplibregl.GeoJSONSource
        | undefined;
      existingTolls3dSrc?.setData(tollsGeo.extrusionsGeoJson);
    } else {
      map.addSource('rotaviva-tolls-apron', {
        type: 'geojson',
        data: tollsGeo.apronGeoJson,
      });
      map.addLayer({
        id: 'rotaviva-tolls-apron-fill',
        type: 'fill',
        source: 'rotaviva-tolls-apron',
        paint: {
          'fill-color': ['get', 'color'],
          'fill-opacity': ['case', ['==', ['get', 'isDraft'], 1], 0.85, 0.96],
        },
      });

      map.addSource('rotaviva-tolls-markings', {
        type: 'geojson',
        data: tollsGeo.markingsGeoJson,
      });
      map.addLayer({
        id: 'rotaviva-tolls-markings-fill',
        type: 'fill',
        source: 'rotaviva-tolls-markings',
        paint: {
          'fill-color': ['get', 'color'],
          'fill-opacity': 0.95,
        },
      });

      map.addSource('rotaviva-tolls-3d', {
        type: 'geojson',
        data: tollsGeo.extrusionsGeoJson,
      });
      map.addLayer({
        id: 'rotaviva-tolls-3d-layer',
        type: 'fill-extrusion',
        source: 'rotaviva-tolls-3d',
        paint: {
          'fill-extrusion-color': ['get', 'color'],
          'fill-extrusion-height': ['get', 'height'],
          'fill-extrusion-base': ['get', 'base'],
          'fill-extrusion-opacity': 0.97,
          'fill-extrusion-vertical-gradient': true,
        },
      });
    }

    // 5b-3. 3D Roundabouts (Rotatórias)
    const roundaboutsGeo = buildRoundaboutsGeoJson(
      roundaboutsList,
      addingRoundabout ? roundaboutDraft : null
    );

    const existingRbPavementSrc = map.getSource('rotaviva-roundabouts-pavement') as
      | maplibregl.GeoJSONSource
      | undefined;
    if (existingRbPavementSrc) {
      existingRbPavementSrc.setData(roundaboutsGeo.pavementGeoJson);
      const existingRbMarkingsSrc = map.getSource(
        'rotaviva-roundabouts-markings'
      ) as maplibregl.GeoJSONSource | undefined;
      existingRbMarkingsSrc?.setData(roundaboutsGeo.markingsGeoJson);
      const existingRb3dSrc = map.getSource('rotaviva-roundabouts-3d') as
        | maplibregl.GeoJSONSource
        | undefined;
      existingRb3dSrc?.setData(roundaboutsGeo.extrusionsGeoJson);
    } else {
      map.addSource('rotaviva-roundabouts-pavement', {
        type: 'geojson',
        data: roundaboutsGeo.pavementGeoJson,
      });
      map.addLayer({
        id: 'rotaviva-roundabouts-pavement-fill',
        type: 'fill',
        source: 'rotaviva-roundabouts-pavement',
        paint: {
          'fill-color': ['get', 'color'],
          'fill-opacity': ['case', ['==', ['get', 'isDraft'], 1], 0.88, 0.97],
        },
      });

      map.addSource('rotaviva-roundabouts-markings', {
        type: 'geojson',
        data: roundaboutsGeo.markingsGeoJson,
      });
      map.addLayer({
        id: 'rotaviva-roundabouts-markings-fill',
        type: 'fill',
        source: 'rotaviva-roundabouts-markings',
        paint: {
          'fill-color': ['get', 'color'],
          'fill-opacity': 0.95,
        },
      });

      map.addSource('rotaviva-roundabouts-3d', {
        type: 'geojson',
        data: roundaboutsGeo.extrusionsGeoJson,
      });
      map.addLayer({
        id: 'rotaviva-roundabouts-3d-layer',
        type: 'fill-extrusion',
        source: 'rotaviva-roundabouts-3d',
        paint: {
          'fill-extrusion-color': ['get', 'color'],
          'fill-extrusion-height': ['get', 'height'],
          'fill-extrusion-base': ['get', 'base'],
          'fill-extrusion-opacity': 0.97,
          'fill-extrusion-vertical-gradient': true,
        },
      });
    }

    // 5b-4. 3D Street Lights & Night Illumination Pools (acendem automaticamente no modo escuro/noite)
    const streetLightsGeo = buildStreetLightsGeoJson(
      streetLightsList,
      addingStreetLight ? streetLightDraft : null,
      dark
    );

    const existingLightsBaseSrc = map.getSource('rotaviva-streetlights-base') as
      | maplibregl.GeoJSONSource
      | undefined;
    if (existingLightsBaseSrc) {
      existingLightsBaseSrc.setData(streetLightsGeo.baseGeoJson);
      const existingLightsGlowSrc = map.getSource(
        'rotaviva-streetlights-glow'
      ) as maplibregl.GeoJSONSource | undefined;
      existingLightsGlowSrc?.setData(streetLightsGeo.glowGeoJson);
      const existingLights3dSrc = map.getSource('rotaviva-streetlights-3d') as
        | maplibregl.GeoJSONSource
        | undefined;
      existingLights3dSrc?.setData(streetLightsGeo.extrusionsGeoJson);
    } else {
      map.addSource('rotaviva-streetlights-base', {
        type: 'geojson',
        data: streetLightsGeo.baseGeoJson,
      });
      map.addLayer({
        id: 'rotaviva-streetlights-base-fill',
        type: 'fill',
        source: 'rotaviva-streetlights-base',
        paint: {
          'fill-color': ['get', 'color'],
          'fill-opacity': ['get', 'opacity'],
        },
      });

      map.addSource('rotaviva-streetlights-glow', {
        type: 'geojson',
        data: streetLightsGeo.glowGeoJson,
      });
      map.addLayer(
        {
          id: 'rotaviva-streetlights-glow-fill',
          type: 'fill',
          source: 'rotaviva-streetlights-glow',
          paint: {
            'fill-color': ['get', 'color'],
            'fill-opacity': ['get', 'opacity'],
          },
        },
        map.getLayer('rotaviva-buildings-3d') ? 'rotaviva-buildings-3d' : undefined
      );

      map.addSource('rotaviva-streetlights-3d', {
        type: 'geojson',
        data: streetLightsGeo.extrusionsGeoJson,
      });
      map.addLayer({
        id: 'rotaviva-streetlights-3d-layer',
        type: 'fill-extrusion',
        source: 'rotaviva-streetlights-3d',
        paint: {
          'fill-extrusion-color': ['get', 'color'],
          'fill-extrusion-height': ['get', 'height'],
          'fill-extrusion-base': ['get', 'base'],
          'fill-extrusion-opacity': ['coalesce', ['get', 'opacity'], 0.97],
          'fill-extrusion-vertical-gradient': true,
        },
      });
    }

    // 5b-5. 3D Bridges & Viaducts (Pontes em 3D)
    const bridgesGeo = buildBridgesGeoJson(
      bridgesList,
      addingBridge ? bridgeDraft : null,
      dark
    );

    const existingBridgesShadowSrc = map.getSource('rotaviva-bridges-shadow') as
      | maplibregl.GeoJSONSource
      | undefined;
    if (existingBridgesShadowSrc) {
      existingBridgesShadowSrc.setData(bridgesGeo.shadowGeoJson);
      const existingBridges3dSrc = map.getSource('rotaviva-bridges-3d') as
        | maplibregl.GeoJSONSource
        | undefined;
      existingBridges3dSrc?.setData(bridgesGeo.extrusionsGeoJson);
    } else {
      map.addSource('rotaviva-bridges-shadow', {
        type: 'geojson',
        data: bridgesGeo.shadowGeoJson,
      });
      map.addLayer(
        {
          id: 'rotaviva-bridges-shadow-fill',
          type: 'fill',
          source: 'rotaviva-bridges-shadow',
          paint: {
            'fill-color': ['get', 'color'],
            'fill-opacity': ['coalesce', ['get', 'opacity'], 0.24],
          },
        },
        map.getLayer('rotaviva-buildings-3d') ? 'rotaviva-buildings-3d' : undefined
      );

      map.addSource('rotaviva-bridges-3d', {
        type: 'geojson',
        data: bridgesGeo.extrusionsGeoJson,
      });
      map.addLayer({
        id: 'rotaviva-bridges-3d-layer',
        type: 'fill-extrusion',
        source: 'rotaviva-bridges-3d',
        paint: {
          'fill-extrusion-color': ['get', 'color'],
          'fill-extrusion-height': ['get', 'height'],
          'fill-extrusion-base': ['get', 'base'],
          'fill-extrusion-opacity': ['coalesce', ['get', 'opacity'], 0.97],
          'fill-extrusion-vertical-gradient': true,
        },
      });
    }

    syncVehicle3DLayer(map);

    const existingTollsLabelsSrc = map.getSource('rotaviva-tolls-labels') as
      | maplibregl.GeoJSONSource
      | undefined;
    if (existingTollsLabelsSrc) {
      existingTollsLabelsSrc.setData(tollsGeo.labelsGeoJson);
      if (map.getLayer('rotaviva-tolls-labels-layer')) {
        map.setPaintProperty(
          'rotaviva-tolls-labels-layer',
          'text-color',
          dark ? '#fef08a' : '#0f172a'
        );
        map.setPaintProperty(
          'rotaviva-tolls-labels-layer',
          'text-halo-color',
          dark ? '#0f172a' : '#ffffff'
        );
      }
    } else {
      map.addSource('rotaviva-tolls-labels', {
        type: 'geojson',
        data: tollsGeo.labelsGeoJson,
      });
      map.addLayer({
        id: 'rotaviva-tolls-labels-layer',
        type: 'symbol',
        source: 'rotaviva-tolls-labels',
        layout: {
          'text-field': ['get', 'labelText'],
          'text-font': ['Open Sans Semibold'],
          'text-size': 12.5,
          'text-anchor': 'center',
          'text-allow-overlap': true,
          'text-padding': 3,
        },
        paint: {
          'text-color': dark ? '#fef08a' : '#0f172a',
          'text-halo-color': dark ? '#0f172a' : '#ffffff',
          'text-halo-width': 2.4,
          'text-halo-blur': 0.25,
        },
      });
    }

    const existingRbLabelsSrc = map.getSource('rotaviva-roundabouts-labels') as
      | maplibregl.GeoJSONSource
      | undefined;
    if (existingRbLabelsSrc) {
      existingRbLabelsSrc.setData(roundaboutsGeo.labelsGeoJson);
      if (map.getLayer('rotaviva-roundabouts-labels-layer')) {
        map.setPaintProperty(
          'rotaviva-roundabouts-labels-layer',
          'text-color',
          dark ? '#a7f3d0' : '#064e3b'
        );
        map.setPaintProperty(
          'rotaviva-roundabouts-labels-layer',
          'text-halo-color',
          dark ? '#0f172a' : '#ffffff'
        );
      }
    } else {
      map.addSource('rotaviva-roundabouts-labels', {
        type: 'geojson',
        data: roundaboutsGeo.labelsGeoJson,
      });
      map.addLayer({
        id: 'rotaviva-roundabouts-labels-layer',
        type: 'symbol',
        source: 'rotaviva-roundabouts-labels',
        layout: {
          'text-field': ['get', 'labelText'],
          'text-font': ['Open Sans Semibold'],
          'text-size': 12.5,
          'text-anchor': 'center',
          'text-allow-overlap': true,
          'text-padding': 3,
        },
        paint: {
          'text-color': dark ? '#a7f3d0' : '#064e3b',
          'text-halo-color': dark ? '#0f172a' : '#ffffff',
          'text-halo-width': 2.4,
          'text-halo-blur': 0.25,
        },
      });
    }

    const existingBridgesLabelsSrc = map.getSource('rotaviva-bridges-labels') as
      | maplibregl.GeoJSONSource
      | undefined;
    if (existingBridgesLabelsSrc) {
      existingBridgesLabelsSrc.setData(bridgesGeo.labelsGeoJson);
      if (map.getLayer('rotaviva-bridges-labels-layer')) {
        map.setPaintProperty(
          'rotaviva-bridges-labels-layer',
          'text-color',
          dark ? '#7dd3fc' : '#0c4a6e'
        );
        map.setPaintProperty(
          'rotaviva-bridges-labels-layer',
          'text-halo-color',
          dark ? '#0f172a' : '#ffffff'
        );
      }
    } else {
      map.addSource('rotaviva-bridges-labels', {
        type: 'geojson',
        data: bridgesGeo.labelsGeoJson,
      });
      map.addLayer({
        id: 'rotaviva-bridges-labels-layer',
        type: 'symbol',
        source: 'rotaviva-bridges-labels',
        layout: {
          'text-field': ['get', 'labelText'],
          'text-font': ['Open Sans Semibold'],
          'text-size': 12.5,
          'text-anchor': 'center',
          'text-allow-overlap': true,
          'text-padding': 3,
        },
        paint: {
          'text-color': dark ? '#7dd3fc' : '#0c4a6e',
          'text-halo-color': dark ? '#0f172a' : '#ffffff',
          'text-halo-width': 2.4,
          'text-halo-blur': 0.25,
        },
      });
    }

    const existingLightsLabelsSrc = map.getSource(
      'rotaviva-streetlights-labels'
    ) as maplibregl.GeoJSONSource | undefined;
    if (existingLightsLabelsSrc) {
      existingLightsLabelsSrc.setData(streetLightsGeo.labelsGeoJson);
      if (map.getLayer('rotaviva-streetlights-labels-layer')) {
        map.setPaintProperty(
          'rotaviva-streetlights-labels-layer',
          'text-color',
          dark ? '#fef08a' : '#92400e'
        );
        map.setPaintProperty(
          'rotaviva-streetlights-labels-layer',
          'text-halo-color',
          dark ? '#0f172a' : '#ffffff'
        );
      }
    } else {
      map.addSource('rotaviva-streetlights-labels', {
        type: 'geojson',
        data: streetLightsGeo.labelsGeoJson,
      });
      map.addLayer({
        id: 'rotaviva-streetlights-labels-layer',
        type: 'symbol',
        source: 'rotaviva-streetlights-labels',
        minzoom: 16.5,
        layout: {
          'text-field': ['get', 'labelText'],
          'text-font': ['Open Sans Semibold'],
          'text-size': 11,
          'text-anchor': 'center',
          'text-allow-overlap': false,
          'text-padding': 3,
        },
        paint: {
          'text-color': dark ? '#fef08a' : '#92400e',
          'text-halo-color': dark ? '#0f172a' : '#ffffff',
          'text-halo-width': 2,
          'text-halo-blur': 0.25,
        },
      });
    }

    const existingBuildingLabelsSrc = map.getSource(
      'rotaviva-buildings-labels'
    ) as maplibregl.GeoJSONSource | undefined;
    if (existingBuildingLabelsSrc) {
      existingBuildingLabelsSrc.setData(buildingLabelsGeoJson);
      if (map.getLayer('rotaviva-buildings-labels-layer')) {
        map.setPaintProperty(
          'rotaviva-buildings-labels-layer',
          'text-color',
          dark ? '#f8fafc' : '#0f172a'
        );
        map.setPaintProperty(
          'rotaviva-buildings-labels-layer',
          'text-halo-color',
          dark ? '#0f172a' : '#ffffff'
        );
      }
    } else {
      map.addSource('rotaviva-buildings-labels', {
        type: 'geojson',
        data: buildingLabelsGeoJson,
      });

      map.addLayer({
        id: 'rotaviva-buildings-labels-layer',
        type: 'symbol',
        source: 'rotaviva-buildings-labels',
        layout: {
          'text-field': ['get', 'labelText'],
          'text-font': ['Open Sans Semibold'],
          'text-size': 12,
          'text-anchor': 'center',
          'text-allow-overlap': true,
          'text-padding': 3,
        },
        paint: {
          'text-color': dark ? '#f8fafc' : '#0f172a',
          'text-halo-color': dark ? '#0f172a' : '#ffffff',
          'text-halo-width': 2.2,
          'text-halo-blur': 0.25,
        },
      });
    }

    // 5c. Waterway Cartographic Labels (Rios, Lagos, Córregos)
    const existingWaterLabelsSrc = map.getSource(
      'rotaviva-waterways-labels'
    ) as maplibregl.GeoJSONSource | undefined;
    if (existingWaterLabelsSrc) {
      existingWaterLabelsSrc.setData(waterLabelsGeoJson);
      if (map.getLayer('rotaviva-waterways-labels-layer')) {
        map.setPaintProperty(
          'rotaviva-waterways-labels-layer',
          'text-color',
          dark ? '#bae6fd' : '#0369a1'
        );
        map.setPaintProperty(
          'rotaviva-waterways-labels-layer',
          'text-halo-color',
          dark ? '#0f172a' : '#ffffff'
        );
      }
    } else {
      map.addSource('rotaviva-waterways-labels', {
        type: 'geojson',
        data: waterLabelsGeoJson,
      });

      map.addLayer({
        id: 'rotaviva-waterways-labels-layer',
        type: 'symbol',
        source: 'rotaviva-waterways-labels',
        layout: {
          'text-field': ['get', 'labelText'],
          'text-font': ['Open Sans Semibold'],
          'text-size': [
            'match',
            ['get', 'waterType'],
            'river',
            13.5,
            'lake',
            13,
            11.5,
          ],
          'text-anchor': 'center',
          'text-allow-overlap': true,
          'text-padding': 3,
        },
        paint: {
          'text-color': dark ? '#bae6fd' : '#0369a1',
          'text-halo-color': dark ? '#0f172a' : '#ffffff',
          'text-halo-width': 2.3,
          'text-halo-blur': 0.3,
        },
      });
    }

    // 6. Live rubberband preview & snap ring source
    const existingPreviewSrc = map.getSource('rotaviva-draft-preview') as
      | maplibregl.GeoJSONSource
      | undefined;
    if (!existingPreviewSrc) {
      map.addSource('rotaviva-draft-preview', {
        type: 'geojson',
        data: {type: 'FeatureCollection', features: []},
      });

      map.addLayer({
        id: 'rotaviva-draft-preview-line',
        type: 'line',
        source: 'rotaviva-draft-preview',
        filter: ['==', ['geometry-type'], 'LineString'],
        layout: {'line-join': 'round', 'line-cap': 'round'},
        paint: {
          'line-color': ['get', 'color'],
          'line-width': 3,
          'line-dasharray': [2, 2],
          'line-opacity': 0.85,
        },
      });

      map.addLayer({
        id: 'rotaviva-draft-snap-ring',
        type: 'circle',
        source: 'rotaviva-draft-preview',
        filter: ['==', ['geometry-type'], 'Point'],
        paint: {
          'circle-radius': ['case', ['==', ['get', 'isSnapped'], 1], 10, 6],
          'circle-color': [
            'case',
            ['==', ['get', 'isSnapped'], 1],
            'rgba(16, 185, 129, 0.24)',
            'rgba(56, 189, 248, 0.16)',
          ],
          'circle-stroke-width': 2.5,
          'circle-stroke-color': ['get', 'color'],
        },
      });
    }

    updateDraftPreview(map, hoverPreviewPointRef.current);
  };

  // Initialize MapLibre instance with self-contained RotaViva Studio Style (zero OSM)
  useEffect(() => {
    if (!containerRef.current) return;

    currentDarkRef.current = layers.darkMode;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: buildCustomStudioStyle(
        layers.darkMode,
        layers.mapType === 'satellite'
      ),
      center: [
        activePosition?.lng ?? defaultCenter.lng,
        activePosition?.lat ?? defaultCenter.lat,
      ],
      zoom: 16,
      pitch: viewMode === '3d' ? 56 : 0,
      bearing: 0,
      attributionControl: false,
    });

    mapRef.current = map;

    const handleStyleLoad = () => {
      styleReadyRef.current = true;
      registerOneWayArrowImage(map);
      registerRealisticRoadImages(map);
      const isSat = latestPropsRef.current.mapType === 'satellite';
      if (map.getLayer('rotaviva-satellite-layer')) {
        map.setLayoutProperty(
          'rotaviva-satellite-layer',
          'visibility',
          isSat ? 'visible' : 'none'
        );
      }
      if (map.getLayer('rotaviva-satellite-roads-layer')) {
        map.setLayoutProperty(
          'rotaviva-satellite-roads-layer',
          'visibility',
          isSat ? 'visible' : 'none'
        );
      }
      syncGeoJsonData(map);
      map.triggerRepaint();
      setStyleLoadedTick((t) => t + 1);
    };

    const handleSatelliteSourceData = (e: {
      sourceId?: string;
      isSourceLoaded?: boolean;
    }) => {
      if (e?.sourceId === 'rotaviva-satellite' && e.isSourceLoaded) {
        satelliteHasLoadedRef.current = true;
        satelliteErrorCountRef.current = 0;
      }
    };

    const handleSatelliteError = (
      e: maplibregl.ErrorEvent & {sourceId?: string}
    ) => {
      if (
        e?.sourceId !== 'rotaviva-satellite' ||
        satelliteFallbackUsedRef.current
      ) {
        return;
      }
      satelliteErrorCountRef.current += 1;
      if (satelliteHasLoadedRef.current || satelliteErrorCountRef.current < 3) {
        return;
      }
      satelliteFallbackUsedRef.current = true;
      try {
        const isSat = latestPropsRef.current.mapType === 'satellite';
        const beforeLayerId = map.getLayer('rotaviva-satellite-roads-layer')
          ? 'rotaviva-satellite-roads-layer'
          : map.getLayer('rotaviva-grid-minor')
            ? 'rotaviva-grid-minor'
            : undefined;
        if (map.getLayer('rotaviva-satellite-layer')) {
          map.removeLayer('rotaviva-satellite-layer');
        }
        if (map.getSource('rotaviva-satellite')) {
          map.removeSource('rotaviva-satellite');
        }
        map.addSource('rotaviva-satellite', {
          type: 'raster',
          tiles: [
            'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2021_3857/default/g/{z}/{y}/{x}.jpg',
          ],
          tileSize: 256,
          maxzoom: 14,
          attribution: 'EOX Sentinel-2 Cloudless',
        });
        map.addLayer(
          {
            id: 'rotaviva-satellite-layer',
            type: 'raster',
            source: 'rotaviva-satellite',
            layout: {
              visibility: isSat ? 'visible' : 'none',
            },
          },
          beforeLayerId
        );
        map.triggerRepaint();
      } catch {
        // Ignore if source unavailable
      }
    };

    const handleMoveEnd = () => {
      syncGridLayer(map);
    };

    const handleMoveStart = (e: {originalEvent?: Event}) => {
      if (e.originalEvent) {
        if (orbitRafRef.current !== null) {
          cancelAnimationFrame(orbitRafRef.current);
          orbitRafRef.current = null;
        }
        latestPropsRef.current.onStopFollowGps();
      }
    };

    const handleRotate = () => {
      if (!vehicleElRef.current) return;
      const {
        showProfileSphere: sphere,
        userPhotoUrl: photo,
        userInitials: initials,
        userDisplayName: displayName,
        vehicleCursor: cursorStyle = 'arrow',
        activeHeading: heading,
        currentStreetName: street,
      } = latestPropsRef.current;
      vehicleElRef.current.innerHTML = buildVehicleInnerHtml({
        showProfileSphere: sphere,
        userPhotoUrl: photo,
        userInitials: initials,
        userDisplayName: displayName,
        vehicleCursor: cursorStyle,
        headingRelDeg: heading - map.getBearing(),
        streetName: street,
      });
    };

    const handleZoom = () => {
      syncVehicle3DLayer(map);
    };

    const handleMapClick = (e: maplibregl.MapMouseEvent) => {
      const coords = {
        lat: Number(e.lngLat.lat.toFixed(6)),
        lng: Number(e.lngLat.lng.toFixed(6)),
      };

      if (latestPropsRef.current.isDrawingRoad) {
        latestPropsRef.current.onAddDraftPoint(coords);
        return;
      }

      if (latestPropsRef.current.isAddingPlace) {
        latestPropsRef.current.onPickPlaceCoords(coords);
        return;
      }

      if (latestPropsRef.current.isAddingRegion) {
        latestPropsRef.current.onPickRegionCoords(coords);
        return;
      }

      if (latestPropsRef.current.isAddingBuilding) {
        latestPropsRef.current.onPickBuildingCoords(coords);
        return;
      }

      if (latestPropsRef.current.isDrawingWaterway) {
        latestPropsRef.current.onAddWaterwayPoint(coords);
        return;
      }

      if (latestPropsRef.current.isAddingCrosswalk) {
        latestPropsRef.current.onPickCrosswalkCoords(coords);
        return;
      }

      if (latestPropsRef.current.isAddingToll) {
        latestPropsRef.current.onPickTollCoords(coords);
        return;
      }

      if (latestPropsRef.current.isAddingRoundabout) {
        latestPropsRef.current.onPickRoundaboutCoords(coords);
        return;
      }

      if (latestPropsRef.current.isAddingBridge) {
        latestPropsRef.current.onPickBridgeCoords(coords);
        return;
      }

      if (latestPropsRef.current.isAddingStreetLight) {
        latestPropsRef.current.onPickStreetLightCoords(coords);
        return;
      }

      if (map.getLayer('rotaviva-routes-alt')) {
        const routeFeatures = map.queryRenderedFeatures(e.point, {
          layers: ['rotaviva-routes-alt'],
        });
        if (routeFeatures.length > 0 && routeFeatures[0].properties?.id) {
          latestPropsRef.current.onSelectRoute(
            String(routeFeatures[0].properties.id)
          );
          return;
        }
      }

      const buildingHitLayers = [
        'rotaviva-buildings-3d',
        'rotaviva-buildings-labels-layer',
      ].filter((id) => Boolean(map.getLayer(id)));
      if (buildingHitLayers.length > 0) {
        const buildingFeatures = map.queryRenderedFeatures(e.point, {
          layers: buildingHitLayers,
        });
        if (
          buildingFeatures.length > 0 &&
          buildingFeatures[0].properties?.id
        ) {
          const buildingId = String(buildingFeatures[0].properties.id);
          const building = latestPropsRef.current.mapBuildings.find(
            (b) => b.id === buildingId
          );
          if (building) {
            buildingPopupRef.current?.remove();
            const bMeta =
              BUILDING_STYLE_META[building.buildingType] ??
              BUILDING_STYLE_META.commercial;
            const ownerUid = latestPropsRef.current.currentUserId;
            const canDelete =
              !building.ownerId ||
              (Boolean(ownerUid) && building.ownerId === ownerUid);
            const creatorLabel =
              !building.ownerId ||
              (Boolean(ownerUid) && building.ownerId === ownerUid)
                ? 'Adicionado por você'
                : `Por ${building.creatorName || 'Motorista'}`;
            const hexClean = building.color.replace('#', '');
            const rVal = parseInt(hexClean.slice(0, 2), 16) || 0;
            const gVal = parseInt(hexClean.slice(2, 4), 16) || 0;
            const bVal = parseInt(hexClean.slice(4, 6), 16) || 0;
            const isLightBadge = (rVal * 299 + gVal * 587 + bVal * 114) / 1000 > 175;
            const popupEl = document.createElement('div');
            popupEl.className = 'p-1 min-w-[250px] space-y-2';
            popupEl.innerHTML = `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                <span style="font-size:11px;font-weight:700;padding:2px 8px;border-radius:9999px;background:${escapeHtml(building.color)};color:${isLightBadge ? '#0f172a' : '#ffffff'};border:1px solid ${isLightBadge ? '#cbd5e1' : 'transparent'};">${bMeta.emoji} ${escapeHtml(bMeta.label)} 3D</span>
                <span style="font-size:10px;font-weight:700;color:#475569;">${Math.round(building.heightMeters)}m alt · ${Math.round(building.widthMeters)}×${Math.round(building.depthMeters)}m</span>
              </div>
              <div style="font-size:15px;font-weight:800;color:#0f172a;">${escapeHtml(building.name)}</div>
              <div style="font-size:11px;color:#64748b;">${escapeHtml(creatorLabel)}</div>
              <div style="display:flex;gap:6px;padding-top:4px;flex-wrap:wrap;">
                <button data-action="focus" style="padding:7px 10px;border-radius:8px;background:#f1f5f9;color:#0f172a;font-size:12px;font-weight:600;border:none;cursor:pointer;">Ver 3D</button>
                <button data-action="copy" style="padding:7px 10px;border-radius:8px;background:#e0e7ff;color:#3730a3;font-size:12px;font-weight:700;border:none;cursor:pointer;">Copiar</button>
                <button data-action="route" style="flex:1;padding:7px 10px;border-radius:8px;background:#0284c7;color:#fff;font-size:12px;font-weight:700;border:none;cursor:pointer;">Dar rota</button>
                ${canDelete ? '<button data-action="delete" style="padding:7px 10px;border-radius:8px;background:#fee2e2;color:#b91c1c;font-size:12px;font-weight:600;border:none;cursor:pointer;">Excluir</button>' : ''}
              </div>
            `;
            popupEl
              .querySelector('[data-action="focus"]')
              ?.addEventListener('click', () => {
                latestPropsRef.current.onFocusMapBuilding(building);
                buildingPopupRef.current?.remove();
              });
            popupEl
              .querySelector('[data-action="copy"]')
              ?.addEventListener('click', () => {
                latestPropsRef.current.onCopyMapBuilding(building);
                buildingPopupRef.current?.remove();
              });
            popupEl
              .querySelector('[data-action="route"]')
              ?.addEventListener('click', () => {
                latestPropsRef.current.onRouteToMapBuilding(building);
                buildingPopupRef.current?.remove();
              });
            popupEl
              .querySelector('[data-action="delete"]')
              ?.addEventListener('click', () => {
                latestPropsRef.current.onDeleteMapBuilding(building.id);
                buildingPopupRef.current?.remove();
              });
            buildingPopupRef.current = new maplibregl.Popup({
              closeButton: true,
              offset: 12,
            })
              .setLngLat([building.coordinates.lng, building.coordinates.lat])
              .setDOMContent(popupEl)
              .addTo(map);
            return;
          }
        }
      }

      const crosswalkHitLayers = [
        'rotaviva-crosswalks-pads-fill',
        'rotaviva-crosswalks-markers-circle',
      ].filter((id) => Boolean(map.getLayer(id)));
      if (crosswalkHitLayers.length > 0) {
        const cwFeatures = map.queryRenderedFeatures(e.point, {
          layers: crosswalkHitLayers,
        });
        if (cwFeatures.length > 0 && cwFeatures[0].properties?.id) {
          const cwId = String(cwFeatures[0].properties.id);
          const cw = latestPropsRef.current.mapCrosswalks.find(
            (item) => item.id === cwId
          );
          if (cw) {
            crosswalkPopupRef.current?.remove();
            const ownerUid = latestPropsRef.current.currentUserId;
            const canEdit =
              !cw.ownerId || (Boolean(ownerUid) && cw.ownerId === ownerUid);
            const creatorLabel =
              !cw.ownerId || (Boolean(ownerUid) && cw.ownerId === ownerUid)
                ? 'Adicionada por você'
                : `Por ${cw.creatorName || 'Motorista'}`;
            const popupEl = document.createElement('div');
            popupEl.className = 'p-1 min-w-[235px] space-y-2';
            popupEl.innerHTML = `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                <span style="font-size:11px;font-weight:700;padding:2px 8px;border-radius:9999px;background:#0f172a;color:#f8fafc;">🚸 Faixa de Pedestres</span>
                <span style="font-size:10px;font-weight:600;color:#475569;">${Math.round(cw.widthMeters)} m · ${Math.round(cw.bearingDeg)}°</span>
              </div>
              <div style="font-size:15px;font-weight:800;color:#0f172a;">${escapeHtml(cw.name)}</div>
              <div style="font-size:11px;color:#64748b;">${escapeHtml(creatorLabel)}</div>
              <div style="display:flex;gap:6px;padding-top:4px;flex-wrap:wrap;">
                ${canEdit ? '<button data-action="rotate" style="padding:7px 10px;border-radius:8px;background:#fef3c7;color:#92400e;font-size:12px;font-weight:700;border:none;cursor:pointer;">Girar +15°</button>' : ''}
                <button data-action="route" style="flex:1;padding:7px 10px;border-radius:8px;background:#0284c7;color:#fff;font-size:12px;font-weight:700;border:none;cursor:pointer;">Dar rota</button>
                ${canEdit ? '<button data-action="delete" style="padding:7px 10px;border-radius:8px;background:#fee2e2;color:#b91c1c;font-size:12px;font-weight:600;border:none;cursor:pointer;">Excluir</button>' : ''}
              </div>
            `;
            popupEl
              .querySelector('[data-action="rotate"]')
              ?.addEventListener('click', () => {
                latestPropsRef.current.onRotateMapCrosswalk(cw);
                crosswalkPopupRef.current?.remove();
              });
            popupEl
              .querySelector('[data-action="route"]')
              ?.addEventListener('click', () => {
                latestPropsRef.current.onRouteToMapCrosswalk(cw);
                crosswalkPopupRef.current?.remove();
              });
            popupEl
              .querySelector('[data-action="delete"]')
              ?.addEventListener('click', () => {
                latestPropsRef.current.onDeleteMapCrosswalk(cw.id);
                crosswalkPopupRef.current?.remove();
              });
            crosswalkPopupRef.current = new maplibregl.Popup({
              closeButton: true,
              offset: 12,
            })
              .setLngLat([cw.coordinates.lng, cw.coordinates.lat])
              .setDOMContent(popupEl)
              .addTo(map);
            return;
          }
        }
      }

      const tollHitLayers = [
        'rotaviva-tolls-3d-layer',
        'rotaviva-tolls-apron-fill',
        'rotaviva-tolls-labels-layer',
      ].filter((id) => Boolean(map.getLayer(id)));
      if (tollHitLayers.length > 0) {
        const tollFeatures = map.queryRenderedFeatures(e.point, {
          layers: tollHitLayers,
        });
        if (tollFeatures.length > 0 && tollFeatures[0].properties?.id) {
          const tollId = String(tollFeatures[0].properties.id);
          const toll = latestPropsRef.current.mapTolls.find(
            (item) => item.id === tollId
          );
          if (toll) {
            tollPopupRef.current?.remove();
            const ownerUid = latestPropsRef.current.currentUserId;
            const canEdit =
              !toll.ownerId || (Boolean(ownerUid) && toll.ownerId === ownerUid);
            const creatorLabel =
              !toll.ownerId || (Boolean(ownerUid) && toll.ownerId === ownerUid)
                ? 'Adicionado por você'
                : `Por ${toll.creatorName || 'Motorista'}`;
            const popupEl = document.createElement('div');
            popupEl.className = 'p-1 min-w-[245px] space-y-2';
            popupEl.innerHTML = `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                <span style="font-size:11px;font-weight:700;padding:2px 8px;border-radius:9999px;background:#0284c7;color:#ffffff;">🛂 Pedágio 3D</span>
                <span style="font-size:11px;font-weight:800;color:#b45309;background:#fef3c7;padding:2px 8px;border-radius:9999px;">${escapeHtml(formatTollFeeBrl(toll.feeAmount))}</span>
              </div>
              <div style="font-size:15px;font-weight:800;color:#0f172a;">${escapeHtml(toll.name)}</div>
              <div style="font-size:11px;color:#475569;">${toll.lanesCount} cabines · ${Math.round(toll.widthMeters)} m · ${Math.round(toll.bearingDeg)}°</div>
              <div style="font-size:11px;color:#64748b;">${escapeHtml(creatorLabel)}</div>
              <div style="display:flex;gap:6px;padding-top:4px;flex-wrap:wrap;">
                ${canEdit ? '<button data-action="rotate" style="padding:7px 10px;border-radius:8px;background:#fef3c7;color:#92400e;font-size:12px;font-weight:700;border:none;cursor:pointer;">Girar +15°</button>' : ''}
                <button data-action="route" style="flex:1;padding:7px 10px;border-radius:8px;background:#0284c7;color:#fff;font-size:12px;font-weight:700;border:none;cursor:pointer;">Dar rota</button>
                ${canEdit ? '<button data-action="delete" style="padding:7px 10px;border-radius:8px;background:#fee2e2;color:#b91c1c;font-size:12px;font-weight:600;border:none;cursor:pointer;">Excluir</button>' : ''}
              </div>
            `;
            popupEl
              .querySelector('[data-action="rotate"]')
              ?.addEventListener('click', () => {
                latestPropsRef.current.onRotateMapToll(toll);
                tollPopupRef.current?.remove();
              });
            popupEl
              .querySelector('[data-action="route"]')
              ?.addEventListener('click', () => {
                latestPropsRef.current.onRouteToMapToll(toll);
                tollPopupRef.current?.remove();
              });
            popupEl
              .querySelector('[data-action="delete"]')
              ?.addEventListener('click', () => {
                latestPropsRef.current.onDeleteMapToll(toll.id);
                tollPopupRef.current?.remove();
              });
            tollPopupRef.current = new maplibregl.Popup({
              closeButton: true,
              offset: 12,
            })
              .setLngLat([toll.coordinates.lng, toll.coordinates.lat])
              .setDOMContent(popupEl)
              .addTo(map);
            return;
          }
        }
      }

      const roundaboutHitLayers = [
        'rotaviva-roundabouts-3d-layer',
        'rotaviva-roundabouts-pavement-fill',
        'rotaviva-roundabouts-labels-layer',
      ].filter((id) => Boolean(map.getLayer(id)));
      if (roundaboutHitLayers.length > 0) {
        const rbFeatures = map.queryRenderedFeatures(e.point, {
          layers: roundaboutHitLayers,
        });
        if (rbFeatures.length > 0 && rbFeatures[0].properties?.id) {
          const rbId = String(rbFeatures[0].properties.id);
          const rb = latestPropsRef.current.mapRoundabouts.find(
            (item) => item.id === rbId
          );
          if (rb) {
            roundaboutPopupRef.current?.remove();
            const ownerUid = latestPropsRef.current.currentUserId;
            const canEdit =
              !rb.ownerId || (Boolean(ownerUid) && rb.ownerId === ownerUid);
            const creatorLabel =
              !rb.ownerId || (Boolean(ownerUid) && rb.ownerId === ownerUid)
                ? 'Adicionada por você'
                : `Por ${rb.creatorName || 'Motorista'}`;
            const popupEl = document.createElement('div');
            popupEl.className = 'p-1 min-w-[235px] space-y-2';
            popupEl.innerHTML = `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                <span style="font-size:11px;font-weight:700;padding:2px 8px;border-radius:9999px;background:#059669;color:#ffffff;">🔄 Rotatória 3D</span>
                <span style="font-size:11px;font-weight:800;color:#065f46;background:#d1fae5;padding:2px 8px;border-radius:9999px;">Ø ${Math.round(rb.outerRadiusMeters * 2)} m</span>
              </div>
              <div style="font-size:15px;font-weight:800;color:#0f172a;">${escapeHtml(rb.name)}</div>
              <div style="font-size:11px;color:#475569;">${rb.lanesCount} faixa${rb.lanesCount === 1 ? '' : 's'} · Ilha Ø ${Math.round(rb.innerRadiusMeters * 2)} m</div>
              <div style="font-size:11px;color:#64748b;">${escapeHtml(creatorLabel)}</div>
              <div style="display:flex;gap:6px;padding-top:4px;flex-wrap:wrap;">
                <button data-action="route" style="flex:1;padding:7px 10px;border-radius:8px;background:#0284c7;color:#fff;font-size:12px;font-weight:700;border:none;cursor:pointer;">Dar rota</button>
                ${canEdit ? '<button data-action="delete" style="padding:7px 10px;border-radius:8px;background:#fee2e2;color:#b91c1c;font-size:12px;font-weight:600;border:none;cursor:pointer;">Excluir</button>' : ''}
              </div>
            `;
            popupEl
              .querySelector('[data-action="route"]')
              ?.addEventListener('click', () => {
                latestPropsRef.current.onRouteToMapRoundabout(rb);
                roundaboutPopupRef.current?.remove();
              });
            popupEl
              .querySelector('[data-action="delete"]')
              ?.addEventListener('click', () => {
                latestPropsRef.current.onDeleteMapRoundabout(rb.id);
                roundaboutPopupRef.current?.remove();
              });
            roundaboutPopupRef.current = new maplibregl.Popup({
              closeButton: true,
              offset: 12,
            })
              .setLngLat([rb.coordinates.lng, rb.coordinates.lat])
              .setDOMContent(popupEl)
              .addTo(map);
            return;
          }
        }
      }

      const bridgeHitLayers = [
        'rotaviva-bridges-3d-layer',
        'rotaviva-bridges-labels-layer',
      ].filter((id) => Boolean(map.getLayer(id)));
      if (bridgeHitLayers.length > 0) {
        const brFeatures = map.queryRenderedFeatures(e.point, {
          layers: bridgeHitLayers,
        });
        if (brFeatures.length > 0 && brFeatures[0].properties?.id) {
          const bridgeId = String(brFeatures[0].properties.id);
          const bridge = latestPropsRef.current.mapBridges.find(
            (item) => item.id === bridgeId
          );
          if (bridge) {
            bridgePopupRef.current?.remove();
            const brMeta =
              BRIDGE_STYLE_META[bridge.bridgeType] ??
              BRIDGE_STYLE_META.cable_stayed;
            const ownerUid = latestPropsRef.current.currentUserId;
            const canEdit =
              !bridge.ownerId || (Boolean(ownerUid) && bridge.ownerId === ownerUid);
            const creatorLabel =
              !bridge.ownerId || (Boolean(ownerUid) && bridge.ownerId === ownerUid)
                ? 'Adicionada por você'
                : `Por ${bridge.creatorName || 'Motorista'}`;
            const popupEl = document.createElement('div');
            popupEl.className = 'p-1 min-w-[245px] space-y-2';
            popupEl.innerHTML = `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                <span style="font-size:11px;font-weight:700;padding:2px 8px;border-radius:9999px;background:${brMeta.color};color:#ffffff;">${brMeta.emoji} ${escapeHtml(brMeta.label)} 3D</span>
                <span style="font-size:11px;font-weight:800;color:#0c4a6e;background:#e0f2fe;padding:2px 8px;border-radius:9999px;">${Math.round(bridge.lengthMeters)}m · alt ${Math.round(bridge.clearanceMeters)}m</span>
              </div>
              <div style="font-size:15px;font-weight:800;color:#0f172a;">${escapeHtml(bridge.name)}</div>
              <div style="font-size:11px;color:#475569;">Largura ${Math.round(bridge.widthMeters)} m · Direção ${Math.round(bridge.bearingDeg)}°</div>
              <div style="font-size:11px;color:#64748b;">${escapeHtml(creatorLabel)}</div>
              <div style="display:flex;gap:6px;padding-top:4px;flex-wrap:wrap;">
                ${canEdit ? '<button data-action="rotate" style="padding:7px 10px;border-radius:8px;background:#fef3c7;color:#92400e;font-size:12px;font-weight:700;border:none;cursor:pointer;">Girar +15°</button>' : ''}
                <button data-action="route" style="flex:1;padding:7px 10px;border-radius:8px;background:#0284c7;color:#fff;font-size:12px;font-weight:700;border:none;cursor:pointer;">Dar rota</button>
                ${canEdit ? '<button data-action="delete" style="padding:7px 10px;border-radius:8px;background:#fee2e2;color:#b91c1c;font-size:12px;font-weight:600;border:none;cursor:pointer;">Excluir</button>' : ''}
              </div>
            `;
            popupEl
              .querySelector('[data-action="rotate"]')
              ?.addEventListener('click', () => {
                latestPropsRef.current.onRotateMapBridge(bridge);
                bridgePopupRef.current?.remove();
              });
            popupEl
              .querySelector('[data-action="route"]')
              ?.addEventListener('click', () => {
                latestPropsRef.current.onRouteToMapBridge(bridge);
                bridgePopupRef.current?.remove();
              });
            popupEl
              .querySelector('[data-action="delete"]')
              ?.addEventListener('click', () => {
                latestPropsRef.current.onDeleteMapBridge(bridge.id);
                bridgePopupRef.current?.remove();
              });
            bridgePopupRef.current = new maplibregl.Popup({
              closeButton: true,
              offset: 12,
            })
              .setLngLat([bridge.coordinates.lng, bridge.coordinates.lat])
              .setDOMContent(popupEl)
              .addTo(map);
            return;
          }
        }
      }

      const streetLightHitLayers = [
        'rotaviva-streetlights-3d-layer',
        'rotaviva-streetlights-base-fill',
        'rotaviva-streetlights-labels-layer',
      ].filter((id) => Boolean(map.getLayer(id)));
      if (streetLightHitLayers.length > 0) {
        const slFeatures = map.queryRenderedFeatures(e.point, {
          layers: streetLightHitLayers,
        });
        if (slFeatures.length > 0 && slFeatures[0].properties?.id) {
          const lightId = String(slFeatures[0].properties.id);
          const light = latestPropsRef.current.mapStreetLights.find(
            (item) => item.id === lightId
          );
          if (light) {
            streetLightPopupRef.current?.remove();
            const slMeta =
              STREET_LIGHT_STYLE_META[light.lightStyle] ??
              STREET_LIGHT_STYLE_META.single;
            const ownerUid = latestPropsRef.current.currentUserId;
            const canEdit =
              !light.ownerId || (Boolean(ownerUid) && light.ownerId === ownerUid);
            const creatorLabel =
              !light.ownerId || (Boolean(ownerUid) && light.ownerId === ownerUid)
                ? 'Adicionado por você'
                : `Por ${light.creatorName || 'Motorista'}`;
            const isLit = latestPropsRef.current.darkMode;
            const popupEl = document.createElement('div');
            popupEl.className = 'p-1 min-w-[235px] space-y-2';
            popupEl.innerHTML = `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                <span style="font-size:11px;font-weight:700;padding:2px 8px;border-radius:9999px;background:#f59e0b;color:#0f172a;">${slMeta.emoji} ${escapeHtml(slMeta.label)}</span>
                <span style="font-size:11px;font-weight:800;color:${isLit ? '#92400e' : '#475569'};background:${isLit ? '#fef08a' : '#f1f5f9'};padding:2px 8px;border-radius:9999px;">${isLit ? '🌙 Aceso (Noite)' : '☀️ Apagado (Dia)'}</span>
              </div>
              <div style="font-size:15px;font-weight:800;color:#0f172a;">${escapeHtml(light.name)}</div>
              <div style="font-size:11px;color:#475569;">Altura ${Math.round(light.heightMeters)} m · Direção ${Math.round(light.bearingDeg)}°</div>
              <div style="font-size:11px;color:#64748b;">${escapeHtml(creatorLabel)}</div>
              <div style="display:flex;gap:6px;padding-top:4px;flex-wrap:wrap;">
                ${canEdit ? '<button data-action="rotate" style="flex:1;padding:7px 10px;border-radius:8px;background:#fef3c7;color:#92400e;font-size:12px;font-weight:700;border:none;cursor:pointer;">Girar +45°</button>' : ''}
                ${canEdit ? '<button data-action="delete" style="padding:7px 10px;border-radius:8px;background:#fee2e2;color:#b91c1c;font-size:12px;font-weight:600;border:none;cursor:pointer;">Excluir</button>' : ''}
              </div>
            `;
            popupEl
              .querySelector('[data-action="rotate"]')
              ?.addEventListener('click', () => {
                latestPropsRef.current.onRotateMapStreetLight(light);
                streetLightPopupRef.current?.remove();
              });
            popupEl
              .querySelector('[data-action="delete"]')
              ?.addEventListener('click', () => {
                latestPropsRef.current.onDeleteMapStreetLight(light.id);
                streetLightPopupRef.current?.remove();
              });
            streetLightPopupRef.current = new maplibregl.Popup({
              closeButton: true,
              offset: 12,
            })
              .setLngLat([light.coordinates.lng, light.coordinates.lat])
              .setDOMContent(popupEl)
              .addTo(map);
            return;
          }
        }
      }

      const roadQueryLayers = [
        'rotaviva-custom-roads-fill',
        'rotaviva-custom-roads-realistic-asphalt',
        'rotaviva-custom-roads-oneway',
        'rotaviva-custom-roads-label',
      ].filter((id) => Boolean(map.getLayer(id)));
      if (roadQueryLayers.length > 0) {
        const roadFeatures = map.queryRenderedFeatures(e.point, {
          layers: roadQueryLayers,
        });
        if (roadFeatures.length > 0 && roadFeatures[0].properties?.id) {
          const roadId = String(roadFeatures[0].properties.id);
          const road = latestPropsRef.current.customRoads.find(
            (r) => r.id === roadId
          );
          if (road) {
            openRoadPopup(road, e.lngLat);
            return;
          }
        }
      }

      if (map.getLayer('rotaviva-map-regions-labels-layer')) {
        const regionFeatures = map.queryRenderedFeatures(e.point, {
          layers: ['rotaviva-map-regions-labels-layer'],
        });
        if (regionFeatures.length > 0 && regionFeatures[0].properties?.id) {
          const regionId = String(regionFeatures[0].properties.id);
          const region = latestPropsRef.current.mapRegions.find(
            (r) => r.id === regionId
          );
          if (region) {
            regionPopupRef.current?.remove();
            const rMeta =
              MAP_REGION_META[region.regionType] ??
              MAP_REGION_META.neighborhood;
            const ownerUid = latestPropsRef.current.currentUserId;
            const canDelete =
              !region.ownerId ||
              (Boolean(ownerUid) && region.ownerId === ownerUid);
            const creatorLabel =
              !region.ownerId ||
              (Boolean(ownerUid) && region.ownerId === ownerUid)
                ? 'Adicionada por você'
                : `Por ${region.creatorName || 'Motorista'}`;
            const popupEl = document.createElement('div');
            popupEl.className = 'p-1 min-w-[225px] space-y-2';
            popupEl.innerHTML = `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                <span style="font-size:11px;font-weight:700;padding:2px 8px;border-radius:9999px;background:${rMeta.color};color:#ffffff;">${rMeta.emoji} ${escapeHtml(rMeta.label)}</span>
                <span style="font-size:10px;font-weight:600;color:#475569;">Raio ${formatDistance(region.radiusMeters)}</span>
              </div>
              <div style="font-size:15px;font-weight:800;color:#0f172a;">${escapeHtml(region.name)}</div>
              <div style="font-size:11px;color:#64748b;">${escapeHtml(creatorLabel)}</div>
              <div style="display:flex;gap:6px;padding-top:4px;">
                <button data-action="focus" style="padding:7px 10px;border-radius:8px;background:#f1f5f9;color:#0f172a;font-size:12px;font-weight:600;border:none;cursor:pointer;">Ver</button>
                <button data-action="route" style="flex:1;padding:7px 10px;border-radius:8px;background:#0284c7;color:#fff;font-size:12px;font-weight:700;border:none;cursor:pointer;">Dar rota</button>
                ${canDelete ? '<button data-action="delete" style="padding:7px 10px;border-radius:8px;background:#fee2e2;color:#b91c1c;font-size:12px;font-weight:600;border:none;cursor:pointer;">Excluir</button>' : ''}
              </div>
            `;
            popupEl
              .querySelector('[data-action="focus"]')
              ?.addEventListener('click', () => {
                latestPropsRef.current.onFocusMapRegion(region);
                regionPopupRef.current?.remove();
              });
            popupEl
              .querySelector('[data-action="route"]')
              ?.addEventListener('click', () => {
                latestPropsRef.current.onRouteToMapRegion(region);
                regionPopupRef.current?.remove();
              });
            popupEl
              .querySelector('[data-action="delete"]')
              ?.addEventListener('click', () => {
                latestPropsRef.current.onDeleteMapRegion(region.id);
                regionPopupRef.current?.remove();
              });
            regionPopupRef.current = new maplibregl.Popup({
              closeButton: true,
              offset: 12,
            })
              .setLngLat([region.coordinates.lng, region.coordinates.lat])
              .setDOMContent(popupEl)
              .addTo(map);
            return;
          }
        }
      }

      const waterwayHitLayers = [
        'rotaviva-waterways-polygons-fill',
        'rotaviva-waterways-lines-fill',
        'rotaviva-waterways-labels-layer',
      ].filter((id) => Boolean(map.getLayer(id)));
      if (waterwayHitLayers.length > 0) {
        const waterwayFeatures = map.queryRenderedFeatures(e.point, {
          layers: waterwayHitLayers,
        });
        if (
          waterwayFeatures.length > 0 &&
          waterwayFeatures[0].properties?.id
        ) {
          const waterId = String(waterwayFeatures[0].properties.id);
          const waterway = latestPropsRef.current.mapWaterways.find(
            (w) => w.id === waterId
          );
          if (waterway) {
            waterwayPopupRef.current?.remove();
            const wMeta =
              WATERWAY_META[waterway.waterType] ?? WATERWAY_META.river;
            const ownerUid = latestPropsRef.current.currentUserId;
            const canDelete =
              !waterway.ownerId ||
              (Boolean(ownerUid) && waterway.ownerId === ownerUid);
            const creatorLabel =
              !waterway.ownerId ||
              (Boolean(ownerUid) && waterway.ownerId === ownerUid)
                ? 'Adicionado por você'
                : `Por ${waterway.creatorName || 'Motorista'}`;
            const sizeLabel =
              waterway.waterType === 'lake'
                ? `Diâmetro ${formatDistance(waterway.widthMeters)}`
                : `Largura ${formatDistance(waterway.widthMeters)} · ${formatDistance(computePolylineLengthMeters(waterway.points))}`;
            const popupEl = document.createElement('div');
            popupEl.className = 'p-1 min-w-[235px] space-y-2';
            popupEl.innerHTML = `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                <span style="font-size:11px;font-weight:700;padding:2px 8px;border-radius:9999px;background:${wMeta.color};color:#ffffff;">${wMeta.emoji} ${escapeHtml(wMeta.label)}</span>
                <span style="font-size:10px;font-weight:600;color:#475569;">${escapeHtml(sizeLabel)}</span>
              </div>
              <div style="font-size:15px;font-weight:800;color:#0f172a;">${escapeHtml(waterway.name)}</div>
              <div style="font-size:11px;color:#64748b;">${escapeHtml(creatorLabel)}</div>
              <div style="display:flex;gap:6px;padding-top:4px;">
                <button data-action="focus" style="padding:7px 10px;border-radius:8px;background:#f1f5f9;color:#0f172a;font-size:12px;font-weight:600;border:none;cursor:pointer;">Ver</button>
                <button data-action="route" style="flex:1;padding:7px 10px;border-radius:8px;background:#0284c7;color:#fff;font-size:12px;font-weight:700;border:none;cursor:pointer;">Dar rota</button>
                ${canDelete ? '<button data-action="delete" style="padding:7px 10px;border-radius:8px;background:#fee2e2;color:#b91c1c;font-size:12px;font-weight:600;border:none;cursor:pointer;">Excluir</button>' : ''}
              </div>
            `;
            popupEl
              .querySelector('[data-action="focus"]')
              ?.addEventListener('click', () => {
                latestPropsRef.current.onFocusMapWaterway(waterway);
                waterwayPopupRef.current?.remove();
              });
            popupEl
              .querySelector('[data-action="route"]')
              ?.addEventListener('click', () => {
                latestPropsRef.current.onRouteToMapWaterway(waterway);
                waterwayPopupRef.current?.remove();
              });
            popupEl
              .querySelector('[data-action="delete"]')
              ?.addEventListener('click', () => {
                latestPropsRef.current.onDeleteMapWaterway(waterway.id);
                waterwayPopupRef.current?.remove();
              });
            waterwayPopupRef.current = new maplibregl.Popup({
              closeButton: true,
              offset: 12,
            })
              .setLngLat(e.lngLat)
              .setDOMContent(popupEl)
              .addTo(map);
            return;
          }
        }
      }

      if (!latestPropsRef.current.isNavigating) {
        latestPropsRef.current.onMapClick(coords);
      }
    };

    const handleMouseMove = (e: maplibregl.MapMouseEvent) => {
      if (!latestPropsRef.current.isDrawingRoad) {
        if (hoverPreviewPointRef.current) {
          hoverPreviewPointRef.current = null;
          updateDraftPreview(map, null);
        }
        if (
          latestPropsRef.current.isAddingPlace ||
          latestPropsRef.current.isAddingRegion ||
          latestPropsRef.current.isAddingBuilding ||
          latestPropsRef.current.isDrawingWaterway ||
          latestPropsRef.current.isAddingCrosswalk ||
          latestPropsRef.current.isAddingToll ||
          latestPropsRef.current.isAddingRoundabout ||
          latestPropsRef.current.isAddingBridge ||
          latestPropsRef.current.isAddingStreetLight
        ) {
          map.getCanvas().style.cursor = 'crosshair';
          return;
        }
        const hitLayers = [
          'rotaviva-buildings-3d',
          'rotaviva-buildings-labels-layer',
          'rotaviva-bridges-3d-layer',
          'rotaviva-bridges-labels-layer',
          'rotaviva-streetlights-3d-layer',
          'rotaviva-streetlights-base-fill',
          'rotaviva-roundabouts-3d-layer',
          'rotaviva-roundabouts-pavement-fill',
          'rotaviva-roundabouts-labels-layer',
          'rotaviva-tolls-3d-layer',
          'rotaviva-tolls-apron-fill',
          'rotaviva-tolls-labels-layer',
          'rotaviva-crosswalks-pads-fill',
          'rotaviva-crosswalks-markers-circle',
          'rotaviva-custom-roads-fill',
          'rotaviva-custom-roads-realistic-asphalt',
          'rotaviva-custom-roads-oneway',
          'rotaviva-custom-roads-label',
          'rotaviva-map-regions-labels-layer',
          'rotaviva-waterways-polygons-fill',
          'rotaviva-waterways-lines-fill',
          'rotaviva-waterways-labels-layer',
        ].filter((id) => Boolean(map.getLayer(id)));
        const hoveredRoad =
          hitLayers.length > 0
            ? map.queryRenderedFeatures(e.point, {layers: hitLayers}).length > 0
            : false;
        map.getCanvas().style.cursor = hoveredRoad ? 'pointer' : '';
        return;
      }
      const hoverCoords = {
        lat: Number(e.lngLat.lat.toFixed(6)),
        lng: Number(e.lngLat.lng.toFixed(6)),
      };
      hoverPreviewPointRef.current = hoverCoords;
      updateDraftPreview(map, hoverCoords);
    };

    const handleMouseLeave = () => {
      hoverPreviewPointRef.current = null;
      updateDraftPreview(map, null);
    };

    map.on('style.load', handleStyleLoad);
    map.on('load', handleStyleLoad);
    map.on('sourcedata', handleSatelliteSourceData);
    map.on('error', handleSatelliteError);
    map.on('moveend', handleMoveEnd);
    map.on('dragstart', handleMoveStart);
    map.on('wheel', handleMoveStart);
    map.on('touchstart', handleMoveStart);
    map.on('rotate', handleRotate);
    map.on('zoom', handleZoom);
    map.on('click', handleMapClick);
    map.on('mousemove', handleMouseMove);
    map.on('mouseout', handleMouseLeave);

    if (map.isStyleLoaded() || Boolean(map.getLayer('rotaviva-canvas-bg'))) {
      handleStyleLoad();
    }

    const vehicleEl = document.createElement('div');
    vehicleEl.style.pointerEvents = 'none';
    vehicleElRef.current = vehicleEl;
    vehicleMarkerRef.current = new maplibregl.Marker({
      element: vehicleEl,
      anchor: 'center',
    })
      .setLngLat([
        activePosition?.lng ?? defaultCenter.lng,
        activePosition?.lat ?? defaultCenter.lat,
      ])
      .addTo(map);

    controllerRef.current = {
      flyTo: (target, zoom, pitch, bearing) => {
        if (orbitRafRef.current !== null) {
          cancelAnimationFrame(orbitRafRef.current);
          orbitRafRef.current = null;
        }
        map.flyTo({
          center: [target.lng, target.lat],
          ...(zoom !== undefined ? {zoom} : {}),
          ...(pitch !== undefined ? {pitch} : {}),
          ...(bearing !== undefined ? {bearing} : {}),
          duration: 850,
        });
      },
      zoomBy: (deltaZoom) => {
        map.zoomTo(
          Math.max(3, Math.min(20, map.getZoom() + deltaZoom)),
          {duration: 280}
        );
      },
      toggleTilt: () => {
        const currentPitch = map.getPitch();
        map.easeTo({
          pitch: currentPitch > 25 ? 0 : 58,
          duration: 450,
        });
      },
      orbitAround: (target) => {
        if (orbitRafRef.current !== null) {
          cancelAnimationFrame(orbitRafRef.current);
          orbitRafRef.current = null;
          return;
        }
        map.easeTo({
          center: [target.lng, target.lat],
          pitch: 60,
          zoom: Math.max(map.getZoom(), 16.5),
          duration: 700,
        });
        const startBearing = map.getBearing();
        const startTime = performance.now();
        const step = (now: number) => {
          const elapsed = (now - startTime) / 1000;
          if (elapsed > 14) {
            orbitRafRef.current = null;
            return;
          }
          map.setBearing((startBearing + elapsed * 24) % 360);
          orbitRafRef.current = requestAnimationFrame(step);
        };
        orbitRafRef.current = requestAnimationFrame(step);
      },
      resetNorth: () => {
        if (orbitRafRef.current !== null) {
          cancelAnimationFrame(orbitRafRef.current);
          orbitRafRef.current = null;
        }
        map.easeTo({
          bearing: 0,
          pitch: latestPropsRef.current.viewMode === '3d' ? 54 : 0,
          duration: 500,
        });
      },
      flyOverRoute: (route) => {
        if (orbitRafRef.current !== null) {
          cancelAnimationFrame(orbitRafRef.current);
          orbitRafRef.current = null;
        }
        if (route.bounds) {
          map.fitBounds(
            [
              [route.bounds.west, route.bounds.south],
              [route.bounds.east, route.bounds.north],
            ],
            {
              padding: {
                top: 80,
                right: 70,
                bottom: 80,
                left: window.innerWidth >= 768 ? 450 : 40,
              },
              pitch: latestPropsRef.current.viewMode === '3d' ? 45 : 0,
              duration: 900,
            }
          );
        }
      },
      fitBounds: (bounds) => {
        map.fitBounds(
          [
            [bounds.west, bounds.south],
            [bounds.east, bounds.north],
          ],
          {
            padding: {
              top: 70,
              right: 60,
              bottom: 70,
              left: window.innerWidth >= 768 ? 440 : 40,
            },
            duration: 800,
          }
        );
      },
      getCenter: () => {
        const c = map.getCenter();
        return {lat: c.lat, lng: c.lng};
      },
    };

    return () => {
      if (orbitRafRef.current !== null) {
        cancelAnimationFrame(orbitRafRef.current);
      }
      controllerRef.current = null;
      vehicleMarkerRef.current?.remove();
      originMarkerRef.current?.remove();
      destMarkerRef.current?.remove();
      destPopupRef.current?.remove();
      roadPopupRef.current?.remove();
      savedPlacePopupRef.current?.remove();
      publicPlacePopupRef.current?.remove();
      regionPopupRef.current?.remove();
      buildingPopupRef.current?.remove();
      waterwayPopupRef.current?.remove();
      crosswalkPopupRef.current?.remove();
      tollPopupRef.current?.remove();
      roundaboutPopupRef.current?.remove();
      bridgePopupRef.current?.remove();
      streetLightPopupRef.current?.remove();
      draftPlaceMarkerRef.current?.remove();
      draftRegionMarkerRef.current?.remove();
      draftBuildingMarkerRef.current?.remove();
      draftCrosswalkMarkerRef.current?.remove();
      draftTollMarkerRef.current?.remove();
      draftRoundaboutMarkerRef.current?.remove();
      draftBridgeMarkerRef.current?.remove();
      draftStreetLightMarkerRef.current?.remove();
      savedPlaceMarkersRef.current.forEach((m) => m.remove());
      publicPlaceMarkersRef.current.forEach((m) => m.remove());
      draftNodeMarkersRef.current.forEach((m) => m.remove());
      waterwayDraftNodeMarkersRef.current.forEach((m) => m.remove());
      reportMarkersRef.current.forEach((m) => m.remove());
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Switch canvas background theme, satellite layer, & pitch cleanly
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const isSatellite = layers.mapType === 'satellite';

    if (styleReadyRef.current || Boolean(map.getLayer('rotaviva-satellite-layer'))) {
      try {
        if (map.getLayer('rotaviva-satellite-layer')) {
          map.setLayoutProperty(
            'rotaviva-satellite-layer',
            'visibility',
            isSatellite ? 'visible' : 'none'
          );
        }
        if (map.getLayer('rotaviva-satellite-roads-layer')) {
          map.setLayoutProperty(
            'rotaviva-satellite-roads-layer',
            'visibility',
            isSatellite ? 'visible' : 'none'
          );
        }
        if (map.getLayer('rotaviva-grid-minor')) {
          map.setLayoutProperty(
            'rotaviva-grid-minor',
            'visibility',
            isSatellite ? 'none' : 'visible'
          );
        }
        if (map.getLayer('rotaviva-grid-major')) {
          map.setLayoutProperty(
            'rotaviva-grid-major',
            'visibility',
            isSatellite ? 'none' : 'visible'
          );
        }

        if (currentDarkRef.current !== layers.darkMode) {
          currentDarkRef.current = layers.darkMode;
          if (map.getLayer('rotaviva-canvas-bg')) {
            map.setPaintProperty(
              'rotaviva-canvas-bg',
              'background-color',
              layers.darkMode ? '#070d19' : '#e9f0f7'
            );
            syncGridLayer(map);
          }
          map.setLight({
            anchor: 'viewport',
            color: layers.darkMode ? '#dbeafe' : '#fff7ed',
            intensity: layers.darkMode ? 0.42 : 0.56,
            position: [1.35, 215, 36],
          });
          map.setSky({
            'sky-color': layers.darkMode ? '#060e20' : '#60a5fa',
            'horizon-color': layers.darkMode ? '#172554' : '#e0f2fe',
            'fog-color': layers.darkMode ? '#091122' : '#eef4fa',
            'sky-horizon-blend': 0.45,
            'horizon-fog-blend': 0.45,
            'fog-ground-blend': 0.35,
            'atmosphere-blend': 0.85,
          });
          if (map.getLayer('rotaviva-buildings-shadow')) {
            map.setPaintProperty(
              'rotaviva-buildings-shadow',
              'fill-color',
              layers.darkMode ? '#020617' : '#334155'
            );
            map.setPaintProperty(
              'rotaviva-buildings-shadow',
              'fill-opacity',
              layers.darkMode ? 0.45 : 0.2
            );
          }
        }
        map.triggerRepaint();
      } catch {
        // Ignore transient style state while initializing
      }
    }

    map.easeTo({
      pitch: viewMode === '3d' ? (isNavigating ? 64 : 56) : 0,
      duration: 450,
    });
  }, [layers.darkMode, layers.mapType, viewMode, isNavigating, styleLoadedTick]);

  // Update GeoJSON layers when routes, customRoads, visibleRoadTypes, or draftRoadPoints change
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    syncGeoJsonData(map);
  }, [
    styleLoadedTick,
    customRoads,
    visibleRoadTypes,
    routes,
    selectedRoute,
    isDrawingRoad,
    editingRoadId,
    draftRoadPoints,
    draftRoadType,
    draftRoadLabel,
    draftRoadOneWay,
    draftRoadRealistic,
    mapRegions,
    regionTypeFilter,
    isAddingRegion,
    draftRegionCoords,
    draftRegionName,
    draftRegionType,
    draftRegionRadiusMeters,
    mapBuildings,
    isAddingBuilding,
    draftBuildingCoords,
    draftBuildingName,
    draftBuildingType,
    draftBuildingWidthMeters,
    draftBuildingDepthMeters,
    draftBuildingHeightMeters,
    draftBuildingRotationDeg,
    draftBuildingColor,
    mapWaterways,
    isDrawingWaterway,
    draftWaterType,
    draftWaterName,
    draftWaterWidthMeters,
    draftWaterPoints,
    mapCrosswalks,
    isAddingCrosswalk,
    draftCrosswalkCoords,
    draftCrosswalkBearingDeg,
    draftCrosswalkWidthMeters,
    draftCrosswalkName,
    mapTolls,
    isAddingToll,
    draftTollCoords,
    draftTollBearingDeg,
    draftTollWidthMeters,
    draftTollLanesCount,
    draftTollFeeAmount,
    draftTollName,
    mapRoundabouts,
    isAddingRoundabout,
    draftRoundaboutCoords,
    draftRoundaboutOuterMeters,
    draftRoundaboutInnerMeters,
    draftRoundaboutLanesCount,
    draftRoundaboutName,
    mapBridges,
    isAddingBridge,
    draftBridgeCoords,
    draftBridgeType,
    draftBridgeBearingDeg,
    draftBridgeLengthMeters,
    draftBridgeWidthMeters,
    draftBridgeClearanceMeters,
    draftBridgeName,
    mapStreetLights,
    isAddingStreetLight,
    draftStreetLightCoords,
    draftStreetLightStyle,
    draftStreetLightBearingDeg,
    draftStreetLightHeightMeters,
    draftStreetLightName,
    layers.darkMode,
    viewMode,
  ]);

  // Render draggable editable vertex nodes in Map Editor mode (OSM iD / Waze Map Editor style)
  useEffect(() => {
    const map = mapRef.current;
    draftNodeMarkersRef.current.forEach((m) => m.remove());
    draftNodeMarkersRef.current = [];
    if (!map || !isDrawingRoad) return;

    const draftMeta = CUSTOM_ROAD_META[draftRoadType] ?? CUSTOM_ROAD_META.rua;

    draftRoadPoints.forEach((pt, idx) => {
      const isEndpoint = idx === 0 || idx === draftRoadPoints.length - 1;
      const size = isEndpoint ? 16 : 13;
      const el = document.createElement('div');
      el.style.width = `${size}px`;
      el.style.height = `${size}px`;
      el.style.borderRadius = '9999px';
      el.style.background = '#ffffff';
      el.style.border = `3px solid ${draftMeta.color}`;
      el.style.boxShadow = '0 2px 8px rgba(15,23,42,0.45)';
      el.style.cursor = 'grab';
      el.title = `Nó ${idx + 1} · Arraste para mover · Shift+clique ou botão direito para remover`;

      el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (e.shiftKey) {
          latestPropsRef.current.onRemoveDraftPoint(idx);
        }
      });

      el.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        e.stopPropagation();
        latestPropsRef.current.onRemoveDraftPoint(idx);
      });

      const marker = new maplibregl.Marker({
        element: el,
        anchor: 'center',
        draggable: true,
      })
        .setLngLat([pt.lng, pt.lat])
        .addTo(map);

      marker.on('dragstart', () => {
        el.style.cursor = 'grabbing';
      });

      marker.on('drag', () => {
        const lngLat = marker.getLngLat();
        const livePts = latestPropsRef.current.draftRoadPoints.map((p, i) =>
          i === idx ? {lat: lngLat.lat, lng: lngLat.lng} : p
        );
        const draftSrc = map.getSource('rotaviva-draft-road') as
          | maplibregl.GeoJSONSource
          | undefined;
        if (draftSrc) {
          draftSrc.setData({
            type: 'FeatureCollection',
            features:
              livePts.length >= 2
                ? [
                    {
                      type: 'Feature',
                      properties: {
                        color: draftMeta.color,
                        width: draftMeta.width,
                        name: (
                          latestPropsRef.current.draftRoadLabel ||
                          draftMeta.label
                        ).trim(),
                        oneWay: latestPropsRef.current.draftRoadOneWay ? 1 : 0,
                        isRealistic: latestPropsRef.current.draftRoadRealistic
                          ? 1
                          : 0,
                        isMultiLane:
                          draftRoadType === 'avenida' ||
                          draftRoadType === 'rodovia' ||
                          draftRoadType === 'rodoanel'
                            ? 1
                            : 0,
                      },
                      geometry: {
                        type: 'LineString',
                        coordinates: livePts.map((p) => [p.lng, p.lat]),
                      },
                    },
                  ]
                : [],
          });
        }
      });

      marker.on('dragend', () => {
        el.style.cursor = 'grab';
        const lngLat = marker.getLngLat();
        latestPropsRef.current.onUpdateDraftPoint(idx, {
          lat: Number(lngLat.lat.toFixed(6)),
          lng: Number(lngLat.lng.toFixed(6)),
        });
      });

      draftNodeMarkersRef.current.push(marker);
    });
  }, [
    isDrawingRoad,
    draftRoadPoints,
    draftRoadType,
    editingRoadId,
    styleLoadedTick,
  ]);

  // Render draggable draft nodes when drawing Rios, Lagos e Córregos
  useEffect(() => {
    const map = mapRef.current;
    waterwayDraftNodeMarkersRef.current.forEach((m) => m.remove());
    waterwayDraftNodeMarkersRef.current = [];
    if (!map || !isDrawingWaterway) return;

    const wMeta = WATERWAY_META[draftWaterType] ?? WATERWAY_META.river;

    draftWaterPoints.forEach((pt, idx) => {
      const el = document.createElement('div');
      el.style.width = '15px';
      el.style.height = '15px';
      el.style.borderRadius = '9999px';
      el.style.background = '#ffffff';
      el.style.border = `3px solid ${wMeta.color}`;
      el.style.boxShadow = '0 2px 8px rgba(2,132,199,0.5)';
      el.style.cursor = 'grab';
      el.title = `Ponto ${idx + 1} (${wMeta.label}) · Arraste para mover · Shift+clique ou botão direito para remover`;

      el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (e.shiftKey) {
          latestPropsRef.current.onRemoveWaterwayPoint(idx);
        }
      });

      el.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        e.stopPropagation();
        latestPropsRef.current.onRemoveWaterwayPoint(idx);
      });

      const marker = new maplibregl.Marker({
        element: el,
        anchor: 'center',
        draggable: true,
      })
        .setLngLat([pt.lng, pt.lat])
        .addTo(map);

      marker.on('dragstart', () => {
        el.style.cursor = 'grabbing';
      });
      marker.on('dragend', () => {
        el.style.cursor = 'grab';
        const lngLat = marker.getLngLat();
        latestPropsRef.current.onUpdateWaterwayPoint(idx, {
          lat: Number(lngLat.lat.toFixed(6)),
          lng: Number(lngLat.lng.toFixed(6)),
        });
      });

      waterwayDraftNodeMarkersRef.current.push(marker);
    });
  }, [
    isDrawingWaterway,
    draftWaterPoints,
    draftWaterType,
    styleLoadedTick,
  ]);

  // Update map cursor for drawing/adding modes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.getCanvas().style.cursor =
      isDrawingRoad ||
      isAddingPlace ||
      isAddingRegion ||
      isAddingBuilding ||
      isDrawingWaterway ||
      isAddingCrosswalk ||
      isAddingToll ||
      isAddingRoundabout ||
      isAddingBridge ||
      isAddingStreetLight
        ? 'crosshair'
        : '';
    if (!isDrawingRoad) {
      hoverPreviewPointRef.current = null;
      updateDraftPreview(map, null);
    }
  }, [
    isDrawingRoad,
    isAddingPlace,
    isAddingRegion,
    isAddingBuilding,
    isDrawingWaterway,
    isAddingCrosswalk,
    isAddingToll,
    isAddingRoundabout,
    isAddingBridge,
    isAddingStreetLight,
  ]);

  // Update vehicle marker position, 3D arrow/car model, heading, & street name
  useEffect(() => {
    const map = mapRef.current;
    const marker = vehicleMarkerRef.current;
    const el = vehicleElRef.current;
    if (!map || !marker || !el) return;

    marker.setLngLat([activePosition.lng, activePosition.lat]);
    el.innerHTML = buildVehicleInnerHtml({
      showProfileSphere,
      userPhotoUrl,
      userInitials,
      userDisplayName,
      vehicleCursor,
      headingRelDeg: activeHeading - map.getBearing(),
      streetName: currentStreetName,
    });
    syncVehicle3DLayer(map);
  }, [
    activePosition.lat,
    activePosition.lng,
    activeHeading,
    showProfileSphere,
    userPhotoUrl,
    userInitials,
    userDisplayName,
    vehicleCursor,
    currentStreetName,
    styleLoadedTick,
  ]);

  // Smooth camera follow
  useEffect(() => {
    const map = mapRef.current;
    if (
      !map ||
      !followGps ||
      isDrawingRoad ||
      isAddingPlace ||
      isDrawingWaterway ||
      isAddingCrosswalk
    ) {
      return;
    }

    if (isNavigating) {
      map.easeTo({
        center: [activePosition.lng, activePosition.lat],
        bearing: activeHeading,
        pitch: viewMode === '3d' ? 64 : 0,
        zoom: Math.max(map.getZoom(), 17.2),
        duration: 280,
      });
    } else {
      map.easeTo({
        center: [activePosition.lng, activePosition.lat],
        duration: 450,
      });
    }
  }, [
    activePosition.lat,
    activePosition.lng,
    activeHeading,
    followGps,
    isNavigating,
    viewMode,
    isDrawingRoad,
    isAddingPlace,
    isDrawingWaterway,
    isAddingCrosswalk,
  ]);

  // Fit bounds when a new route is computed
  useEffect(() => {
    const map = mapRef.current;
    if (
      !map ||
      !selectedRoute?.bounds ||
      isNavigating ||
      isDrawingRoad ||
      isAddingPlace ||
      isAddingCrosswalk
    ) {
      return;
    }
    map.fitBounds(
      [
        [selectedRoute.bounds.west, selectedRoute.bounds.south],
        [selectedRoute.bounds.east, selectedRoute.bounds.north],
      ],
      {
        padding: {
          top: 80,
          right: 70,
          bottom: 80,
          left: window.innerWidth >= 768 ? 450 : 40,
        },
        pitch: viewMode === '3d' ? 48 : 0,
        duration: 850,
      }
    );
  }, [selectedRoute?.id]);

  // Origin Marker (A)
  useEffect(() => {
    const map = mapRef.current;
    originMarkerRef.current?.remove();
    originMarkerRef.current = null;
    if (!map || !origin?.coordinates || origin.isCurrentGps) return;

    const el = document.createElement('div');
    el.innerHTML = `<div style="width:28px;height:28px;border-radius:9999px;background:#0284c7;color:#fff;border:2.5px solid #fff;box-shadow:0 4px 10px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:12px;">A</div>`;
    originMarkerRef.current = new maplibregl.Marker({element: el})
      .setLngLat([origin.coordinates.lng, origin.coordinates.lat])
      .addTo(map);
  }, [origin?.coordinates?.lat, origin?.coordinates?.lng, origin?.isCurrentGps]);

  // Destination Marker (B) + Interactive Popup
  useEffect(() => {
    const map = mapRef.current;
    destMarkerRef.current?.remove();
    destMarkerRef.current = null;
    destPopupRef.current?.remove();
    destPopupRef.current = null;

    if (!map || !destination?.coordinates) return;

    const el = document.createElement('div');
    el.style.cursor = 'pointer';
    el.innerHTML = `<div style="width:32px;height:32px;border-radius:9999px;background:#e11d48;color:#fff;border:2.5px solid #fff;box-shadow:0 5px 14px rgba(225,29,72,0.45);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:13px;">B</div>`;
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      latestPropsRef.current.onSetDestInfoOpen(true);
    });

    destMarkerRef.current = new maplibregl.Marker({element: el})
      .setLngLat([destination.coordinates.lng, destination.coordinates.lat])
      .addTo(map);

    if (destInfoOpen && !isNavigating) {
      const popupEl = document.createElement('div');
      popupEl.className = 'p-1 min-w-[210px] space-y-2';
      popupEl.innerHTML = `
        <div style="font-size:14px;font-weight:700;color:#0f172a;">${escapeHtml(destination.label)}</div>
        ${
          destination.address
            ? `<div style="font-size:11px;color:#64748b;">${escapeHtml(destination.address)}</div>`
            : ''
        }
        <div style="display:flex;gap:6px;padding-top:4px;flex-wrap:wrap;">
          ${
            selectedRoute
              ? `<button data-action="nav" style="flex:1;padding:6px 10px;border-radius:8px;background:#0284c7;color:#fff;font-size:12px;font-weight:600;border:none;cursor:pointer;">Iniciar</button>`
              : ''
          }
          <button data-action="save-place" style="flex:1;padding:6px 10px;border-radius:8px;background:#e11d48;color:#fff;font-size:12px;font-weight:600;border:none;cursor:pointer;">Salvar lugar</button>
          <button data-action="remove" style="padding:6px 10px;border-radius:8px;background:#f1f5f9;color:#334155;font-size:12px;font-weight:600;border:none;cursor:pointer;">Remover</button>
        </div>
      `;
      popupEl
        .querySelector('[data-action="nav"]')
        ?.addEventListener('click', () => {
          latestPropsRef.current.onStartNavigation();
        });
      popupEl
        .querySelector('[data-action="save-place"]')
        ?.addEventListener('click', () => {
          latestPropsRef.current.onSaveDestinationSpot();
          destPopupRef.current?.remove();
        });
      popupEl
        .querySelector('[data-action="remove"]')
        ?.addEventListener('click', () => {
          latestPropsRef.current.onRemoveDestination();
        });

      const popup = new maplibregl.Popup({closeButton: true, offset: 18})
        .setLngLat([destination.coordinates.lng, destination.coordinates.lat])
        .setDOMContent(popupEl)
        .addTo(map);
      popup.on('close', () => latestPropsRef.current.onSetDestInfoOpen(false));
      destPopupRef.current = popup;
    }
  }, [
    destination?.id,
    destination?.label,
    destination?.coordinates?.lat,
    destination?.coordinates?.lng,
    destInfoOpen,
    isNavigating,
    Boolean(selectedRoute),
  ]);

  // Road Report Markers (Radar, Trânsito, Construção, Semáforo, Pare)
  useEffect(() => {
    const map = mapRef.current;
    reportMarkersRef.current.forEach((m) => m.remove());
    reportMarkersRef.current = [];
    if (!map) return;

    roadReports.forEach((report) => {
      const el = document.createElement('div');
      el.style.cursor = 'pointer';
      const badgeColor =
        report.category === 'radar'
          ? '#2563eb'
          : report.category === 'traffic'
            ? '#e11d48'
            : report.category === 'construction'
              ? '#d97706'
              : report.category === 'stop_sign'
                ? '#dc2626'
                : '#0f172a';
      const symbol =
        report.category === 'radar'
          ? '📷'
          : report.category === 'traffic'
            ? '🚗'
            : report.category === 'construction'
              ? '🚧'
              : report.category === 'stop_sign'
                ? 'PARE'
                : '🚦';

      el.innerHTML = `<div style="min-width:28px;height:28px;padding:0 5px;border-radius:9999px;background:${badgeColor};color:#ffffff;border:2px solid #ffffff;box-shadow:0 4px 10px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;font-size:${report.category === 'stop_sign' ? '9px' : '13px'};font-weight:800;">${symbol}</div>`;

      const popupEl = document.createElement('div');
      popupEl.className = 'p-1 min-w-[180px] space-y-2';
      popupEl.innerHTML = `
        <div style="font-size:13px;font-weight:700;color:#0f172a;">${escapeHtml(REPORT_TITLES[report.category])}</div>
        <div style="font-size:11px;color:#64748b;">Confirmado por ${report.confirmedCount} motorista(s)</div>
        <div style="display:flex;gap:6px;">
          <button data-action="confirm" style="flex:1;padding:5px 8px;border-radius:8px;background:#0284c7;color:#fff;font-size:11px;font-weight:600;border:none;cursor:pointer;">Ainda está lá</button>
          <button data-action="remove" style="padding:5px 8px;border-radius:8px;background:#f1f5f9;color:#334155;font-size:11px;font-weight:600;border:none;cursor:pointer;">Remover</button>
        </div>
      `;
      popupEl
        .querySelector('[data-action="confirm"]')
        ?.addEventListener('click', () => {
          latestPropsRef.current.onConfirmReport(report.id);
        });
      popupEl
        .querySelector('[data-action="remove"]')
        ?.addEventListener('click', () => {
          latestPropsRef.current.onRemoveReport(report.id);
        });

      const popup = new maplibregl.Popup({offset: 16}).setDOMContent(popupEl);

      const marker = new maplibregl.Marker({element: el})
        .setLngLat([report.coordinates.lng, report.coordinates.lat])
        .setPopup(popup)
        .addTo(map);
      reportMarkersRef.current.push(marker);
    });
  }, [roadReports]);

  // Saved Places Markers on Map
  useEffect(() => {
    const map = mapRef.current;
    savedPlaceMarkersRef.current.forEach((m) => m.remove());
    savedPlaceMarkersRef.current = [];
    savedPlacePopupRef.current?.remove();
    savedPlacePopupRef.current = null;
    if (!map) return;

    savedPlaces.forEach((place) => {
      const el = document.createElement('div');
      el.style.cursor = 'pointer';
      const bgColor =
        place.category === 'home'
          ? '#0284c7'
          : place.category === 'work'
            ? '#7c3aed'
            : '#e11d48';
      const iconText =
        place.category === 'home'
          ? '🏠'
          : place.category === 'work'
            ? '💼'
            : '📍';

      el.innerHTML = `<div style="position:relative;display:flex;flex-direction:column;align-items:center;">
        <div style="width:30px;height:30px;border-radius:9999px;background:${bgColor};color:#ffffff;border:2.5px solid #ffffff;box-shadow:0 4px 12px rgba(15,23,42,0.4);display:flex;align-items:center;justify-content:center;font-size:14px;">${iconText}</div>
        <div style="margin-top:2px;padding:1px 7px;border-radius:6px;background:rgba(15,23,42,0.92);color:#ffffff;font-size:10px;font-weight:700;max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border:1px solid rgba(255,255,255,0.22);box-shadow:0 2px 6px rgba(0,0,0,0.3);">${escapeHtml(place.label)}</div>
      </div>`;

      el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (latestPropsRef.current.isDrawingRoad) {
          latestPropsRef.current.onAddDraftPoint(place.coordinates);
          return;
        }
        if (latestPropsRef.current.isAddingPlace) {
          latestPropsRef.current.onPickPlaceCoords(place.coordinates);
          return;
        }
        savedPlacePopupRef.current?.remove();
        const popupEl = document.createElement('div');
        popupEl.className = 'p-1 min-w-[200px] space-y-2';
        popupEl.innerHTML = `
          <div style="font-size:13px;font-weight:700;color:#0f172a;">${escapeHtml(place.label)}</div>
          <div style="font-size:11px;color:#64748b;">${escapeHtml(place.address)}</div>
          <div style="display:flex;gap:6px;padding-top:2px;">
            <button data-action="go" style="flex:1;padding:6px 10px;border-radius:8px;background:#0284c7;color:#fff;font-size:12px;font-weight:600;border:none;cursor:pointer;">Ir para cá</button>
            <button data-action="delete" style="padding:6px 10px;border-radius:8px;background:#fee2e2;color:#b91c1c;font-size:12px;font-weight:600;border:none;cursor:pointer;">Excluir</button>
          </div>
        `;
        popupEl
          .querySelector('[data-action="go"]')
          ?.addEventListener('click', () => {
            latestPropsRef.current.onSelectSavedPlace(place);
            savedPlacePopupRef.current?.remove();
          });
        popupEl
          .querySelector('[data-action="delete"]')
          ?.addEventListener('click', () => {
            latestPropsRef.current.onRemoveSavedPlace(place.id);
            savedPlacePopupRef.current?.remove();
          });
        savedPlacePopupRef.current = new maplibregl.Popup({
          closeButton: true,
          offset: 16,
        })
          .setLngLat([place.coordinates.lng, place.coordinates.lat])
          .setDOMContent(popupEl)
          .addTo(map);
      });

      const marker = new maplibregl.Marker({element: el, anchor: 'top'})
        .setLngLat([place.coordinates.lng, place.coordinates.lat])
        .addTo(map);
      savedPlaceMarkersRef.current.push(marker);
    });
  }, [savedPlaces, styleLoadedTick]);

  // Public Community Places Markers on Map (visible to everyone)
  useEffect(() => {
    const map = mapRef.current;
    publicPlaceMarkersRef.current.forEach((m) => m.remove());
    publicPlaceMarkersRef.current = [];
    publicPlacePopupRef.current?.remove();
    publicPlacePopupRef.current = null;
    if (!map) return;

    const visiblePublic =
      placeCategoryFilter === 'all'
        ? publicPlaces
        : publicPlaces.filter((p) => p.category === placeCategoryFilter);

    visiblePublic.forEach((place) => {
      const meta =
        PLACE_CATEGORY_META[place.category] ?? PLACE_CATEGORY_META.other;
      const ownerUid = latestPropsRef.current.currentUserId;
      const canDelete =
        !place.ownerId || (Boolean(ownerUid) && place.ownerId === ownerUid);
      const creatorLabel =
        !place.ownerId || (Boolean(ownerUid) && place.ownerId === ownerUid)
          ? 'Adicionado por você'
          : `Por ${place.creatorName || 'Motorista'}`;

      const el = document.createElement('div');
      el.style.cursor = 'pointer';
      el.innerHTML = `<div style="position:relative;display:flex;flex-direction:column;align-items:center;">
        <div style="width:34px;height:34px;border-radius:9999px;background:${meta.color};color:#ffffff;border:2.5px solid #ffffff;box-shadow:0 5px 14px rgba(15,23,42,0.45);display:flex;align-items:center;justify-content:center;font-size:16px;">${meta.emoji}</div>
        <div style="margin-top:2px;padding:1.5px 8px;border-radius:7px;background:rgba(15,23,42,0.94);color:#ffffff;font-size:10px;font-weight:700;max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border:1px solid rgba(255,255,255,0.28);box-shadow:0 2px 6px rgba(0,0,0,0.32);">${escapeHtml(place.label)}</div>
      </div>`;

      el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (latestPropsRef.current.isDrawingRoad) {
          latestPropsRef.current.onAddDraftPoint(place.coordinates);
          return;
        }
        if (latestPropsRef.current.isAddingPlace) {
          latestPropsRef.current.onPickPlaceCoords(place.coordinates);
          return;
        }
        publicPlacePopupRef.current?.remove();
        const popupEl = document.createElement('div');
        popupEl.className = 'p-1 min-w-[225px] space-y-2';
        popupEl.innerHTML = `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
            <span style="font-size:11px;font-weight:700;padding:2px 8px;border-radius:9999px;background:${meta.color};color:#ffffff;">${meta.emoji} ${escapeHtml(meta.label)}</span>
            <span style="font-size:10px;font-weight:600;color:#059669;">Público</span>
          </div>
          <div style="font-size:14px;font-weight:700;color:#0f172a;">${escapeHtml(place.label)}</div>
          <div style="font-size:11px;color:#64748b;">${escapeHtml(creatorLabel)} · ${escapeHtml(place.address)}</div>
          <div style="display:flex;gap:6px;padding-top:4px;">
            <button data-action="route" style="flex:1;padding:7px 10px;border-radius:8px;background:#0284c7;color:#fff;font-size:12px;font-weight:700;border:none;cursor:pointer;">Dar rota</button>
            ${canDelete ? '<button data-action="delete" style="padding:7px 10px;border-radius:8px;background:#fee2e2;color:#b91c1c;font-size:12px;font-weight:600;border:none;cursor:pointer;">Excluir</button>' : ''}
          </div>
        `;
        popupEl
          .querySelector('[data-action="route"]')
          ?.addEventListener('click', () => {
            latestPropsRef.current.onRouteToPublicPlace(place);
            publicPlacePopupRef.current?.remove();
          });
        popupEl
          .querySelector('[data-action="delete"]')
          ?.addEventListener('click', () => {
            latestPropsRef.current.onDeletePublicPlace(place.id);
            publicPlacePopupRef.current?.remove();
          });
        publicPlacePopupRef.current = new maplibregl.Popup({
          closeButton: true,
          offset: 16,
        })
          .setLngLat([place.coordinates.lng, place.coordinates.lat])
          .setDOMContent(popupEl)
          .addTo(map);
      });

      const marker = new maplibregl.Marker({element: el, anchor: 'top'})
        .setLngLat([place.coordinates.lng, place.coordinates.lat])
        .addTo(map);
      publicPlaceMarkersRef.current.push(marker);
    });
  }, [publicPlaces, placeCategoryFilter, currentUserId, styleLoadedTick]);

  // Draggable Draft Place Picker Marker
  useEffect(() => {
    const map = mapRef.current;
    draftPlaceMarkerRef.current?.remove();
    draftPlaceMarkerRef.current = null;
    if (!map || !isAddingPlace || !draftPlaceCoords) return;

    const meta =
      PLACE_CATEGORY_META[draftPlaceCategory] ?? PLACE_CATEGORY_META.other;
    const el = document.createElement('div');
    el.style.cursor = 'grab';
    const previewName = draftPlaceLabel.trim() || meta.label;
    el.innerHTML = `<div style="display:flex;flex-direction:column;align-items:center;">
      <div style="width:36px;height:36px;border-radius:9999px;background:${meta.color};color:#fff;border:3px solid #fff;box-shadow:0 6px 16px rgba(15,23,42,0.45);display:flex;align-items:center;justify-content:center;font-size:17px;">${meta.emoji}</div>
      <div style="margin-top:3px;padding:2px 8px;border-radius:8px;background:${meta.color};color:#fff;font-size:11px;font-weight:700;max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,0.35);">${escapeHtml(previewName)}</div>
    </div>`;

    const marker = new maplibregl.Marker({
      element: el,
      anchor: 'top',
      draggable: true,
    })
      .setLngLat([draftPlaceCoords.lng, draftPlaceCoords.lat])
      .addTo(map);

    marker.on('dragstart', () => {
      el.style.cursor = 'grabbing';
    });
    marker.on('dragend', () => {
      el.style.cursor = 'grab';
      const lngLat = marker.getLngLat();
      latestPropsRef.current.onPickPlaceCoords({
        lat: Number(lngLat.lat.toFixed(6)),
        lng: Number(lngLat.lng.toFixed(6)),
      });
    });

    draftPlaceMarkerRef.current = marker;
  }, [
    isAddingPlace,
    draftPlaceCoords,
    draftPlaceLabel,
    draftPlaceCategory,
    styleLoadedTick,
  ]);

  // Draggable Draft Region Picker Marker (Bairro, Cidade, Estado, País)
  useEffect(() => {
    const map = mapRef.current;
    draftRegionMarkerRef.current?.remove();
    draftRegionMarkerRef.current = null;
    if (!map || !isAddingRegion || !draftRegionCoords) return;

    const meta =
      MAP_REGION_META[draftRegionType] ?? MAP_REGION_META.neighborhood;
    const el = document.createElement('div');
    el.style.cursor = 'grab';
    const previewName = draftRegionName.trim() || meta.label;
    el.innerHTML = `<div style="display:flex;flex-direction:column;align-items:center;">
      <div style="width:36px;height:36px;border-radius:9999px;background:${meta.color};color:#fff;border:3px solid #fff;box-shadow:0 6px 16px rgba(15,23,42,0.45);display:flex;align-items:center;justify-content:center;font-size:17px;">${meta.emoji}</div>
      <div style="margin-top:3px;padding:2px 8px;border-radius:8px;background:${meta.color};color:#fff;font-size:11px;font-weight:700;max-width:165px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,0.35);">${escapeHtml(meta.label)}: ${escapeHtml(previewName)}</div>
    </div>`;

    const marker = new maplibregl.Marker({
      element: el,
      anchor: 'top',
      draggable: true,
    })
      .setLngLat([draftRegionCoords.lng, draftRegionCoords.lat])
      .addTo(map);

    marker.on('dragstart', () => {
      el.style.cursor = 'grabbing';
    });
    marker.on('dragend', () => {
      el.style.cursor = 'grab';
      const lngLat = marker.getLngLat();
      latestPropsRef.current.onPickRegionCoords({
        lat: Number(lngLat.lat.toFixed(6)),
        lng: Number(lngLat.lng.toFixed(6)),
      });
    });

    draftRegionMarkerRef.current = marker;
  }, [
    isAddingRegion,
    draftRegionCoords,
    draftRegionName,
    draftRegionType,
    styleLoadedTick,
  ]);

  // Draggable Draft 3D Building Picker Marker
  useEffect(() => {
    const map = mapRef.current;
    draftBuildingMarkerRef.current?.remove();
    draftBuildingMarkerRef.current = null;
    if (!map || !isAddingBuilding || !draftBuildingCoords) return;

    const meta =
      BUILDING_STYLE_META[draftBuildingType] ?? BUILDING_STYLE_META.commercial;
    const el = document.createElement('div');
    el.style.cursor = 'grab';
    const previewName = draftBuildingName.trim() || meta.label;
    el.innerHTML = `<div style="display:flex;flex-direction:column;align-items:center;">
      <div style="width:36px;height:36px;border-radius:10px;background:${escapeHtml(draftBuildingColor || meta.defaultColor)};color:#fff;border:3px solid #fff;box-shadow:0 6px 16px rgba(15,23,42,0.45);display:flex;align-items:center;justify-content:center;font-size:17px;">${meta.emoji}</div>
      <div style="margin-top:3px;padding:2px 8px;border-radius:8px;background:#312e81;color:#fff;font-size:11px;font-weight:700;max-width:170px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,0.35);">${escapeHtml(previewName)} (${Math.round(draftBuildingHeightMeters)}m)</div>
    </div>`;

    const marker = new maplibregl.Marker({
      element: el,
      anchor: 'center',
      draggable: true,
    })
      .setLngLat([draftBuildingCoords.lng, draftBuildingCoords.lat])
      .addTo(map);

    marker.on('dragstart', () => {
      el.style.cursor = 'grabbing';
    });
    marker.on('dragend', () => {
      el.style.cursor = 'grab';
      const lngLat = marker.getLngLat();
      latestPropsRef.current.onPickBuildingCoords({
        lat: Number(lngLat.lat.toFixed(6)),
        lng: Number(lngLat.lng.toFixed(6)),
      });
    });

    draftBuildingMarkerRef.current = marker;
  }, [
    isAddingBuilding,
    draftBuildingCoords,
    draftBuildingName,
    draftBuildingType,
    draftBuildingHeightMeters,
    draftBuildingColor,
    styleLoadedTick,
  ]);

  // Draggable Draft Crosswalk ("Faixa de Pedestres") Picker Marker
  useEffect(() => {
    const map = mapRef.current;
    draftCrosswalkMarkerRef.current?.remove();
    draftCrosswalkMarkerRef.current = null;
    if (!map || !isAddingCrosswalk || !draftCrosswalkCoords) return;

    const el = document.createElement('div');
    el.style.cursor = 'grab';
    const previewName = draftCrosswalkName.trim() || 'Faixa de Pedestres';
    el.innerHTML = `<div style="display:flex;flex-direction:column;align-items:center;">
      <div style="width:34px;height:34px;border-radius:10px;background:#0f172a;color:#facc15;border:3px solid #facc15;box-shadow:0 6px 16px rgba(15,23,42,0.5);display:flex;align-items:center;justify-content:center;font-size:17px;">🚸</div>
      <div style="margin-top:3px;padding:2px 8px;border-radius:8px;background:#0f172a;color:#fef08a;font-size:11px;font-weight:700;max-width:170px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,0.4);">${escapeHtml(previewName)} (${Math.round(draftCrosswalkWidthMeters)}m · ${Math.round(draftCrosswalkBearingDeg)}°)</div>
    </div>`;

    const marker = new maplibregl.Marker({
      element: el,
      anchor: 'center',
      draggable: true,
    })
      .setLngLat([draftCrosswalkCoords.lng, draftCrosswalkCoords.lat])
      .addTo(map);

    marker.on('dragstart', () => {
      el.style.cursor = 'grabbing';
    });
    marker.on('dragend', () => {
      el.style.cursor = 'grab';
      const lngLat = marker.getLngLat();
      latestPropsRef.current.onPickCrosswalkCoords({
        lat: Number(lngLat.lat.toFixed(6)),
        lng: Number(lngLat.lng.toFixed(6)),
      });
    });

    draftCrosswalkMarkerRef.current = marker;
  }, [
    isAddingCrosswalk,
    draftCrosswalkCoords,
    draftCrosswalkName,
    draftCrosswalkWidthMeters,
    draftCrosswalkBearingDeg,
    styleLoadedTick,
  ]);

  // Draggable Draft Toll Plaza ("Pedágio 3D") Picker Marker
  useEffect(() => {
    const map = mapRef.current;
    draftTollMarkerRef.current?.remove();
    draftTollMarkerRef.current = null;
    if (!map || !isAddingToll || !draftTollCoords) return;

    const el = document.createElement('div');
    el.style.cursor = 'grab';
    const previewName = draftTollName.trim() || 'Pedágio 3D';
    el.innerHTML = `<div style="display:flex;flex-direction:column;align-items:center;">
      <div style="width:36px;height:36px;border-radius:10px;background:#0284c7;color:#fef08a;border:3px solid #fef08a;box-shadow:0 6px 16px rgba(2,132,199,0.55);display:flex;align-items:center;justify-content:center;font-size:17px;">🛂</div>
      <div style="margin-top:3px;padding:2px 8px;border-radius:8px;background:#0f172a;color:#fef08a;font-size:11px;font-weight:700;max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,0.4);">${escapeHtml(previewName)} · ${escapeHtml(formatTollFeeBrl(draftTollFeeAmount))} (${draftTollLanesCount} cab.)</div>
    </div>`;

    const marker = new maplibregl.Marker({
      element: el,
      anchor: 'center',
      draggable: true,
    })
      .setLngLat([draftTollCoords.lng, draftTollCoords.lat])
      .addTo(map);

    marker.on('dragstart', () => {
      el.style.cursor = 'grabbing';
    });
    marker.on('dragend', () => {
      el.style.cursor = 'grab';
      const lngLat = marker.getLngLat();
      latestPropsRef.current.onPickTollCoords({
        lat: Number(lngLat.lat.toFixed(6)),
        lng: Number(lngLat.lng.toFixed(6)),
      });
    });

    draftTollMarkerRef.current = marker;
  }, [
    isAddingToll,
    draftTollCoords,
    draftTollName,
    draftTollWidthMeters,
    draftTollBearingDeg,
    draftTollLanesCount,
    draftTollFeeAmount,
    styleLoadedTick,
  ]);

  // Draggable Draft Roundabout ("Rotatória 3D") Picker Marker
  useEffect(() => {
    const map = mapRef.current;
    draftRoundaboutMarkerRef.current?.remove();
    draftRoundaboutMarkerRef.current = null;
    if (!map || !isAddingRoundabout || !draftRoundaboutCoords) return;

    const el = document.createElement('div');
    el.style.cursor = 'grab';
    const previewName = draftRoundaboutName.trim() || 'Rotatória 3D';
    el.innerHTML = `<div style="display:flex;flex-direction:column;align-items:center;">
      <div style="width:36px;height:36px;border-radius:9999px;background:#059669;color:#ffffff;border:3px solid #fef08a;box-shadow:0 6px 16px rgba(5,150,105,0.55);display:flex;align-items:center;justify-content:center;font-size:17px;">🔄</div>
      <div style="margin-top:3px;padding:2px 8px;border-radius:8px;background:#0f172a;color:#a7f3d0;font-size:11px;font-weight:700;max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,0.4);">${escapeHtml(previewName)} · Ø ${Math.round(draftRoundaboutOuterMeters * 2)}m (${draftRoundaboutLanesCount} fx)</div>
    </div>`;

    const marker = new maplibregl.Marker({
      element: el,
      anchor: 'center',
      draggable: true,
    })
      .setLngLat([draftRoundaboutCoords.lng, draftRoundaboutCoords.lat])
      .addTo(map);

    marker.on('dragstart', () => {
      el.style.cursor = 'grabbing';
    });
    marker.on('dragend', () => {
      el.style.cursor = 'grab';
      const lngLat = marker.getLngLat();
      latestPropsRef.current.onPickRoundaboutCoords({
        lat: Number(lngLat.lat.toFixed(6)),
        lng: Number(lngLat.lng.toFixed(6)),
      });
    });

    draftRoundaboutMarkerRef.current = marker;
  }, [
    isAddingRoundabout,
    draftRoundaboutCoords,
    draftRoundaboutName,
    draftRoundaboutOuterMeters,
    draftRoundaboutInnerMeters,
    draftRoundaboutLanesCount,
    styleLoadedTick,
  ]);

  // Draggable Draft 3D Bridge ("Ponte em 3D") Picker Marker
  useEffect(() => {
    const map = mapRef.current;
    draftBridgeMarkerRef.current?.remove();
    draftBridgeMarkerRef.current = null;
    if (!map || !isAddingBridge || !draftBridgeCoords) return;

    const brMeta =
      BRIDGE_STYLE_META[draftBridgeType] ?? BRIDGE_STYLE_META.cable_stayed;
    const el = document.createElement('div');
    el.style.cursor = 'grab';
    const previewName = draftBridgeName.trim() || brMeta.label;
    el.innerHTML = `<div style="display:flex;flex-direction:column;align-items:center;">
      <div style="width:36px;height:36px;border-radius:10px;background:${brMeta.color};color:#ffffff;border:3px solid #fef08a;box-shadow:0 6px 16px rgba(2,132,199,0.55);display:flex;align-items:center;justify-content:center;font-size:17px;">${brMeta.emoji}</div>
      <div style="margin-top:3px;padding:2px 8px;border-radius:8px;background:#0f172a;color:#bae6fd;font-size:11px;font-weight:700;max-width:210px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,0.4);">${escapeHtml(previewName)} · ${Math.round(draftBridgeLengthMeters)}m (alt ${Math.round(draftBridgeClearanceMeters)}m)</div>
    </div>`;

    const marker = new maplibregl.Marker({
      element: el,
      anchor: 'center',
      draggable: true,
    })
      .setLngLat([draftBridgeCoords.lng, draftBridgeCoords.lat])
      .addTo(map);

    marker.on('dragstart', () => {
      el.style.cursor = 'grabbing';
    });
    marker.on('dragend', () => {
      el.style.cursor = 'grab';
      const lngLat = marker.getLngLat();
      latestPropsRef.current.onPickBridgeCoords({
        lat: Number(lngLat.lat.toFixed(6)),
        lng: Number(lngLat.lng.toFixed(6)),
      });
    });

    draftBridgeMarkerRef.current = marker;
  }, [
    isAddingBridge,
    draftBridgeCoords,
    draftBridgeName,
    draftBridgeType,
    draftBridgeLengthMeters,
    draftBridgeWidthMeters,
    draftBridgeClearanceMeters,
    draftBridgeBearingDeg,
    styleLoadedTick,
  ]);

  // Draggable Draft Street Light ("Poste de Luz") Picker Marker
  useEffect(() => {
    const map = mapRef.current;
    draftStreetLightMarkerRef.current?.remove();
    draftStreetLightMarkerRef.current = null;
    if (!map || !isAddingStreetLight || !draftStreetLightCoords) return;

    const slMeta =
      STREET_LIGHT_STYLE_META[draftStreetLightStyle] ??
      STREET_LIGHT_STYLE_META.single;
    const el = document.createElement('div');
    el.style.cursor = 'grab';
    const previewName = draftStreetLightName.trim() || slMeta.label;
    el.innerHTML = `<div style="display:flex;flex-direction:column;align-items:center;">
      <div style="width:34px;height:34px;border-radius:9999px;background:#f59e0b;color:#0f172a;border:3px solid #fef08a;box-shadow:0 6px 16px rgba(245,158,11,0.55);display:flex;align-items:center;justify-content:center;font-size:17px;">${slMeta.emoji}</div>
      <div style="margin-top:3px;padding:2px 8px;border-radius:8px;background:#0f172a;color:#fef08a;font-size:11px;font-weight:700;max-width:190px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,0.4);">${escapeHtml(previewName)} · ${Math.round(draftStreetLightHeightMeters)}m</div>
    </div>`;

    const marker = new maplibregl.Marker({
      element: el,
      anchor: 'center',
      draggable: true,
    })
      .setLngLat([draftStreetLightCoords.lng, draftStreetLightCoords.lat])
      .addTo(map);

    marker.on('dragstart', () => {
      el.style.cursor = 'grabbing';
    });
    marker.on('dragend', () => {
      el.style.cursor = 'grab';
      const lngLat = marker.getLngLat();
      latestPropsRef.current.onPickStreetLightCoords({
        lat: Number(lngLat.lat.toFixed(6)),
        lng: Number(lngLat.lng.toFixed(6)),
      });
    });

    draftStreetLightMarkerRef.current = marker;
  }, [
    isAddingStreetLight,
    draftStreetLightCoords,
    draftStreetLightName,
    draftStreetLightStyle,
    draftStreetLightHeightMeters,
    draftStreetLightBearingDeg,
    styleLoadedTick,
  ]);

  const draftLengthMeters = computePolylineLengthMeters(draftRoadPoints);
  const draftMeta = CUSTOM_ROAD_META[draftRoadType];
  const draftRegionMeta =
    MAP_REGION_META[draftRegionType] ?? MAP_REGION_META.neighborhood;
  const draftBuildingMeta =
    BUILDING_STYLE_META[draftBuildingType] ?? BUILDING_STYLE_META.commercial;
  const draftWaterMeta =
    WATERWAY_META[draftWaterType] ?? WATERWAY_META.river;
  const canSaveDraftWaterway =
    draftWaterPoints.length >= draftWaterMeta.minPointsRequired;

  return (
    <div className="relative w-full h-full">
      <div
        ref={containerRef}
        className="w-full h-full"
        aria-label={`Mapa personalizado ${viewMode.toUpperCase()}`}
      />

      {isDrawingRoad && (
        <div
          className={`fixed top-16 md:top-4 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 text-white border rounded-2xl shadow-xl px-4 py-2 text-xs md:text-sm flex items-center gap-2.5 pointer-events-none max-w-[92vw] ${
            draftRoadRealistic ? 'border-amber-400/60' : 'border-sky-400/50'
          }`}
        >
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{
              backgroundColor: draftRoadRealistic ? '#facc15' : draftMeta.color,
            }}
          />
          <span className="font-semibold truncate">
            {connectedRoadName
              ? `Via em ${connectedRoadName} · ${draftRoadRealistic ? 'Rua Realista' : draftMeta.label} (${draftRoadPoints.length} nós · ${formatDistance(draftLengthMeters)})`
              : `Editor${draftRoadRealistic ? ' Realista' : ''}: ${editingRoadId ? 'editando' : 'traçando'} ${draftMeta.label} (${draftRoadPoints.length} nós · ${formatDistance(draftLengthMeters)})`}
          </span>
        </div>
      )}

      {!isDrawingRoad && isAddingPlace && (() => {
        const draftPlaceMeta =
          PLACE_CATEGORY_META[draftPlaceCategory] ?? PLACE_CATEGORY_META.other;
        return (
          <div className="fixed top-16 md:top-4 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 text-white border border-emerald-400/60 rounded-2xl shadow-xl px-4 py-2 text-xs md:text-sm flex items-center gap-2 pointer-events-none max-w-[92vw]">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{backgroundColor: draftPlaceMeta.color}}
            />
            <span className="font-semibold truncate">
              {draftPlaceCategory === 'plaza'
                ? 'Adicionar Praça: clique no mapa para marcar a praça (ou arraste o pino)'
                : `Adicionar ${draftPlaceMeta.label}: clique no mapa para marcar o local (ou arraste o pino)`}
            </span>
          </div>
        );
      })()}

      {!isDrawingRoad && !isAddingPlace && isAddingRegion && (
        <div className="fixed top-16 md:top-4 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 text-white border border-violet-400/60 rounded-2xl shadow-xl px-4 py-2 text-xs md:text-sm flex items-center gap-2 pointer-events-none max-w-[92vw]">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{backgroundColor: draftRegionMeta.color}}
          />
          <span className="font-semibold truncate">
            Marcar {draftRegionMeta.label}: clique no mapa para posicionar (ou arraste o marcador)
          </span>
        </div>
      )}

      {!isDrawingRoad && !isAddingPlace && !isAddingRegion && isAddingBuilding && (
        <div className="fixed top-16 md:top-4 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 text-white border border-indigo-400/60 rounded-2xl shadow-xl pl-4 pr-2 py-1.5 text-xs md:text-sm flex items-center gap-2.5 max-w-[92vw]">
          <span
            className="w-2.5 h-2.5 rounded-sm shrink-0"
            style={{backgroundColor: draftBuildingColor || draftBuildingMeta.defaultColor}}
          />
          <span className="font-semibold truncate">
            {isPastingBuilding
              ? `Colar 3D (${Math.round(draftBuildingHeightMeters)}m): clique no mapa para posicionar`
              : `Edifício 3D (${Math.round(draftBuildingHeightMeters)}m): clique no mapa para posicionar (ou arraste)`}
          </span>
          {draftBuildingCoords && onSaveDraftBuilding && (
            <button
              type="button"
              onClick={onSaveDraftBuilding}
              className="px-3 py-1 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold shrink-0 transition-colors"
            >
              {isPastingBuilding ? 'Colar aqui' : 'Salvar 3D'}
            </button>
          )}
        </div>
      )}

      {!isDrawingRoad &&
        !isAddingPlace &&
        !isAddingRegion &&
        !isAddingBuilding &&
        isDrawingWaterway && (
        <div className="fixed top-16 md:top-4 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 text-white border border-cyan-400/60 rounded-2xl shadow-xl pl-4 pr-2 py-1.5 text-xs md:text-sm flex items-center gap-2.5 max-w-[92vw]">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{backgroundColor: draftWaterMeta.color}}
          />
          <span className="font-semibold truncate">
            {draftWaterMeta.emoji} {draftWaterMeta.label}: clique no mapa ({draftWaterPoints.length} pt{draftWaterPoints.length === 1 ? '' : 's'} · {formatDistance(draftWaterWidthMeters)})
          </span>
          {canSaveDraftWaterway && onSaveDraftWaterway && (
            <button
              type="button"
              onClick={onSaveDraftWaterway}
              className="px-3 py-1 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold shrink-0 transition-colors"
            >
              Salvar {draftWaterMeta.label}
            </button>
          )}
        </div>
      )}

      {!isDrawingRoad &&
        !isAddingPlace &&
        !isAddingRegion &&
        !isAddingBuilding &&
        !isDrawingWaterway &&
        isAddingCrosswalk && (
        <div className="fixed top-16 md:top-4 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 text-white border border-amber-400/70 rounded-2xl shadow-xl pl-4 pr-2 py-1.5 text-xs md:text-sm flex items-center gap-2.5 max-w-[92vw]">
          <span className="text-sm leading-none shrink-0" aria-hidden="true">
            🚸
          </span>
          <span className="font-semibold truncate">
            Faixa de Pedestres: clique em uma rua (alinha automático) ou arraste ({Math.round(draftCrosswalkWidthMeters)}m · {Math.round(draftCrosswalkBearingDeg)}°)
          </span>
          {draftCrosswalkCoords && onSaveDraftCrosswalk && (
            <button
              type="button"
              onClick={onSaveDraftCrosswalk}
              className="px-3 py-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold shrink-0 transition-colors"
            >
              Salvar Faixa
            </button>
          )}
        </div>
      )}

      {!isDrawingRoad &&
        !isAddingPlace &&
        !isAddingRegion &&
        !isAddingBuilding &&
        !isDrawingWaterway &&
        !isAddingCrosswalk &&
        isAddingToll && (
        <div className="fixed top-16 md:top-4 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 text-white border border-sky-400/70 rounded-2xl shadow-xl pl-4 pr-2 py-1.5 text-xs md:text-sm flex items-center gap-2.5 max-w-[92vw]">
          <span className="text-sm leading-none shrink-0" aria-hidden="true">
            🛂
          </span>
          <span className="font-semibold truncate">
            Pedágio 3D: clique em uma via ou arraste ({draftTollLanesCount} cabines · {formatTollFeeBrl(draftTollFeeAmount)})
          </span>
          {draftTollCoords && onSaveDraftToll && (
            <button
              type="button"
              onClick={onSaveDraftToll}
              className="px-3 py-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold shrink-0 transition-colors"
            >
              Salvar Pedágio
            </button>
          )}
        </div>
      )}

      {!isDrawingRoad &&
        !isAddingPlace &&
        !isAddingRegion &&
        !isAddingBuilding &&
        !isDrawingWaterway &&
        !isAddingCrosswalk &&
        !isAddingToll &&
        isAddingRoundabout && (
        <div className="fixed top-16 md:top-4 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 text-white border border-emerald-400/70 rounded-2xl shadow-xl pl-4 pr-2 py-1.5 text-xs md:text-sm flex items-center gap-2.5 max-w-[92vw]">
          <span className="text-sm leading-none shrink-0" aria-hidden="true">
            🔄
          </span>
          <span className="font-semibold truncate">
            Rotatória 3D: clique no cruzamento/via ou arraste (Ø {Math.round(draftRoundaboutOuterMeters * 2)}m · {draftRoundaboutLanesCount} faixa{draftRoundaboutLanesCount === 1 ? '' : 's'})
          </span>
          {draftRoundaboutCoords && onSaveDraftRoundabout && (
            <button
              type="button"
              onClick={onSaveDraftRoundabout}
              className="px-3 py-1 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold shrink-0 transition-colors"
            >
              Salvar Rotatória
            </button>
          )}
        </div>
      )}

      {!isDrawingRoad &&
        !isAddingPlace &&
        !isAddingRegion &&
        !isAddingBuilding &&
        !isDrawingWaterway &&
        !isAddingCrosswalk &&
        !isAddingToll &&
        !isAddingRoundabout &&
        isAddingBridge && (
        <div className="fixed top-16 md:top-4 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 text-white border border-sky-400/70 rounded-2xl shadow-xl pl-4 pr-2 py-1.5 text-xs md:text-sm flex items-center gap-2.5 max-w-[92vw]">
          <span className="text-sm leading-none shrink-0" aria-hidden="true">
            {BRIDGE_STYLE_META[draftBridgeType]?.emoji ?? '🌉'}
          </span>
          <span className="font-semibold truncate">
            Ponte 3D ({BRIDGE_STYLE_META[draftBridgeType]?.label}): clique no mapa ou arraste ({Math.round(draftBridgeLengthMeters)}m · alt {Math.round(draftBridgeClearanceMeters)}m)
          </span>
          {draftBridgeCoords && onSaveDraftBridge && (
            <button
              type="button"
              onClick={onSaveDraftBridge}
              className="px-3 py-1 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-extrabold shrink-0 transition-colors"
            >
              Salvar Ponte
            </button>
          )}
        </div>
      )}

      {!isDrawingRoad &&
        !isAddingPlace &&
        !isAddingRegion &&
        !isAddingBuilding &&
        !isDrawingWaterway &&
        !isAddingCrosswalk &&
        !isAddingToll &&
        !isAddingRoundabout &&
        !isAddingBridge &&
        isAddingStreetLight && (
        <div className="fixed top-16 md:top-4 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 text-white border border-amber-400/70 rounded-2xl shadow-xl pl-4 pr-2 py-1.5 text-xs md:text-sm flex items-center gap-2.5 max-w-[92vw]">
          <span className="text-sm leading-none shrink-0" aria-hidden="true">
            {STREET_LIGHT_STYLE_META[draftStreetLightStyle]?.emoji ?? '💡'}
          </span>
          <span className="font-semibold truncate">
            Poste de Luz (acende à noite): clique na rua para instalar ({Math.round(draftStreetLightHeightMeters)}m · {layers.darkMode ? 'Noite ON' : 'Dia OFF'})
          </span>
          {draftStreetLightCoords && onSaveDraftStreetLight && (
            <button
              type="button"
              onClick={onSaveDraftStreetLight}
              className="px-3 py-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold shrink-0 transition-colors"
            >
              Instalar Poste
            </button>
          )}
        </div>
      )}

      {!isDrawingRoad && destination && !isNavigating && !destInfoOpen && (
        <div className="sr-only">
          Destino selecionado:{' '}
          {formatCoordinates(
            destination.coordinates?.lat ?? 0,
            destination.coordinates?.lng ?? 0
          )}
        </div>
      )}
    </div>
  );
}
