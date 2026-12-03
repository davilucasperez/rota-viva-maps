import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {AccountButton, getInitials} from './components/AccountButton';
import {ErrorBoundary} from './components/ErrorBoundary';
import {MapControlsOverlay} from './components/MapControlsOverlay';
import {
  MapLibreControllerHandle,
  MapLibreView,
} from './components/MapLibreView';
import {NavigationHUD} from './components/NavigationHUD';
import {NavigationSidebar} from './components/NavigationSidebar';
import {SpeedLimitSign} from './components/SpeedLimitSign';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './firebase';
import {useCurrentStreetName} from './hooks/useCurrentStreetName';
import {useGeolocation} from './hooks/useGeolocation';
import {useSpeedLimit} from './hooks/useSpeedLimit';
import {
  AnyPlaceCategory,
  BridgeStyleType,
  BuildingStyleType,
  ComputedRouteInfo,
  CopiedBuildingTemplate,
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
  RouteOptions,
  SavedPlaceItem,
  StreetLightStyleType,
  TravelModeOption,
  VehicleCursorStyle,
  WaterwayType,
} from './types/gps';
import {
  BUILDING_STYLE_META,
  normalizeBuildingStyleType,
  normalizeHexColor,
} from './utils/mapBuildings';
import {
  CUSTOM_ROAD_META,
  CUSTOM_ROAD_TYPES,
  computeBoundsFromPoints,
  computePolylineCenter,
  computePolylineLengthMeters,
  encodeRoadPointsForFirestore,
  formatCustomRoadFullName,
  parseRoadPointsFromJson,
  snapPointAndBearingToCustomRoads,
  snapPointToCustomRoads,
  stripRoadTypePrefix,
} from './utils/customRoads';
import {MAP_REGION_META, normalizeMapRegionType} from './utils/mapRegions';
import {
  DEFAULT_ROUNDABOUT_INNER_METERS,
  DEFAULT_ROUNDABOUT_LANES,
  DEFAULT_ROUNDABOUT_OUTER_METERS,
  clampRoundaboutDimensions,
} from './utils/mapRoundabouts';
import {
  BRIDGE_STYLE_META,
  DEFAULT_BRIDGE_CLEARANCE_METERS,
  DEFAULT_BRIDGE_LENGTH_METERS,
  DEFAULT_BRIDGE_WIDTH_METERS,
  clampBridgeDimensions,
} from './utils/mapBridges';
import {
  DEFAULT_STREET_LIGHT_HEIGHT_METERS,
  STREET_LIGHT_STYLE_META,
  clampStreetLightHeight,
} from './utils/mapStreetLights';
import {
  DEFAULT_TOLL_FEE_BRL,
  DEFAULT_TOLL_LANES,
  DEFAULT_TOLL_WIDTH_METERS,
  formatTollFeeBrl,
} from './utils/mapTolls';
import {WATERWAY_META, normalizeWaterwayType} from './utils/mapWaterways';
import {
  PLACE_CATEGORY_META,
  isPublicPlaceCategory,
  normalizePublicPlaceCategory,
} from './utils/placeCategories';
import {
  computeBearingDegrees,
  computeHaversineMeters,
  formatCoordinates,
  formatSpeedKmh,
  isWebGL2Supported,
} from './utils/formatters';
import {computeOpenRoutes} from './utils/openRouting';
import {speakPtBrWithGoogleFemale} from './utils/voice';

const DEFAULT_CENTER: Coordinates = {lat: -23.55052, lng: -46.633308};
const SAVED_PLACES_KEY = 'rotaviva_saved_places_v1';
const PUBLIC_PLACES_KEY = 'rotaviva_public_places_v1';
const MAP_REGIONS_KEY = 'rotaviva_map_regions_v1';
const MAP_BUILDINGS_KEY = 'rotaviva_map_buildings_v1';
const MAP_WATERWAYS_KEY = 'rotaviva_map_waterways_v1';
const MAP_CROSSWALKS_KEY = 'rotaviva_map_crosswalks_v1';
const MAP_TOLLS_KEY = 'rotaviva_map_tolls_v1';
const MAP_ROUNDABOUTS_KEY = 'rotaviva_map_roundabouts_v1';
const MAP_BRIDGES_KEY = 'rotaviva_map_bridges_v1';
const MAP_STREETLIGHTS_KEY = 'rotaviva_map_streetlights_v1';
const ROAD_REPORTS_KEY = 'rotaviva_road_reports_v1';
const CUSTOM_ROADS_KEY = 'rotaviva_custom_roads_v1';
const VEHICLE_CURSOR_KEY = 'rotaviva_vehicle_cursor_v1';
const AVATAR_INTERVAL_MS = 15 * 60 * 1000;
const AVATAR_DISPLAY_MS = 75 * 1000;

function loadVehicleCursor(): VehicleCursorStyle {
  try {
    return localStorage.getItem(VEHICLE_CURSOR_KEY) === 'car'
      ? 'car'
      : 'arrow';
  } catch {
    return 'arrow';
  }
}

function sanitizeDocId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned || `item_${Date.now()}`;
}

function getCreatorShortName(user: User | null): string {
  const display = user?.displayName?.trim().replace(/\s+/g, ' ');
  if (display) {
    return display.slice(0, 60);
  }
  return 'Motorista';
}

const REPORT_LABELS: Record<ReportCategory, string> = {
  radar: 'Radar reportado',
  traffic: 'Trânsito reportado',
  construction: 'Construção reportada',
  traffic_light: 'Semáforo reportado',
  stop_sign: 'Pare reportado',
};

const REPORT_PROXIMITY_ALERTS: Record<ReportCategory, string> = {
  radar: 'Atenção: radar à frente.',
  traffic: 'Atenção: trânsito intenso à frente.',
  construction: 'Atenção: obras na via à frente.',
  traffic_light: 'Semáforo à frente.',
  stop_sign: 'Pare à frente.',
};

function loadSavedPlaces(): SavedPlaceItem[] {
  try {
    const raw = localStorage.getItem(SAVED_PLACES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadLocalPublicPlaces(): PublicPlaceItem[] {
  try {
    const raw = localStorage.getItem(PUBLIC_PLACES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is PublicPlaceItem =>
          Boolean(item?.id) &&
          typeof item?.label === 'string' &&
          typeof item?.coordinates?.lat === 'number' &&
          typeof item?.coordinates?.lng === 'number'
      )
      .map((item) => ({
        ...item,
        category: normalizePublicPlaceCategory(String(item.category ?? 'other')),
      }));
  } catch {
    return [];
  }
}

function loadLocalMapRegions(): MapRegionItem[] {
  try {
    const raw = localStorage.getItem(MAP_REGIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is MapRegionItem =>
          Boolean(item?.id) &&
          typeof item?.name === 'string' &&
          typeof item?.coordinates?.lat === 'number' &&
          typeof item?.coordinates?.lng === 'number'
      )
      .map((item) => {
        const regionType = normalizeMapRegionType(
          String(item.regionType ?? 'neighborhood')
        );
        const fallbackRadius = MAP_REGION_META[regionType].defaultRadiusMeters;
        const rawRadius = Number(item.radiusMeters);
        const safeRadius = Number.isFinite(rawRadius)
          ? Math.max(50, Math.min(2500000, Math.round(rawRadius)))
          : fallbackRadius;
        return {
          ...item,
          regionType,
          radiusMeters: safeRadius,
        };
      });
  } catch {
    return [];
  }
}

function loadLocalMapBuildings(): MapBuildingItem[] {
  try {
    const raw = localStorage.getItem(MAP_BUILDINGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is MapBuildingItem =>
          Boolean(item?.id) &&
          typeof item?.name === 'string' &&
          typeof item?.coordinates?.lat === 'number' &&
          typeof item?.coordinates?.lng === 'number'
      )
      .map((item) => {
        const buildingType = normalizeBuildingStyleType(
          String(item.buildingType ?? 'commercial')
        );
        const meta = BUILDING_STYLE_META[buildingType];
        const rawW = Number(item.widthMeters);
        const rawD = Number(item.depthMeters);
        const rawH = Number(item.heightMeters);
        const rawRot = Number(item.rotationDeg);
        return {
          ...item,
          buildingType,
          widthMeters: Number.isFinite(rawW)
            ? Math.max(8, Math.min(300, Math.round(rawW)))
            : meta.defaultWidthMeters,
          depthMeters: Number.isFinite(rawD)
            ? Math.max(8, Math.min(300, Math.round(rawD)))
            : meta.defaultDepthMeters,
          heightMeters: Number.isFinite(rawH)
            ? Math.max(4, Math.min(400, Math.round(rawH)))
            : meta.defaultHeightMeters,
          rotationDeg: Number.isFinite(rawRot)
            ? ((Math.round(rawRot) % 360) + 360) % 360
            : 0,
          color: normalizeHexColor(item.color, meta.defaultColor),
        };
      });
  } catch {
    return [];
  }
}

function loadLocalMapWaterways(): MapWaterwayItem[] {
  try {
    const raw = localStorage.getItem(MAP_WATERWAYS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is MapWaterwayItem =>
          Boolean(item?.id) &&
          typeof item?.name === 'string' &&
          Array.isArray(item?.points) &&
          item.points.length >= 1
      )
      .map((item) => {
        const waterType = normalizeWaterwayType(
          String(item.waterType ?? 'river')
        );
        const meta = WATERWAY_META[waterType];
        const validPoints = item.points.filter(
          (pt) =>
            pt &&
            Number.isFinite(Number(pt.lat)) &&
            Number.isFinite(Number(pt.lng))
        );
        const minPts = waterType === 'lake' ? 1 : 2;
        if (validPoints.length < minPts) return null;
        const rawW = Number(item.widthMeters);
        const safeW = Number.isFinite(rawW)
          ? Math.max(2, Math.min(5000, Math.round(rawW)))
          : meta.defaultWidthMeters;
        const center =
          item.center &&
          Number.isFinite(Number(item.center.lat)) &&
          Number.isFinite(Number(item.center.lng))
            ? {lat: Number(item.center.lat), lng: Number(item.center.lng)}
            : computePolylineCenter(validPoints);
        return {
          ...item,
          waterType,
          widthMeters: safeW,
          points: validPoints,
          center,
        };
      })
      .filter((x): x is MapWaterwayItem => x !== null);
  } catch {
    return [];
  }
}

function loadLocalMapCrosswalks(): MapCrosswalkItem[] {
  try {
    const raw = localStorage.getItem(MAP_CROSSWALKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is MapCrosswalkItem =>
          Boolean(item?.id) &&
          typeof item?.name === 'string' &&
          typeof item?.coordinates?.lat === 'number' &&
          typeof item?.coordinates?.lng === 'number'
      )
      .map((item) => {
        const rawBearing = Number(item.bearingDeg);
        const safeBearing = Number.isFinite(rawBearing)
          ? ((Math.round(rawBearing) % 360) + 360) % 360
          : 0;
        const rawW = Number(item.widthMeters);
        const safeW = Number.isFinite(rawW)
          ? Math.max(4, Math.min(40, Math.round(rawW)))
          : 11;
        return {
          ...item,
          bearingDeg: safeBearing,
          widthMeters: safeW,
        };
      });
  } catch {
    return [];
  }
}

function loadLocalMapTolls(): MapTollItem[] {
  try {
    const raw = localStorage.getItem(MAP_TOLLS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is MapTollItem =>
          Boolean(item?.id) &&
          typeof item?.name === 'string' &&
          typeof item?.coordinates?.lat === 'number' &&
          typeof item?.coordinates?.lng === 'number'
      )
      .map((item) => {
        const rawBearing = Number(item.bearingDeg);
        const safeBearing = Number.isFinite(rawBearing)
          ? ((Math.round(rawBearing) % 360) + 360) % 360
          : 0;
        const rawW = Number(item.widthMeters);
        const safeW = Number.isFinite(rawW)
          ? Math.max(10, Math.min(58, Math.round(rawW)))
          : DEFAULT_TOLL_WIDTH_METERS;
        const rawLanes = Number(item.lanesCount);
        const safeLanes = Number.isFinite(rawLanes)
          ? Math.max(1, Math.min(8, Math.round(rawLanes)))
          : DEFAULT_TOLL_LANES;
        const rawFee = Number(item.feeAmount);
        const safeFee = Number.isFinite(rawFee)
          ? Math.max(0, Math.min(500, Math.round(rawFee * 100) / 100))
          : DEFAULT_TOLL_FEE_BRL;
        return {
          ...item,
          bearingDeg: safeBearing,
          widthMeters: safeW,
          lanesCount: safeLanes,
          feeAmount: safeFee,
        };
      });
  } catch {
    return [];
  }
}

function loadLocalMapRoundabouts(): MapRoundaboutItem[] {
  try {
    const raw = localStorage.getItem(MAP_ROUNDABOUTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is MapRoundaboutItem =>
          Boolean(item?.id) &&
          typeof item?.name === 'string' &&
          typeof item?.coordinates?.lat === 'number' &&
          typeof item?.coordinates?.lng === 'number'
      )
      .map((item) => {
        const dims = clampRoundaboutDimensions(
          Number(item.outerRadiusMeters),
          Number(item.innerRadiusMeters),
          Number(item.lanesCount)
        );
        return {
          ...item,
          outerRadiusMeters: dims.outerRadiusMeters,
          innerRadiusMeters: dims.innerRadiusMeters,
          lanesCount: dims.lanesCount,
        };
      });
  } catch {
    return [];
  }
}

function loadLocalMapBridges(): MapBridgeItem[] {
  try {
    const raw = localStorage.getItem(MAP_BRIDGES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is MapBridgeItem =>
          Boolean(item?.id) &&
          typeof item?.name === 'string' &&
          typeof item?.coordinates?.lat === 'number' &&
          typeof item?.coordinates?.lng === 'number'
      )
      .map((item) => {
        const rawType = String(item.bridgeType ?? 'cable_stayed');
        const bridgeType: BridgeStyleType =
          rawType === 'arch' || rawType === 'girder' ? rawType : 'cable_stayed';
        const rawBearing = Number(item.bearingDeg);
        const safeBearing = Number.isFinite(rawBearing)
          ? ((Math.round(rawBearing) % 360) + 360) % 360
          : 0;
        const dims = clampBridgeDimensions(
          Number(item.lengthMeters),
          Number(item.widthMeters),
          Number(item.clearanceMeters)
        );
        return {
          ...item,
          bridgeType,
          bearingDeg: safeBearing,
          lengthMeters: dims.lengthMeters,
          widthMeters: dims.widthMeters,
          clearanceMeters: dims.clearanceMeters,
        };
      });
  } catch {
    return [];
  }
}

function loadLocalMapStreetLights(): MapStreetLightItem[] {
  try {
    const raw = localStorage.getItem(MAP_STREETLIGHTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is MapStreetLightItem =>
          Boolean(item?.id) &&
          typeof item?.name === 'string' &&
          typeof item?.coordinates?.lat === 'number' &&
          typeof item?.coordinates?.lng === 'number'
      )
      .map((item) => {
        const rawStyle = String(item.lightStyle ?? 'single');
        const lightStyle: StreetLightStyleType =
          rawStyle === 'double' || rawStyle === 'modern_led'
            ? rawStyle
            : 'single';
        const rawBearing = Number(item.bearingDeg);
        const safeBearing = Number.isFinite(rawBearing)
          ? ((Math.round(rawBearing) % 360) + 360) % 360
          : 0;
        return {
          ...item,
          lightStyle,
          bearingDeg: safeBearing,
          heightMeters: clampStreetLightHeight(Number(item.heightMeters)),
        };
      });
  } catch {
    return [];
  }
}

function loadCustomRoads(): CustomRoad[] {
  try {
    const raw = localStorage.getItem(CUSTOM_ROADS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CustomRoad =>
        Boolean(item?.id) &&
        typeof item?.name === 'string' &&
        Array.isArray(item?.points) &&
        item.points.length >= 2
    );
  } catch {
    return [];
  }
}

function loadRoadReports(): RoadReportItem[] {
  try {
    const raw = localStorage.getItem(ROAD_REPORTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    return parsed.filter(
      (item): item is RoadReportItem =>
        Boolean(item?.id) &&
        Boolean(item?.coordinates) &&
        typeof item?.createdAt === 'number' &&
        item.createdAt > cutoff
    );
  } catch {
    return [];
  }
}

function isNightSchedule(date: Date = new Date()): boolean {
  const hour = date.getHours();
  return hour >= 19 || hour < 6;
}

function getMillisUntilNextThemeBoundary(date: Date = new Date()): number {
  const next = new Date(date);
  const hour = date.getHours();
  if (hour < 6) {
    next.setHours(6, 0, 0, 100);
  } else if (hour < 19) {
    next.setHours(19, 0, 0, 100);
  } else {
    next.setDate(next.getDate() + 1);
    next.setHours(6, 0, 0, 100);
  }
  return Math.max(1000, next.getTime() - date.getTime());
}

interface GpsWorkspaceProps {
  layers: MapLayerSettings;
  onUpdateLayers: (next: Partial<MapLayerSettings>) => void;
}

function GpsWorkspace({layers, onUpdateLayers}: GpsWorkspaceProps) {
  const webglSupported = useMemo(() => isWebGL2Supported(), []);
  const [viewMode, setViewMode] = useState<MapViewMode>(() =>
    webglSupported ? '3d' : '2d'
  );
  const mapControllerRef = useRef<MapLibreControllerHandle | null>(null);

  const {gps, retryGps} = useGeolocation(true);

  const [followGps, setFollowGps] = useState(true);
  const [origin, setOrigin] = useState<LocationEndpoint | null>(null);
  const [destination, setDestination] = useState<LocationEndpoint | null>(null);
  const [travelMode, setTravelMode] = useState<TravelModeOption>('DRIVING');
  const [routeOptions, setRouteOptions] = useState<RouteOptions>({
    avoidTolls: false,
    avoidHighways: false,
  });

  const [routes, setRoutes] = useState<ComputedRouteInfo[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [isComputingRoute, setIsComputingRoute] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);

  const [isNavigating, setIsNavigating] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [isSimulating, setIsSimulating] = useState(false);
  const [simDistanceMeters, setSimDistanceMeters] = useState(0);

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  // Start with the classic 3D-shaded GPS arrow active; periodic 15m -> 75s photo cycle still triggers when signed in
  const [isPeriodicAvatarActive, setIsPeriodicAvatarActive] = useState(false);
  const [vehicleCursor, setVehicleCursor] =
    useState<VehicleCursorStyle>(loadVehicleCursor);

  useEffect(() => {
    try {
      localStorage.setItem(VEHICLE_CURSOR_KEY, vehicleCursor);
    } catch {
      // Ignore storage errors
    }
  }, [vehicleCursor]);

  const handleToggleVehicleCursor = useCallback(() => {
    setIsPeriodicAvatarActive(false);
    setVehicleCursor((prev) => (prev === 'arrow' ? 'car' : 'arrow'));
  }, []);

  const [savedPlaces, setSavedPlaces] =
    useState<SavedPlaceItem[]>(loadSavedPlaces);
  const [sharedPlaces, setSharedPlaces] = useState<PublicPlaceItem[]>([]);
  const [sharedPlacesLoaded, setSharedPlacesLoaded] = useState(false);
  const [localPublicPlaces, setLocalPublicPlaces] = useState<PublicPlaceItem[]>(
    loadLocalPublicPlaces
  );
  const publishedPlaceIdsRef = useRef<Set<string>>(new Set());

  const publicPlaces = useMemo(() => {
    const byId = new Map<string, PublicPlaceItem>();
    for (const place of sharedPlaces) {
      byId.set(place.id, place);
    }
    for (const place of localPublicPlaces) {
      if (!byId.has(place.id)) {
        byId.set(place.id, place);
      }
    }
    return Array.from(byId.values()).sort(
      (a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)
    );
  }, [sharedPlaces, localPublicPlaces]);

  const [placeCategoryFilter, setPlaceCategoryFilter] = useState<
    PublicPlaceCategory | 'all'
  >('all');

  const [sharedRegions, setSharedRegions] = useState<MapRegionItem[]>([]);
  const [sharedRegionsLoaded, setSharedRegionsLoaded] = useState(false);
  const [localMapRegions, setLocalMapRegions] = useState<MapRegionItem[]>(
    loadLocalMapRegions
  );
  const publishedRegionIdsRef = useRef<Set<string>>(new Set());

  const mapRegions = useMemo(() => {
    const byId = new Map<string, MapRegionItem>();
    for (const region of sharedRegions) {
      byId.set(region.id, region);
    }
    for (const region of localMapRegions) {
      if (!byId.has(region.id)) {
        byId.set(region.id, region);
      }
    }
    return Array.from(byId.values()).sort(
      (a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)
    );
  }, [sharedRegions, localMapRegions]);

  const [regionTypeFilter, setRegionTypeFilter] = useState<
    MapRegionType | 'all'
  >('all');

  const [sharedBuildings, setSharedBuildings] = useState<MapBuildingItem[]>([]);
  const [sharedBuildingsLoaded, setSharedBuildingsLoaded] = useState(false);
  const [localMapBuildings, setLocalMapBuildings] = useState<MapBuildingItem[]>(
    loadLocalMapBuildings
  );
  const publishedBuildingIdsRef = useRef<Set<string>>(new Set());

  const mapBuildings = useMemo(() => {
    const byId = new Map<string, MapBuildingItem>();
    for (const building of sharedBuildings) {
      byId.set(building.id, building);
    }
    for (const building of localMapBuildings) {
      if (!byId.has(building.id)) {
        byId.set(building.id, building);
      }
    }
    return Array.from(byId.values()).sort(
      (a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)
    );
  }, [sharedBuildings, localMapBuildings]);

  const [sharedWaterways, setSharedWaterways] = useState<MapWaterwayItem[]>([]);
  const [sharedWaterwaysLoaded, setSharedWaterwaysLoaded] = useState(false);
  const [localMapWaterways, setLocalMapWaterways] = useState<MapWaterwayItem[]>(
    loadLocalMapWaterways
  );
  const publishedWaterwayIdsRef = useRef<Set<string>>(new Set());

  const mapWaterways = useMemo(() => {
    const byId = new Map<string, MapWaterwayItem>();
    for (const w of sharedWaterways) {
      byId.set(w.id, w);
    }
    for (const w of localMapWaterways) {
      if (!byId.has(w.id)) {
        byId.set(w.id, w);
      }
    }
    return Array.from(byId.values()).sort(
      (a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)
    );
  }, [sharedWaterways, localMapWaterways]);

  const [sharedRoads, setSharedRoads] = useState<CustomRoad[]>([]);
  const [sharedRoadsLoaded, setSharedRoadsLoaded] = useState(false);
  const [legacyUserRoads, setLegacyUserRoads] = useState<CustomRoad[]>([]);
  const [localRoads, setLocalRoads] = useState<CustomRoad[]>(loadCustomRoads);
  const publishedRoadIdsRef = useRef<Set<string>>(new Set());

  const customRoads = useMemo(() => {
    const byId = new Map<string, CustomRoad>();
    for (const road of sharedRoads) {
      byId.set(road.id, road);
    }
    for (const road of legacyUserRoads) {
      if (!byId.has(road.id)) {
        byId.set(road.id, road);
      }
    }
    for (const road of localRoads) {
      if (!byId.has(road.id)) {
        byId.set(road.id, road);
      }
    }
    return Array.from(byId.values()).sort(
      (a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)
    );
  }, [sharedRoads, legacyUserRoads, localRoads]);

  // Road builder ("Criar Rua") & editor state
  const [isDrawingRoad, setIsDrawingRoad] = useState(false);
  const [editingRoadId, setEditingRoadId] = useState<string | null>(null);
  const [connectedRoadName, setConnectedRoadName] = useState<string | null>(
    null
  );
  const [draftRoadType, setDraftRoadType] = useState<CustomRoadType>('rua');
  const [draftRoadName, setDraftRoadName] = useState('');
  const [draftSpeedLimit, setDraftSpeedLimit] = useState(
    CUSTOM_ROAD_META.rua.defaultSpeedKmh
  );
  const [draftRoadOneWay, setDraftRoadOneWay] = useState(false);
  const [draftRoadRealistic, setDraftRoadRealistic] = useState(false);
  const [draftRoadPoints, setDraftRoadPoints] = useState<Coordinates[]>([]);
  const [visibleRoadTypes, setVisibleRoadTypes] = useState<
    Record<CustomRoadType, boolean>
  >({
    rua: true,
    rodovia: true,
    rodoanel: true,
    travessa: true,
    avenida: true,
  });

  // Place builder ("Adicionar lugar") state
  const [isAddingPlace, setIsAddingPlace] = useState(false);
  const [draftPlaceCoords, setDraftPlaceCoords] = useState<Coordinates | null>(
    null
  );
  const [draftPlaceLabel, setDraftPlaceLabel] = useState('');
  const [draftPlaceCategory, setDraftPlaceCategory] =
    useState<AnyPlaceCategory>('restaurant');

  // Region builder ("Bairro / Cidade / Estado / País") state
  const [isAddingRegion, setIsAddingRegion] = useState(false);
  const [draftRegionType, setDraftRegionType] =
    useState<MapRegionType>('neighborhood');
  const [draftRegionName, setDraftRegionName] = useState('');
  const [draftRegionCoords, setDraftRegionCoords] =
    useState<Coordinates | null>(null);
  const [draftRegionRadiusMeters, setDraftRegionRadiusMeters] = useState(
    MAP_REGION_META.neighborhood.defaultRadiusMeters
  );

  // 3D Building builder ("Add Edifício 3D") & Copy/Paste state
  const [isAddingBuilding, setIsAddingBuilding] = useState(false);
  const [isPastingBuilding, setIsPastingBuilding] = useState(false);
  const [copiedBuilding, setCopiedBuilding] =
    useState<CopiedBuildingTemplate | null>(null);
  const [draftBuildingType, setDraftBuildingType] =
    useState<BuildingStyleType>('commercial');
  const [draftBuildingName, setDraftBuildingName] = useState('');
  const [draftBuildingCoords, setDraftBuildingCoords] =
    useState<Coordinates | null>(null);
  const [draftBuildingWidthMeters, setDraftBuildingWidthMeters] = useState(
    BUILDING_STYLE_META.commercial.defaultWidthMeters
  );
  const [draftBuildingDepthMeters, setDraftBuildingDepthMeters] = useState(
    BUILDING_STYLE_META.commercial.defaultDepthMeters
  );
  const [draftBuildingHeightMeters, setDraftBuildingHeightMeters] = useState(
    BUILDING_STYLE_META.commercial.defaultHeightMeters
  );
  const [draftBuildingRotationDeg, setDraftBuildingRotationDeg] = useState(0);
  const [draftBuildingColor, setDraftBuildingColor] = useState(
    BUILDING_STYLE_META.commercial.defaultColor
  );

  // Waterways ("Rios / Lagos / Córregos") builder state
  const [isDrawingWaterway, setIsDrawingWaterway] = useState(false);
  const [draftWaterType, setDraftWaterType] = useState<WaterwayType>('river');
  const [draftWaterName, setDraftWaterName] = useState('');
  const [draftWaterWidthMeters, setDraftWaterWidthMeters] = useState(
    WATERWAY_META.river.defaultWidthMeters
  );
  const [draftWaterPoints, setDraftWaterPoints] = useState<Coordinates[]>([]);

  // Pedestrian Crosswalks ("Faixa de Pedestres") state & Firestore sync
  const [sharedCrosswalks, setSharedCrosswalks] = useState<MapCrosswalkItem[]>(
    []
  );
  const [sharedCrosswalksLoaded, setSharedCrosswalksLoaded] = useState(false);
  const [localMapCrosswalks, setLocalMapCrosswalks] = useState<
    MapCrosswalkItem[]
  >(loadLocalMapCrosswalks);
  const publishedCrosswalkIdsRef = useRef<Set<string>>(new Set());

  const mapCrosswalks = useMemo(() => {
    const byId = new Map<string, MapCrosswalkItem>();
    for (const cw of sharedCrosswalks) {
      byId.set(cw.id, cw);
    }
    for (const cw of localMapCrosswalks) {
      if (!byId.has(cw.id)) {
        byId.set(cw.id, cw);
      }
    }
    return Array.from(byId.values()).sort(
      (a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)
    );
  }, [sharedCrosswalks, localMapCrosswalks]);

  const [isAddingCrosswalk, setIsAddingCrosswalk] = useState(false);
  const [draftCrosswalkCoords, setDraftCrosswalkCoords] =
    useState<Coordinates | null>(null);
  const [draftCrosswalkName, setDraftCrosswalkName] = useState('');
  const [draftCrosswalkBearingDeg, setDraftCrosswalkBearingDeg] = useState(0);
  const [draftCrosswalkWidthMeters, setDraftCrosswalkWidthMeters] =
    useState(11);

  // Toll Plazas ("Pedágios 3D") state & Firestore sync
  const [sharedTolls, setSharedTolls] = useState<MapTollItem[]>([]);
  const [sharedTollsLoaded, setSharedTollsLoaded] = useState(false);
  const [localMapTolls, setLocalMapTolls] = useState<MapTollItem[]>(
    loadLocalMapTolls
  );
  const publishedTollIdsRef = useRef<Set<string>>(new Set());

  const mapTolls = useMemo(() => {
    const byId = new Map<string, MapTollItem>();
    for (const toll of sharedTolls) {
      byId.set(toll.id, toll);
    }
    for (const toll of localMapTolls) {
      if (!byId.has(toll.id)) {
        byId.set(toll.id, toll);
      }
    }
    return Array.from(byId.values()).sort(
      (a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)
    );
  }, [sharedTolls, localMapTolls]);

  const [isAddingToll, setIsAddingToll] = useState(false);
  const [draftTollCoords, setDraftTollCoords] = useState<Coordinates | null>(
    null
  );
  const [draftTollName, setDraftTollName] = useState('');
  const [draftTollBearingDeg, setDraftTollBearingDeg] = useState(0);
  const [draftTollWidthMeters, setDraftTollWidthMeters] = useState(
    DEFAULT_TOLL_WIDTH_METERS
  );
  const [draftTollLanesCount, setDraftTollLanesCount] =
    useState(DEFAULT_TOLL_LANES);
  const [draftTollFeeAmount, setDraftTollFeeAmount] =
    useState(DEFAULT_TOLL_FEE_BRL);

  // Roundabouts ("Rotatórias 3D") state & Firestore sync
  const [sharedRoundabouts, setSharedRoundabouts] = useState<
    MapRoundaboutItem[]
  >([]);
  const [sharedRoundaboutsLoaded, setSharedRoundaboutsLoaded] = useState(false);
  const [localMapRoundabouts, setLocalMapRoundabouts] = useState<
    MapRoundaboutItem[]
  >(loadLocalMapRoundabouts);
  const publishedRoundaboutIdsRef = useRef<Set<string>>(new Set());

  const mapRoundabouts = useMemo(() => {
    const byId = new Map<string, MapRoundaboutItem>();
    for (const rb of sharedRoundabouts) {
      byId.set(rb.id, rb);
    }
    for (const rb of localMapRoundabouts) {
      if (!byId.has(rb.id)) {
        byId.set(rb.id, rb);
      }
    }
    return Array.from(byId.values()).sort(
      (a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)
    );
  }, [sharedRoundabouts, localMapRoundabouts]);

  const [isAddingRoundabout, setIsAddingRoundabout] = useState(false);
  const [draftRoundaboutCoords, setDraftRoundaboutCoords] =
    useState<Coordinates | null>(null);
  const [draftRoundaboutName, setDraftRoundaboutName] = useState('');
  const [draftRoundaboutOuterMeters, setDraftRoundaboutOuterMeters] = useState(
    DEFAULT_ROUNDABOUT_OUTER_METERS
  );
  const [draftRoundaboutInnerMeters, setDraftRoundaboutInnerMeters] = useState(
    DEFAULT_ROUNDABOUT_INNER_METERS
  );
  const [draftRoundaboutLanesCount, setDraftRoundaboutLanesCount] = useState(
    DEFAULT_ROUNDABOUT_LANES
  );

  // 3D Bridges ("Pontes em 3D") state & Firestore sync
  const [sharedBridges, setSharedBridges] = useState<MapBridgeItem[]>([]);
  const [sharedBridgesLoaded, setSharedBridgesLoaded] = useState(false);
  const [localMapBridges, setLocalMapBridges] = useState<MapBridgeItem[]>(
    loadLocalMapBridges
  );
  const publishedBridgeIdsRef = useRef<Set<string>>(new Set());

  const mapBridges = useMemo(() => {
    const byId = new Map<string, MapBridgeItem>();
    for (const br of sharedBridges) {
      byId.set(br.id, br);
    }
    for (const br of localMapBridges) {
      if (!byId.has(br.id)) {
        byId.set(br.id, br);
      }
    }
    return Array.from(byId.values()).sort(
      (a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)
    );
  }, [sharedBridges, localMapBridges]);

  const [isAddingBridge, setIsAddingBridge] = useState(false);
  const [draftBridgeCoords, setDraftBridgeCoords] =
    useState<Coordinates | null>(null);
  const [draftBridgeName, setDraftBridgeName] = useState('');
  const [draftBridgeType, setDraftBridgeType] =
    useState<BridgeStyleType>('cable_stayed');
  const [draftBridgeBearingDeg, setDraftBridgeBearingDeg] = useState(0);
  const [draftBridgeLengthMeters, setDraftBridgeLengthMeters] = useState(
    DEFAULT_BRIDGE_LENGTH_METERS
  );
  const [draftBridgeWidthMeters, setDraftBridgeWidthMeters] = useState(
    DEFAULT_BRIDGE_WIDTH_METERS
  );
  const [draftBridgeClearanceMeters, setDraftBridgeClearanceMeters] = useState(
    DEFAULT_BRIDGE_CLEARANCE_METERS
  );

  // 3D Street Lights ("Postes de Luz" que acendem à noite) state & Firestore sync
  const [sharedStreetLights, setSharedStreetLights] = useState<
    MapStreetLightItem[]
  >([]);
  const [sharedStreetLightsLoaded, setSharedStreetLightsLoaded] =
    useState(false);
  const [localMapStreetLights, setLocalMapStreetLights] = useState<
    MapStreetLightItem[]
  >(loadLocalMapStreetLights);
  const publishedStreetLightIdsRef = useRef<Set<string>>(new Set());

  const mapStreetLights = useMemo(() => {
    const byId = new Map<string, MapStreetLightItem>();
    for (const sl of sharedStreetLights) {
      byId.set(sl.id, sl);
    }
    for (const sl of localMapStreetLights) {
      if (!byId.has(sl.id)) {
        byId.set(sl.id, sl);
      }
    }
    return Array.from(byId.values()).sort(
      (a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)
    );
  }, [sharedStreetLights, localMapStreetLights]);

  const [isAddingStreetLight, setIsAddingStreetLight] = useState(false);
  const [draftStreetLightCoords, setDraftStreetLightCoords] =
    useState<Coordinates | null>(null);
  const [draftStreetLightName, setDraftStreetLightName] = useState('');
  const [draftStreetLightStyle, setDraftStreetLightStyle] =
    useState<StreetLightStyleType>('single');
  const [draftStreetLightBearingDeg, setDraftStreetLightBearingDeg] =
    useState(0);
  const [draftStreetLightHeightMeters, setDraftStreetLightHeightMeters] =
    useState(DEFAULT_STREET_LIGHT_HEIGHT_METERS);

  const [roadReports, setRoadReports] =
    useState<RoadReportItem[]>(loadRoadReports);
  const [reportToast, setReportToast] = useState<{
    id: string;
    label: string;
  } | null>(null);
  const reportToastTimerRef = useRef<number | null>(null);
  const alertedReportIdsRef = useRef<Set<string>>(new Set());
  const alertedTrafficLightMapRef = useRef<Map<string, number>>(new Map());
  const lastAheadSignalVoiceAtRef = useRef<number>(0);
  const aheadAlertTimerRef = useRef<number | null>(null);
  const [aheadSignalAlert, setAheadSignalAlert] = useState<
    'traffic_light' | 'stop_sign' | null
  >(null);
  const initialGpsPosRef = useRef<Coordinates | null>(null);
  const hasMovedGpsRef = useRef(false);
  const [destInfoOpen, setDestInfoOpen] = useState(false);

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', layers.darkMode);
  }, [layers.darkMode]);

  // Listen for Firebase Google Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthReady(true);
      setAuthError(null);
    });
    return () => unsubscribe();
  }, []);

  // Periodic cycle: 15 min GPS arrow -> 75s Google profile photo -> repeat
  useEffect(() => {
    setIsPeriodicAvatarActive(false);
  }, [currentUser?.uid]);

  useEffect(() => {
    if (!currentUser) return;
    const delay = isPeriodicAvatarActive
      ? AVATAR_DISPLAY_MS
      : AVATAR_INTERVAL_MS;
    const timerId = window.setTimeout(() => {
      setIsPeriodicAvatarActive((prev) => !prev);
    }, delay);
    return () => window.clearTimeout(timerId);
  }, [currentUser?.uid, isPeriodicAvatarActive]);

  // Sync saved places with Firestore when signed in, or localStorage when signed out
  useEffect(() => {
    if (!authReady) return;
    if (!currentUser) {
      setSavedPlaces(loadSavedPlaces());
      return;
    }

    const colPath = `users/${currentUser.uid}/savedPlaces`;
    const q = query(
      collection(db, 'users', currentUser.uid, 'savedPlaces'),
      where('ownerId', '==', currentUser.uid)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const itemsWithTs = snapshot.docs.map((d) => {
          const data = d.data();
          const createdAtMs =
            typeof data.createdAt?.toMillis === 'function'
              ? data.createdAt.toMillis()
              : 0;
          const item: SavedPlaceItem = {
            id: d.id,
            label: String(data.label ?? ''),
            category:
              data.category === 'home' || data.category === 'work'
                ? data.category
                : 'favorite',
            address: String(data.address ?? ''),
            coordinates: {
              lat: Number(data.lat ?? 0),
              lng: Number(data.lng ?? 0),
            },
            ...(typeof data.placeId === 'string' && data.placeId
              ? {placeId: data.placeId}
              : {}),
          };
          return {item, createdAtMs};
        });
        itemsWithTs.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setSavedPlaces(itemsWithTs.map((entry) => entry.item));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, colPath);
      }
    );

    return () => unsubscribe();
  }, [authReady, currentUser]);

  // Subscribe to shared community roads visible to all drivers (/customRoads)
  useEffect(() => {
    const colPath = 'customRoads';
    const q = query(
      collection(db, 'customRoads'),
      where('isPublic', '==', true),
      limit(300)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items: CustomRoad[] = snapshot.docs
          .map((d): CustomRoad | null => {
            const data = d.data();
            const roadTypeRaw = String(data.roadType ?? 'rua');
            const roadType: CustomRoadType =
              roadTypeRaw === 'rodovia' ||
              roadTypeRaw === 'rodoanel' ||
              roadTypeRaw === 'travessa' ||
              roadTypeRaw === 'avenida'
                ? roadTypeRaw
                : 'rua';
            const points = parseRoadPointsFromJson(
              String(data.pointsJson ?? '[]')
            );
            if (points.length < 2) return null;

            const rawName = String(data.name ?? 'Sem nome');
            const fullName =
              formatCustomRoadFullName(roadType, rawName) || rawName;

            return {
              id: d.id,
              name: fullName,
              roadType,
              speedLimitKmh: Number(
                data.speedLimitKmh ?? CUSTOM_ROAD_META[roadType].defaultSpeedKmh
              ),
              points,
              lengthMeters: Number(
                data.lengthMeters ?? computePolylineLengthMeters(points)
              ),
              center: {
                lat: Number(data.centerLat ?? points[0].lat),
                lng: Number(data.centerLng ?? points[0].lng),
              },
              createdAt:
                typeof data.createdAt?.toMillis === 'function'
                  ? data.createdAt.toMillis()
                  : Date.now(),
              ownerId:
                typeof data.ownerId === 'string' ? data.ownerId : undefined,
              creatorName:
                typeof data.creatorName === 'string'
                  ? data.creatorName
                  : 'Motorista',
              oneWay: Boolean(data.oneWay),
              isRealistic: Boolean(data.isRealistic),
              isShared: true,
            };
          })
          .filter((x): x is CustomRoad => x !== null);
        setSharedRoads(items);
        setSharedRoadsLoaded(true);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, colPath);
      }
    );

    return () => unsubscribe();
  }, []);

  // Also read legacy per-user roads so earlier roads remain visible & auto-publish to /customRoads
  useEffect(() => {
    if (!authReady) return;
    if (!currentUser) {
      setLegacyUserRoads([]);
      return;
    }

    const colPath = `users/${currentUser.uid}/customRoads`;
    const q = query(
      collection(db, 'users', currentUser.uid, 'customRoads'),
      where('ownerId', '==', currentUser.uid)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items: CustomRoad[] = snapshot.docs
          .map((d): CustomRoad | null => {
            const data = d.data();
            const roadTypeRaw = String(data.roadType ?? 'rua');
            const roadType: CustomRoadType =
              roadTypeRaw === 'rodovia' ||
              roadTypeRaw === 'rodoanel' ||
              roadTypeRaw === 'travessa' ||
              roadTypeRaw === 'avenida'
                ? roadTypeRaw
                : 'rua';
            const points = parseRoadPointsFromJson(
              String(data.pointsJson ?? '[]')
            );
            if (points.length < 2) return null;

            const rawName = String(data.name ?? 'Sem nome');
            const fullName =
              formatCustomRoadFullName(roadType, rawName) || rawName;

            return {
              id: d.id,
              name: fullName,
              roadType,
              speedLimitKmh: Number(
                data.speedLimitKmh ?? CUSTOM_ROAD_META[roadType].defaultSpeedKmh
              ),
              points,
              lengthMeters: Number(
                data.lengthMeters ?? computePolylineLengthMeters(points)
              ),
              center: {
                lat: Number(data.centerLat ?? points[0].lat),
                lng: Number(data.centerLng ?? points[0].lng),
              },
              createdAt:
                typeof data.createdAt?.toMillis === 'function'
                  ? data.createdAt.toMillis()
                  : Date.now(),
              ownerId: currentUser.uid,
              creatorName: getCreatorShortName(currentUser),
              oneWay: Boolean(data.oneWay),
              isRealistic: Boolean(data.isRealistic),
            };
          })
          .filter((x): x is CustomRoad => x !== null)
          .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
        setLegacyUserRoads(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, colPath);
      }
    );

    return () => unsubscribe();
  }, [authReady, currentUser]);

  // Auto-publish any legacy or local roads to shared /customRoads once signed in
  useEffect(() => {
    if (!authReady || !currentUser || !sharedRoadsLoaded) return;

    const sharedIds = new Set(sharedRoads.map((r) => r.id));
    const candidates = [...legacyUserRoads, ...localRoads];

    for (const road of candidates) {
      const safeId = sanitizeDocId(road.id);
      if (sharedIds.has(safeId) || publishedRoadIdsRef.current.has(safeId)) {
        continue;
      }
      if (road.ownerId && road.ownerId !== currentUser.uid) {
        continue;
      }
      publishedRoadIdsRef.current.add(safeId);

      const safeName =
        (
          formatCustomRoadFullName(road.roadType, road.name) ||
          road.name ||
          'Via personalizada'
        ).slice(0, 160);
      const rawSpeed = Number(road.speedLimitKmh);
      const safeSpeed = Number.isFinite(rawSpeed)
        ? Math.max(10, Math.min(180, Math.round(rawSpeed)))
        : CUSTOM_ROAD_META[road.roadType]?.defaultSpeedKmh ?? 45;
      const computedCenter = computePolylineCenter(road.points);
      const rawCenterLat = Number(road.center?.lat ?? computedCenter.lat);
      const rawCenterLng = Number(road.center?.lng ?? computedCenter.lng);
      const safeCenterLat = Number.isFinite(rawCenterLat)
        ? Math.max(-90, Math.min(90, rawCenterLat))
        : computedCenter.lat;
      const safeCenterLng = Number.isFinite(rawCenterLng)
        ? Math.max(-180, Math.min(180, rawCenterLng))
        : computedCenter.lng;
      const rawLength = Number(
        road.lengthMeters ?? computePolylineLengthMeters(road.points)
      );
      const safeLength = Number.isFinite(rawLength)
        ? Math.max(0, Math.min(5000000, Math.round(rawLength)))
        : computePolylineLengthMeters(road.points);

      const docRef = doc(db, 'customRoads', safeId);
      void setDoc(docRef, {
        ownerId: currentUser.uid,
        creatorName: getCreatorShortName(currentUser),
        name: safeName,
        roadType: road.roadType,
        speedLimitKmh: safeSpeed,
        lengthMeters: safeLength,
        centerLat: safeCenterLat,
        centerLng: safeCenterLng,
        pointsJson: encodeRoadPointsForFirestore(road.points),
        oneWay: Boolean(road.oneWay),
        isRealistic: Boolean(road.isRealistic),
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch((error) => {
        publishedRoadIdsRef.current.delete(safeId);
        handleFirestoreError(
          error,
          OperationType.CREATE,
          `customRoads/${safeId}`
        );
      });
    }
  }, [
    authReady,
    currentUser,
    sharedRoadsLoaded,
    sharedRoads,
    legacyUserRoads,
    localRoads,
  ]);

  // Subscribe to shared public community places visible to everyone (/publicPlaces)
  useEffect(() => {
    const colPath = 'publicPlaces';
    const q = query(
      collection(db, 'publicPlaces'),
      where('isPublic', '==', true),
      limit(300)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items: PublicPlaceItem[] = snapshot.docs
          .map((d): PublicPlaceItem | null => {
            const data = d.data();
            const lat = Number(data.lat);
            const lng = Number(data.lng);
            if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
            return {
              id: d.id,
              label: String(data.label ?? 'Lugar no mapa'),
              category: normalizePublicPlaceCategory(
                String(data.category ?? 'other')
              ),
              address: String(data.address ?? formatCoordinates(lat, lng)),
              coordinates: {lat, lng},
              createdAt:
                typeof data.createdAt?.toMillis === 'function'
                  ? data.createdAt.toMillis()
                  : Date.now(),
              ownerId:
                typeof data.ownerId === 'string' ? data.ownerId : undefined,
              creatorName:
                typeof data.creatorName === 'string'
                  ? data.creatorName
                  : 'Motorista',
              isShared: true,
            };
          })
          .filter((x): x is PublicPlaceItem => x !== null);
        setSharedPlaces(items);
        setSharedPlacesLoaded(true);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, colPath);
      }
    );

    return () => unsubscribe();
  }, []);

  // Auto-publish any local public places to /publicPlaces once signed in
  useEffect(() => {
    if (!authReady || !currentUser || !sharedPlacesLoaded) return;

    const sharedIds = new Set(sharedPlaces.map((p) => p.id));
    for (const place of localPublicPlaces) {
      const safeId = sanitizeDocId(place.id);
      if (sharedIds.has(safeId) || publishedPlaceIdsRef.current.has(safeId)) {
        continue;
      }
      if (place.ownerId && place.ownerId !== currentUser.uid) {
        continue;
      }
      publishedPlaceIdsRef.current.add(safeId);

      const safeLabel = (place.label.trim() || 'Lugar no mapa').slice(0, 160);
      const safeLat = Number.isFinite(place.coordinates.lat)
        ? Math.max(-90, Math.min(90, place.coordinates.lat))
        : DEFAULT_CENTER.lat;
      const safeLng = Number.isFinite(place.coordinates.lng)
        ? Math.max(-180, Math.min(180, place.coordinates.lng))
        : DEFAULT_CENTER.lng;
      const safeAddress = (
        place.address?.trim() ||
        `Coordenadas: ${formatCoordinates(safeLat, safeLng)}`
      ).slice(0, 320);

      void setDoc(doc(db, 'publicPlaces', safeId), {
        ownerId: currentUser.uid,
        creatorName: getCreatorShortName(currentUser),
        label: safeLabel,
        category: normalizePublicPlaceCategory(place.category),
        address: safeAddress,
        lat: safeLat,
        lng: safeLng,
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch((error) => {
        publishedPlaceIdsRef.current.delete(safeId);
        handleFirestoreError(
          error,
          OperationType.CREATE,
          `publicPlaces/${safeId}`
        );
      });
    }
  }, [
    authReady,
    currentUser,
    sharedPlacesLoaded,
    sharedPlaces,
    localPublicPlaces,
  ]);

  // Subscribe to shared map regions (/mapRegions: Bairro, Cidade, Estado, País)
  useEffect(() => {
    const colPath = 'mapRegions';
    const q = query(
      collection(db, 'mapRegions'),
      where('isPublic', '==', true),
      limit(300)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items: MapRegionItem[] = snapshot.docs
          .map((d): MapRegionItem | null => {
            const data = d.data();
            const lat = Number(data.lat);
            const lng = Number(data.lng);
            if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
            const regionType = normalizeMapRegionType(
              String(data.regionType ?? 'neighborhood')
            );
            const rawRadius = Number(data.radiusMeters);
            const safeRadius = Number.isFinite(rawRadius)
              ? Math.max(50, Math.min(2500000, Math.round(rawRadius)))
              : MAP_REGION_META[regionType].defaultRadiusMeters;
            return {
              id: d.id,
              name: String(data.name ?? MAP_REGION_META[regionType].label),
              regionType,
              coordinates: {lat, lng},
              radiusMeters: safeRadius,
              createdAt:
                typeof data.createdAt?.toMillis === 'function'
                  ? data.createdAt.toMillis()
                  : Date.now(),
              ownerId:
                typeof data.ownerId === 'string' ? data.ownerId : undefined,
              creatorName:
                typeof data.creatorName === 'string'
                  ? data.creatorName
                  : 'Motorista',
              isShared: true,
            };
          })
          .filter((x): x is MapRegionItem => x !== null);
        setSharedRegions(items);
        setSharedRegionsLoaded(true);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, colPath);
      }
    );

    return () => unsubscribe();
  }, []);

  // Auto-publish any local regions to /mapRegions once signed in
  useEffect(() => {
    if (!authReady || !currentUser || !sharedRegionsLoaded) return;

    const sharedIds = new Set(sharedRegions.map((r) => r.id));
    for (const region of localMapRegions) {
      const safeId = sanitizeDocId(region.id);
      if (sharedIds.has(safeId) || publishedRegionIdsRef.current.has(safeId)) {
        continue;
      }
      if (region.ownerId && region.ownerId !== currentUser.uid) {
        continue;
      }
      publishedRegionIdsRef.current.add(safeId);

      const safeType = normalizeMapRegionType(region.regionType);
      const safeName = (
        region.name.trim() || MAP_REGION_META[safeType].label
      ).slice(0, 160);
      const safeLat = Number.isFinite(region.coordinates.lat)
        ? Math.max(-90, Math.min(90, region.coordinates.lat))
        : DEFAULT_CENTER.lat;
      const safeLng = Number.isFinite(region.coordinates.lng)
        ? Math.max(-180, Math.min(180, region.coordinates.lng))
        : DEFAULT_CENTER.lng;
      const rawRadius = Number(region.radiusMeters);
      const safeRadius = Number.isFinite(rawRadius)
        ? Math.max(50, Math.min(2500000, Math.round(rawRadius)))
        : MAP_REGION_META[safeType].defaultRadiusMeters;

      void setDoc(doc(db, 'mapRegions', safeId), {
        ownerId: currentUser.uid,
        creatorName: getCreatorShortName(currentUser),
        name: safeName,
        regionType: safeType,
        lat: safeLat,
        lng: safeLng,
        radiusMeters: safeRadius,
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch((error) => {
        publishedRegionIdsRef.current.delete(safeId);
        handleFirestoreError(
          error,
          OperationType.CREATE,
          `mapRegions/${safeId}`
        );
      });
    }
  }, [
    authReady,
    currentUser,
    sharedRegionsLoaded,
    sharedRegions,
    localMapRegions,
  ]);

  // Subscribe to shared 3D buildings (/mapBuildings)
  useEffect(() => {
    const colPath = 'mapBuildings';
    const q = query(
      collection(db, 'mapBuildings'),
      where('isPublic', '==', true),
      limit(300)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items: MapBuildingItem[] = snapshot.docs
          .map((d): MapBuildingItem | null => {
            const data = d.data();
            const lat = Number(data.lat);
            const lng = Number(data.lng);
            if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
            const buildingType = normalizeBuildingStyleType(
              String(data.buildingType ?? 'commercial')
            );
            const meta = BUILDING_STYLE_META[buildingType];
            const rawW = Number(data.widthMeters);
            const rawD = Number(data.depthMeters);
            const rawH = Number(data.heightMeters);
            const rawRot = Number(data.rotationDeg);
            return {
              id: d.id,
              name: String(data.name ?? meta.label),
              buildingType,
              coordinates: {lat, lng},
              widthMeters: Number.isFinite(rawW)
                ? Math.max(8, Math.min(300, Math.round(rawW)))
                : meta.defaultWidthMeters,
              depthMeters: Number.isFinite(rawD)
                ? Math.max(8, Math.min(300, Math.round(rawD)))
                : meta.defaultDepthMeters,
              heightMeters: Number.isFinite(rawH)
                ? Math.max(4, Math.min(400, Math.round(rawH)))
                : meta.defaultHeightMeters,
              rotationDeg: Number.isFinite(rawRot)
                ? ((Math.round(rawRot) % 360) + 360) % 360
                : 0,
              color: normalizeHexColor(
                typeof data.color === 'string' ? data.color : '',
                meta.defaultColor
              ),
              createdAt:
                typeof data.createdAt?.toMillis === 'function'
                  ? data.createdAt.toMillis()
                  : Date.now(),
              ownerId:
                typeof data.ownerId === 'string' ? data.ownerId : undefined,
              creatorName:
                typeof data.creatorName === 'string'
                  ? data.creatorName
                  : 'Motorista',
              isShared: true,
            };
          })
          .filter((x): x is MapBuildingItem => x !== null);
        setSharedBuildings(items);
        setSharedBuildingsLoaded(true);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, colPath);
      }
    );

    return () => unsubscribe();
  }, []);

  // Auto-publish any local 3D buildings to /mapBuildings once signed in
  useEffect(() => {
    if (!authReady || !currentUser || !sharedBuildingsLoaded) return;

    const sharedIds = new Set(sharedBuildings.map((b) => b.id));
    for (const building of localMapBuildings) {
      const safeId = sanitizeDocId(building.id);
      if (
        sharedIds.has(safeId) ||
        publishedBuildingIdsRef.current.has(safeId)
      ) {
        continue;
      }
      if (building.ownerId && building.ownerId !== currentUser.uid) {
        continue;
      }
      publishedBuildingIdsRef.current.add(safeId);

      const safeType = normalizeBuildingStyleType(building.buildingType);
      const meta = BUILDING_STYLE_META[safeType];
      const safeName = (building.name.trim() || meta.label).slice(0, 160);
      const safeLat = Number.isFinite(building.coordinates.lat)
        ? Math.max(-90, Math.min(90, building.coordinates.lat))
        : DEFAULT_CENTER.lat;
      const safeLng = Number.isFinite(building.coordinates.lng)
        ? Math.max(-180, Math.min(180, building.coordinates.lng))
        : DEFAULT_CENTER.lng;
      const safeWidth = Number.isFinite(Number(building.widthMeters))
        ? Math.max(8, Math.min(300, Math.round(Number(building.widthMeters))))
        : meta.defaultWidthMeters;
      const safeDepth = Number.isFinite(Number(building.depthMeters))
        ? Math.max(8, Math.min(300, Math.round(Number(building.depthMeters))))
        : meta.defaultDepthMeters;
      const safeHeight = Number.isFinite(Number(building.heightMeters))
        ? Math.max(4, Math.min(400, Math.round(Number(building.heightMeters))))
        : meta.defaultHeightMeters;
      const safeRotation = Number.isFinite(Number(building.rotationDeg))
        ? ((Math.round(Number(building.rotationDeg)) % 360) + 360) % 360
        : 0;
      const safeColor = normalizeHexColor(building.color, meta.defaultColor);

      void setDoc(doc(db, 'mapBuildings', safeId), {
        ownerId: currentUser.uid,
        creatorName: getCreatorShortName(currentUser),
        name: safeName,
        buildingType: safeType,
        lat: safeLat,
        lng: safeLng,
        widthMeters: safeWidth,
        depthMeters: safeDepth,
        heightMeters: safeHeight,
        rotationDeg: safeRotation,
        color: safeColor,
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch((error) => {
        publishedBuildingIdsRef.current.delete(safeId);
        handleFirestoreError(
          error,
          OperationType.CREATE,
          `mapBuildings/${safeId}`
        );
      });
    }
  }, [
    authReady,
    currentUser,
    sharedBuildingsLoaded,
    sharedBuildings,
    localMapBuildings,
  ]);

  // Subscribe to shared waterways (/mapWaterways: Rio, Lago, Córrego)
  useEffect(() => {
    const colPath = 'mapWaterways';
    const q = query(
      collection(db, 'mapWaterways'),
      where('isPublic', '==', true),
      limit(300)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items: MapWaterwayItem[] = snapshot.docs
          .map((d): MapWaterwayItem | null => {
            const data = d.data();
            const waterType = normalizeWaterwayType(
              String(data.waterType ?? 'river')
            );
            const meta = WATERWAY_META[waterType];
            const points = parseRoadPointsFromJson(
              String(data.pointsJson ?? '[]')
            );
            const minPts = waterType === 'lake' ? 1 : 2;
            if (points.length < minPts) return null;

            const fallbackCenter = computePolylineCenter(points);
            const rawLat = Number(data.centerLat ?? fallbackCenter.lat);
            const rawLng = Number(data.centerLng ?? fallbackCenter.lng);
            const centerLat =
              Number.isFinite(rawLat) && rawLat >= -90 && rawLat <= 90
                ? rawLat
                : fallbackCenter.lat;
            const centerLng =
              Number.isFinite(rawLng) && rawLng >= -180 && rawLng <= 180
                ? rawLng
                : fallbackCenter.lng;
            const rawW = Number(data.widthMeters);
            const safeW = Number.isFinite(rawW)
              ? Math.max(2, Math.min(5000, Math.round(rawW)))
              : meta.defaultWidthMeters;

            return {
              id: d.id,
              name: String(data.name ?? meta.label),
              waterType,
              widthMeters: safeW,
              points,
              center: {lat: centerLat, lng: centerLng},
              createdAt:
                typeof data.createdAt?.toMillis === 'function'
                  ? data.createdAt.toMillis()
                  : Date.now(),
              ownerId:
                typeof data.ownerId === 'string' ? data.ownerId : undefined,
              creatorName:
                typeof data.creatorName === 'string'
                  ? data.creatorName
                  : 'Motorista',
              isShared: true,
            };
          })
          .filter((x): x is MapWaterwayItem => x !== null);
        setSharedWaterways(items);
        setSharedWaterwaysLoaded(true);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, colPath);
      }
    );

    return () => unsubscribe();
  }, []);

  // Auto-publish any local waterways to /mapWaterways once signed in
  useEffect(() => {
    if (!authReady || !currentUser || !sharedWaterwaysLoaded) return;

    const sharedIds = new Set(sharedWaterways.map((w) => w.id));
    for (const waterway of localMapWaterways) {
      const safeId = sanitizeDocId(waterway.id);
      if (
        sharedIds.has(safeId) ||
        publishedWaterwayIdsRef.current.has(safeId)
      ) {
        continue;
      }
      if (waterway.ownerId && waterway.ownerId !== currentUser.uid) {
        continue;
      }
      const waterType = normalizeWaterwayType(waterway.waterType);
      const minPts = waterType === 'lake' ? 1 : 2;
      if (waterway.points.length < minPts) continue;

      publishedWaterwayIdsRef.current.add(safeId);

      const meta = WATERWAY_META[waterType];
      const safeName = (waterway.name.trim() || meta.label).slice(0, 160);
      const safeW = Number.isFinite(Number(waterway.widthMeters))
        ? Math.max(2, Math.min(5000, Math.round(Number(waterway.widthMeters))))
        : meta.defaultWidthMeters;
      const computedCenter = computePolylineCenter(waterway.points);
      const safeLat = Number.isFinite(Number(waterway.center?.lat))
        ? Math.max(-90, Math.min(90, Number(waterway.center.lat)))
        : computedCenter.lat;
      const safeLng = Number.isFinite(Number(waterway.center?.lng))
        ? Math.max(-180, Math.min(180, Number(waterway.center.lng)))
        : computedCenter.lng;

      void setDoc(doc(db, 'mapWaterways', safeId), {
        ownerId: currentUser.uid,
        creatorName: getCreatorShortName(currentUser),
        name: safeName,
        waterType,
        widthMeters: safeW,
        centerLat: safeLat,
        centerLng: safeLng,
        pointsJson: encodeRoadPointsForFirestore(waterway.points),
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch((error) => {
        publishedWaterwayIdsRef.current.delete(safeId);
        handleFirestoreError(
          error,
          OperationType.CREATE,
          `mapWaterways/${safeId}`
        );
      });
    }
  }, [
    authReady,
    currentUser,
    sharedWaterwaysLoaded,
    sharedWaterways,
    localMapWaterways,
  ]);

  // Subscribe to shared pedestrian crosswalks (/mapCrosswalks)
  useEffect(() => {
    const colPath = 'mapCrosswalks';
    const q = query(
      collection(db, 'mapCrosswalks'),
      where('isPublic', '==', true),
      limit(300)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items: MapCrosswalkItem[] = snapshot.docs
          .map((d): MapCrosswalkItem | null => {
            const data = d.data();
            const lat = Number(data.lat);
            const lng = Number(data.lng);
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
            const rawBearing = Number(data.bearingDeg);
            const safeBearing = Number.isFinite(rawBearing)
              ? ((Math.round(rawBearing) % 360) + 360) % 360
              : 0;
            const rawW = Number(data.widthMeters);
            const safeW = Number.isFinite(rawW)
              ? Math.max(4, Math.min(40, Math.round(rawW)))
              : 11;

            return {
              id: d.id,
              name: String(data.name ?? 'Faixa de Pedestres'),
              coordinates: {lat, lng},
              bearingDeg: safeBearing,
              widthMeters: safeW,
              createdAt:
                typeof data.createdAt?.toMillis === 'function'
                  ? data.createdAt.toMillis()
                  : Date.now(),
              ownerId:
                typeof data.ownerId === 'string' ? data.ownerId : undefined,
              creatorName:
                typeof data.creatorName === 'string'
                  ? data.creatorName
                  : 'Motorista',
              isShared: true,
            };
          })
          .filter((x): x is MapCrosswalkItem => x !== null);
        setSharedCrosswalks(items);
        setSharedCrosswalksLoaded(true);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, colPath);
      }
    );

    return () => unsubscribe();
  }, []);

  // Auto-publish any local crosswalks to /mapCrosswalks once signed in
  useEffect(() => {
    if (!authReady || !currentUser || !sharedCrosswalksLoaded) return;

    const sharedIds = new Set(sharedCrosswalks.map((c) => c.id));
    for (const cw of localMapCrosswalks) {
      const safeId = sanitizeDocId(cw.id);
      if (
        sharedIds.has(safeId) ||
        publishedCrosswalkIdsRef.current.has(safeId)
      ) {
        continue;
      }
      if (cw.ownerId && cw.ownerId !== currentUser.uid) {
        continue;
      }
      const lat = Number(cw.coordinates?.lat);
      const lng = Number(cw.coordinates?.lng);
      if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        lat < -90 ||
        lat > 90 ||
        lng < -180 ||
        lng > 180
      ) {
        continue;
      }
      publishedCrosswalkIdsRef.current.add(safeId);

      const safeName = (cw.name.trim() || 'Faixa de Pedestres').slice(0, 160);
      const safeBearing = Number.isFinite(Number(cw.bearingDeg))
        ? ((Math.round(Number(cw.bearingDeg)) % 360) + 360) % 360
        : 0;
      const safeW = Number.isFinite(Number(cw.widthMeters))
        ? Math.max(4, Math.min(40, Math.round(Number(cw.widthMeters))))
        : 11;

      void setDoc(doc(db, 'mapCrosswalks', safeId), {
        ownerId: currentUser.uid,
        creatorName: getCreatorShortName(currentUser),
        name: safeName,
        lat,
        lng,
        bearingDeg: safeBearing,
        widthMeters: safeW,
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch((error) => {
        publishedCrosswalkIdsRef.current.delete(safeId);
        handleFirestoreError(
          error,
          OperationType.CREATE,
          `mapCrosswalks/${safeId}`
        );
      });
    }
  }, [
    authReady,
    currentUser,
    sharedCrosswalksLoaded,
    sharedCrosswalks,
    localMapCrosswalks,
  ]);

  // Real-time public 3D toll plazas feed (/mapTolls)
  useEffect(() => {
    const colPath = 'mapTolls';
    const q = query(
      collection(db, colPath),
      where('isPublic', '==', true),
      limit(300)
    );

    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const items: MapTollItem[] = snap.docs
          .map((d): MapTollItem | null => {
            const data = d.data();
            const lat = Number(data.lat);
            const lng = Number(data.lng);
            if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
            const rawBearing = Number(data.bearingDeg);
            const safeBearing = Number.isFinite(rawBearing)
              ? ((Math.round(rawBearing) % 360) + 360) % 360
              : 0;
            const rawW = Number(data.widthMeters);
            const safeW = Number.isFinite(rawW)
              ? Math.max(10, Math.min(58, Math.round(rawW)))
              : DEFAULT_TOLL_WIDTH_METERS;
            const rawLanes = Number(data.lanesCount);
            const safeLanes = Number.isFinite(rawLanes)
              ? Math.max(1, Math.min(8, Math.round(rawLanes)))
              : DEFAULT_TOLL_LANES;
            const rawFee = Number(data.feeAmount);
            const safeFee = Number.isFinite(rawFee)
              ? Math.max(0, Math.min(500, Math.round(rawFee * 100) / 100))
              : DEFAULT_TOLL_FEE_BRL;
            return {
              id: d.id,
              name:
                typeof data.name === 'string' && data.name.trim()
                  ? data.name
                  : 'Praça de Pedágio',
              coordinates: {lat, lng},
              bearingDeg: safeBearing,
              widthMeters: safeW,
              lanesCount: safeLanes,
              feeAmount: safeFee,
              createdAt:
                typeof data.createdAt?.toMillis === 'function'
                  ? data.createdAt.toMillis()
                  : Date.now(),
              ownerId:
                typeof data.ownerId === 'string' ? data.ownerId : undefined,
              creatorName:
                typeof data.creatorName === 'string'
                  ? data.creatorName
                  : 'Motorista',
              isShared: true,
            };
          })
          .filter((x): x is MapTollItem => x !== null);
        setSharedTolls(items);
        setSharedTollsLoaded(true);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, colPath);
      }
    );

    return () => unsubscribe();
  }, []);

  // Auto-publish any local tolls to /mapTolls once signed in
  useEffect(() => {
    if (!authReady || !currentUser || !sharedTollsLoaded) return;

    const sharedIds = new Set(sharedTolls.map((t) => t.id));
    for (const toll of localMapTolls) {
      const safeId = sanitizeDocId(toll.id);
      if (
        sharedIds.has(safeId) ||
        publishedTollIdsRef.current.has(safeId)
      ) {
        continue;
      }
      if (toll.ownerId && toll.ownerId !== currentUser.uid) {
        continue;
      }
      const lat = Number(toll.coordinates?.lat);
      const lng = Number(toll.coordinates?.lng);
      if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        lat < -90 ||
        lat > 90 ||
        lng < -180 ||
        lng > 180
      ) {
        continue;
      }
      publishedTollIdsRef.current.add(safeId);

      const safeName = (toll.name.trim() || 'Praça de Pedágio').slice(0, 160);
      const safeBearing = Number.isFinite(Number(toll.bearingDeg))
        ? ((Math.round(Number(toll.bearingDeg)) % 360) + 360) % 360
        : 0;
      const safeW = Number.isFinite(Number(toll.widthMeters))
        ? Math.max(10, Math.min(58, Math.round(Number(toll.widthMeters))))
        : DEFAULT_TOLL_WIDTH_METERS;
      const safeLanes = Number.isFinite(Number(toll.lanesCount))
        ? Math.max(1, Math.min(8, Math.round(Number(toll.lanesCount))))
        : DEFAULT_TOLL_LANES;
      const safeFee = Number.isFinite(Number(toll.feeAmount))
        ? Math.max(
            0,
            Math.min(500, Math.round(Number(toll.feeAmount) * 100) / 100)
          )
        : DEFAULT_TOLL_FEE_BRL;

      void setDoc(doc(db, 'mapTolls', safeId), {
        ownerId: currentUser.uid,
        creatorName: getCreatorShortName(currentUser),
        name: safeName,
        lat,
        lng,
        bearingDeg: safeBearing,
        widthMeters: safeW,
        lanesCount: safeLanes,
        feeAmount: safeFee,
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch((error) => {
        publishedTollIdsRef.current.delete(safeId);
        handleFirestoreError(
          error,
          OperationType.CREATE,
          `mapTolls/${safeId}`
        );
      });
    }
  }, [
    authReady,
    currentUser,
    sharedTollsLoaded,
    sharedTolls,
    localMapTolls,
  ]);

  // Real-time public 3D roundabouts feed (/mapRoundabouts)
  useEffect(() => {
    const colPath = 'mapRoundabouts';
    const q = query(
      collection(db, colPath),
      where('isPublic', '==', true),
      limit(300)
    );

    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const items: MapRoundaboutItem[] = snap.docs
          .map((d): MapRoundaboutItem | null => {
            const data = d.data();
            const lat = Number(data.lat);
            const lng = Number(data.lng);
            if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
            const dims = clampRoundaboutDimensions(
              Number(data.outerRadiusMeters),
              Number(data.innerRadiusMeters),
              Number(data.lanesCount)
            );
            return {
              id: d.id,
              name:
                typeof data.name === 'string' && data.name.trim()
                  ? data.name
                  : 'Rotatória',
              coordinates: {lat, lng},
              outerRadiusMeters: dims.outerRadiusMeters,
              innerRadiusMeters: dims.innerRadiusMeters,
              lanesCount: dims.lanesCount,
              createdAt:
                typeof data.createdAt?.toMillis === 'function'
                  ? data.createdAt.toMillis()
                  : Date.now(),
              ownerId:
                typeof data.ownerId === 'string' ? data.ownerId : undefined,
              creatorName:
                typeof data.creatorName === 'string'
                  ? data.creatorName
                  : 'Motorista',
              isShared: true,
            };
          })
          .filter((x): x is MapRoundaboutItem => x !== null);
        setSharedRoundabouts(items);
        setSharedRoundaboutsLoaded(true);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, colPath);
      }
    );

    return () => unsubscribe();
  }, []);

  // Auto-publish any local roundabouts to /mapRoundabouts once signed in
  useEffect(() => {
    if (!authReady || !currentUser || !sharedRoundaboutsLoaded) return;

    const sharedIds = new Set(sharedRoundabouts.map((r) => r.id));
    for (const rb of localMapRoundabouts) {
      const safeId = sanitizeDocId(rb.id);
      if (
        sharedIds.has(safeId) ||
        publishedRoundaboutIdsRef.current.has(safeId)
      ) {
        continue;
      }
      if (rb.ownerId && rb.ownerId !== currentUser.uid) {
        continue;
      }
      const lat = Number(rb.coordinates?.lat);
      const lng = Number(rb.coordinates?.lng);
      if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        lat < -90 ||
        lat > 90 ||
        lng < -180 ||
        lng > 180
      ) {
        continue;
      }
      publishedRoundaboutIdsRef.current.add(safeId);

      const safeName = (rb.name.trim() || 'Rotatória').slice(0, 160);
      const dims = clampRoundaboutDimensions(
        rb.outerRadiusMeters,
        rb.innerRadiusMeters,
        rb.lanesCount
      );

      void setDoc(doc(db, 'mapRoundabouts', safeId), {
        ownerId: currentUser.uid,
        creatorName: getCreatorShortName(currentUser),
        name: safeName,
        lat,
        lng,
        outerRadiusMeters: dims.outerRadiusMeters,
        innerRadiusMeters: dims.innerRadiusMeters,
        lanesCount: dims.lanesCount,
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch((error) => {
        publishedRoundaboutIdsRef.current.delete(safeId);
        handleFirestoreError(
          error,
          OperationType.CREATE,
          `mapRoundabouts/${safeId}`
        );
      });
    }
  }, [
    authReady,
    currentUser,
    sharedRoundaboutsLoaded,
    sharedRoundabouts,
    localMapRoundabouts,
  ]);

  // Real-time public 3D bridges feed (/mapBridges)
  useEffect(() => {
    const colPath = 'mapBridges';
    const q = query(
      collection(db, colPath),
      where('isPublic', '==', true),
      limit(300)
    );

    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const items: MapBridgeItem[] = snap.docs
          .map((d): MapBridgeItem | null => {
            const data = d.data();
            const lat = Number(data.lat);
            const lng = Number(data.lng);
            if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
            const rawType = String(data.bridgeType ?? 'cable_stayed');
            const bridgeType: BridgeStyleType =
              rawType === 'arch' || rawType === 'girder'
                ? rawType
                : 'cable_stayed';
            const rawBearing = Number(data.bearingDeg);
            const safeBearing = Number.isFinite(rawBearing)
              ? ((Math.round(rawBearing) % 360) + 360) % 360
              : 0;
            const dims = clampBridgeDimensions(
              Number(data.lengthMeters),
              Number(data.widthMeters),
              Number(data.clearanceMeters)
            );
            return {
              id: d.id,
              name:
                typeof data.name === 'string' && data.name.trim()
                  ? data.name
                  : BRIDGE_STYLE_META[bridgeType].label,
              bridgeType,
              coordinates: {lat, lng},
              bearingDeg: safeBearing,
              lengthMeters: dims.lengthMeters,
              widthMeters: dims.widthMeters,
              clearanceMeters: dims.clearanceMeters,
              createdAt:
                typeof data.createdAt?.toMillis === 'function'
                  ? data.createdAt.toMillis()
                  : Date.now(),
              ownerId:
                typeof data.ownerId === 'string' ? data.ownerId : undefined,
              creatorName:
                typeof data.creatorName === 'string'
                  ? data.creatorName
                  : 'Motorista',
              isShared: true,
            };
          })
          .filter((x): x is MapBridgeItem => x !== null);
        setSharedBridges(items);
        setSharedBridgesLoaded(true);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, colPath);
      }
    );

    return () => unsubscribe();
  }, []);

  // Auto-publish any local bridges to /mapBridges once signed in
  useEffect(() => {
    if (!authReady || !currentUser || !sharedBridgesLoaded) return;

    const sharedIds = new Set(sharedBridges.map((b) => b.id));
    for (const br of localMapBridges) {
      const safeId = sanitizeDocId(br.id);
      if (
        sharedIds.has(safeId) ||
        publishedBridgeIdsRef.current.has(safeId)
      ) {
        continue;
      }
      if (br.ownerId && br.ownerId !== currentUser.uid) {
        continue;
      }
      const lat = Number(br.coordinates?.lat);
      const lng = Number(br.coordinates?.lng);
      if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        lat < -90 ||
        lat > 90 ||
        lng < -180 ||
        lng > 180
      ) {
        continue;
      }
      publishedBridgeIdsRef.current.add(safeId);

      const bridgeType: BridgeStyleType =
        br.bridgeType === 'arch' || br.bridgeType === 'girder'
          ? br.bridgeType
          : 'cable_stayed';
      const safeName = (
        br.name.trim() || BRIDGE_STYLE_META[bridgeType].label
      ).slice(0, 160);
      const safeBearing = Number.isFinite(Number(br.bearingDeg))
        ? ((Math.round(Number(br.bearingDeg)) % 360) + 360) % 360
        : 0;
      const dims = clampBridgeDimensions(
        br.lengthMeters,
        br.widthMeters,
        br.clearanceMeters
      );

      void setDoc(doc(db, 'mapBridges', safeId), {
        ownerId: currentUser.uid,
        creatorName: getCreatorShortName(currentUser),
        name: safeName,
        bridgeType,
        lat,
        lng,
        bearingDeg: safeBearing,
        lengthMeters: dims.lengthMeters,
        widthMeters: dims.widthMeters,
        clearanceMeters: dims.clearanceMeters,
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch((error) => {
        publishedBridgeIdsRef.current.delete(safeId);
        handleFirestoreError(
          error,
          OperationType.CREATE,
          `mapBridges/${safeId}`
        );
      });
    }
  }, [
    authReady,
    currentUser,
    sharedBridgesLoaded,
    sharedBridges,
    localMapBridges,
  ]);

  // Real-time public 3D street lights feed (/mapStreetLights)
  useEffect(() => {
    const colPath = 'mapStreetLights';
    const q = query(
      collection(db, colPath),
      where('isPublic', '==', true),
      limit(300)
    );

    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const items: MapStreetLightItem[] = snap.docs
          .map((d): MapStreetLightItem | null => {
            const data = d.data();
            const lat = Number(data.lat);
            const lng = Number(data.lng);
            if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
            const rawStyle = String(data.lightStyle ?? 'single');
            const lightStyle: StreetLightStyleType =
              rawStyle === 'double' || rawStyle === 'modern_led'
                ? rawStyle
                : 'single';
            const rawBearing = Number(data.bearingDeg);
            const safeBearing = Number.isFinite(rawBearing)
              ? ((Math.round(rawBearing) % 360) + 360) % 360
              : 0;
            return {
              id: d.id,
              name:
                typeof data.name === 'string' && data.name.trim()
                  ? data.name
                  : STREET_LIGHT_STYLE_META[lightStyle].label,
              lightStyle,
              coordinates: {lat, lng},
              bearingDeg: safeBearing,
              heightMeters: clampStreetLightHeight(Number(data.heightMeters)),
              createdAt:
                typeof data.createdAt?.toMillis === 'function'
                  ? data.createdAt.toMillis()
                  : Date.now(),
              ownerId:
                typeof data.ownerId === 'string' ? data.ownerId : undefined,
              creatorName:
                typeof data.creatorName === 'string'
                  ? data.creatorName
                  : 'Motorista',
              isShared: true,
            };
          })
          .filter((x): x is MapStreetLightItem => x !== null);
        setSharedStreetLights(items);
        setSharedStreetLightsLoaded(true);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, colPath);
      }
    );

    return () => unsubscribe();
  }, []);

  // Auto-publish any local street lights to /mapStreetLights once signed in
  useEffect(() => {
    if (!authReady || !currentUser || !sharedStreetLightsLoaded) return;

    const sharedIds = new Set(sharedStreetLights.map((s) => s.id));
    for (const sl of localMapStreetLights) {
      const safeId = sanitizeDocId(sl.id);
      if (
        sharedIds.has(safeId) ||
        publishedStreetLightIdsRef.current.has(safeId)
      ) {
        continue;
      }
      if (sl.ownerId && sl.ownerId !== currentUser.uid) {
        continue;
      }
      const lat = Number(sl.coordinates?.lat);
      const lng = Number(sl.coordinates?.lng);
      if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        lat < -90 ||
        lat > 90 ||
        lng < -180 ||
        lng > 180
      ) {
        continue;
      }
      publishedStreetLightIdsRef.current.add(safeId);

      const lightStyle: StreetLightStyleType =
        sl.lightStyle === 'double' || sl.lightStyle === 'modern_led'
          ? sl.lightStyle
          : 'single';
      const safeName = (
        sl.name.trim() || STREET_LIGHT_STYLE_META[lightStyle].label
      ).slice(0, 160);
      const safeBearing = Number.isFinite(Number(sl.bearingDeg))
        ? ((Math.round(Number(sl.bearingDeg)) % 360) + 360) % 360
        : 0;

      void setDoc(doc(db, 'mapStreetLights', safeId), {
        ownerId: currentUser.uid,
        creatorName: getCreatorShortName(currentUser),
        name: safeName,
        lightStyle,
        lat,
        lng,
        bearingDeg: safeBearing,
        heightMeters: clampStreetLightHeight(sl.heightMeters),
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch((error) => {
        publishedStreetLightIdsRef.current.delete(safeId);
        handleFirestoreError(
          error,
          OperationType.CREATE,
          `mapStreetLights/${safeId}`
        );
      });
    }
  }, [
    authReady,
    currentUser,
    sharedStreetLightsLoaded,
    sharedStreetLights,
    localMapStreetLights,
  ]);

  // Pre-warm speechSynthesis voice list
  useEffect(() => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
    }
  }, []);

  // Persist local saved places only when signed out
  useEffect(() => {
    if (!authReady || currentUser) return;
    try {
      localStorage.setItem(SAVED_PLACES_KEY, JSON.stringify(savedPlaces));
    } catch {
      // Ignore storage quota errors
    }
  }, [authReady, currentUser, savedPlaces]);

  // Persist local public places for instant optimistic display & offline sync
  useEffect(() => {
    try {
      localStorage.setItem(
        PUBLIC_PLACES_KEY,
        JSON.stringify(localPublicPlaces)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [localPublicPlaces]);

  // Persist local map regions for instant optimistic display & offline sync
  useEffect(() => {
    try {
      localStorage.setItem(MAP_REGIONS_KEY, JSON.stringify(localMapRegions));
    } catch {
      // Ignore storage quota errors
    }
  }, [localMapRegions]);

  // Persist local 3D buildings for instant optimistic display & offline sync
  useEffect(() => {
    try {
      localStorage.setItem(
        MAP_BUILDINGS_KEY,
        JSON.stringify(localMapBuildings)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [localMapBuildings]);

  // Persist local waterways for instant optimistic display & offline sync
  useEffect(() => {
    try {
      localStorage.setItem(
        MAP_WATERWAYS_KEY,
        JSON.stringify(localMapWaterways)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [localMapWaterways]);

  // Persist local pedestrian crosswalks for instant optimistic display & offline sync
  useEffect(() => {
    try {
      localStorage.setItem(
        MAP_CROSSWALKS_KEY,
        JSON.stringify(localMapCrosswalks)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [localMapCrosswalks]);

  // Persist local 3D toll plazas for instant optimistic display & offline sync
  useEffect(() => {
    try {
      localStorage.setItem(MAP_TOLLS_KEY, JSON.stringify(localMapTolls));
    } catch {
      // Ignore storage quota errors
    }
  }, [localMapTolls]);

  // Persist local 3D roundabouts for instant optimistic display & offline sync
  useEffect(() => {
    try {
      localStorage.setItem(
        MAP_ROUNDABOUTS_KEY,
        JSON.stringify(localMapRoundabouts)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [localMapRoundabouts]);

  // Persist local 3D bridges for instant optimistic display & offline sync
  useEffect(() => {
    try {
      localStorage.setItem(MAP_BRIDGES_KEY, JSON.stringify(localMapBridges));
    } catch {
      // Ignore storage quota errors
    }
  }, [localMapBridges]);

  // Persist local street lights for instant optimistic display & offline sync
  useEffect(() => {
    try {
      localStorage.setItem(
        MAP_STREETLIGHTS_KEY,
        JSON.stringify(localMapStreetLights)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [localMapStreetLights]);

  // Persist local draft/offline custom roads
  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_ROADS_KEY, JSON.stringify(localRoads));
    } catch {
      // Ignore storage quota errors
    }
  }, [localRoads]);

  // Persist road incident reports
  useEffect(() => {
    try {
      localStorage.setItem(ROAD_REPORTS_KEY, JSON.stringify(roadReports));
    } catch {
      // Ignore storage quota errors
    }
  }, [roadReports]);

  useEffect(() => {
    return () => {
      if (reportToastTimerRef.current !== null) {
        window.clearTimeout(reportToastTimerRef.current);
      }
      if (aheadAlertTimerRef.current !== null) {
        window.clearTimeout(aheadAlertTimerRef.current);
      }
    };
  }, []);

  // Auto-populate origin with GPS once first lock arrives
  useEffect(() => {
    if (gps.coordinates && !origin) {
      setOrigin({
        id: 'gps-current',
        label: 'Minha localização atual (GPS)',
        coordinates: gps.coordinates,
        isCurrentGps: true,
      });
    } else if (gps.coordinates && origin?.isCurrentGps) {
      setOrigin((prev) =>
        prev?.isCurrentGps ? {...prev, coordinates: gps.coordinates!} : prev
      );
    }
  }, [gps.coordinates, origin?.isCurrentGps]);

  const selectedRoute = useMemo(
    () => routes.find((r) => r.id === selectedRouteId) ?? routes[0] ?? null,
    [routes, selectedRouteId]
  );

  const routeCumulativeDistances = useMemo(() => {
    const path = selectedRoute?.fullPath ?? [];
    if (path.length === 0) return [];
    const dists = [0];
    for (let i = 1; i < path.length; i++) {
      dists.push(dists[i - 1] + computeHaversineMeters(path[i - 1], path[i]));
    }
    return dists;
  }, [selectedRoute]);

  const totalSimDistance =
    routeCumulativeDistances.length > 0
      ? routeCumulativeDistances[routeCumulativeDistances.length - 1]
      : 0;

  const simulatedPos = useMemo(() => {
    if (!isNavigating || !isSimulating || !selectedRoute) return null;
    const path = selectedRoute.fullPath;
    if (path.length === 0) return null;
    if (path.length === 1 || totalSimDistance <= 0) {
      return {point: path[0], heading: 0};
    }

    const clamped = Math.max(0, Math.min(simDistanceMeters, totalSimDistance));
    let segIdx = 0;
    while (
      segIdx < routeCumulativeDistances.length - 2 &&
      routeCumulativeDistances[segIdx + 1] < clamped
    ) {
      segIdx++;
    }

    const d0 = routeCumulativeDistances[segIdx];
    const d1 = routeCumulativeDistances[segIdx + 1];
    const segLen = Math.max(0.01, d1 - d0);
    const t = Math.max(0, Math.min(1, (clamped - d0) / segLen));

    const p0 = path[segIdx];
    const p1 = path[segIdx + 1];
    const point: Coordinates = {
      lat: p0.lat + (p1.lat - p0.lat) * t,
      lng: p0.lng + (p1.lng - p0.lng) * t,
    };

    const lookAheadDist = Math.min(totalSimDistance, clamped + 18);
    let aheadIdx = segIdx;
    while (
      aheadIdx < routeCumulativeDistances.length - 2 &&
      routeCumulativeDistances[aheadIdx + 1] < lookAheadDist
    ) {
      aheadIdx++;
    }
    const ad0 = routeCumulativeDistances[aheadIdx];
    const ad1 = routeCumulativeDistances[aheadIdx + 1];
    const aSegLen = Math.max(0.01, ad1 - ad0);
    const at = Math.max(0, Math.min(1, (lookAheadDist - ad0) / aSegLen));
    const ap0 = path[aheadIdx];
    const ap1 = path[aheadIdx + 1];
    const lookAheadPoint: Coordinates = {
      lat: ap0.lat + (ap1.lat - ap0.lat) * at,
      lng: ap0.lng + (ap1.lng - ap0.lng) * at,
    };

    const heading =
      computeHaversineMeters(point, lookAheadPoint) > 0.5
        ? computeBearingDegrees(point, lookAheadPoint)
        : computeBearingDegrees(p0, p1);
    return {point, heading};
  }, [
    isNavigating,
    isSimulating,
    selectedRoute,
    routeCumulativeDistances,
    totalSimDistance,
    simDistanceMeters,
  ]);

  const routeInitialHeading = useMemo(() => {
    const path = selectedRoute?.fullPath;
    if (!path || path.length < 2) return null;
    return computeBearingDegrees(path[0], path[1]);
  }, [selectedRoute]);

  const navFallbackPoint = isNavigating
    ? selectedRoute?.fullPath[0] ?? null
    : null;

  const activePosition: Coordinates =
    simulatedPos?.point ??
    gps.coordinates ??
    navFallbackPoint ??
    origin?.coordinates ??
    DEFAULT_CENTER;

  const activeHeading: number =
    simulatedPos?.heading ?? gps.headingDeg ?? routeInitialHeading ?? 0;

  useEffect(() => {
    if (!isNavigating || !isSimulating || totalSimDistance <= 0) return;

    const metersPerSecond = Math.max(15, Math.min(42, totalSimDistance / 90));
    const stepMeters = metersPerSecond * 0.05;

    const interval = window.setInterval(() => {
      setSimDistanceMeters((prev) => {
        const next = prev + stepMeters;
        if (next >= totalSimDistance) {
          setIsSimulating(false);
          return totalSimDistance;
        }
        return next;
      });
    }, 50);

    return () => window.clearInterval(interval);
  }, [isNavigating, isSimulating, totalSimDistance]);

  useEffect(() => {
    if (!isNavigating || !selectedRoute || !activePosition) return;
    const step = selectedRoute.steps[currentStepIndex];
    if (!step?.endLocation) return;
    const dist = computeHaversineMeters(activePosition, step.endLocation);
    if (dist < 35 && currentStepIndex < selectedRoute.steps.length - 1) {
      setCurrentStepIndex((idx) =>
        Math.min(selectedRoute.steps.length - 1, idx + 1)
      );
    }
  }, [isNavigating, selectedRoute, activePosition, currentStepIndex]);

  // Compute routes exclusively over user-created custom roads (with direct fallback)
  useEffect(() => {
    if (!origin?.coordinates || !destination?.coordinates) {
      setRoutes([]);
      setSelectedRouteId(null);
      setRouteError(null);
      return;
    }

    let cancelled = false;
    setIsComputingRoute(true);
    setRouteError(null);

    void computeOpenRoutes({
      origin: origin.coordinates,
      destination: destination.coordinates,
      travelMode,
      routeOptions,
      customRoads,
      mapTolls,
    })
      .then((computed) => {
        if (cancelled) return;
        setIsComputingRoute(false);
        if (computed.length === 0) {
          setRoutes([]);
          setSelectedRouteId(null);
          setRouteError('Nenhuma rota encontrada entre os pontos selecionados.');
          return;
        }
        setRoutes(computed);
        setSelectedRouteId(computed[0].id);
      })
      .catch(() => {
        if (cancelled) return;
        setIsComputingRoute(false);
        setRoutes([]);
        setSelectedRouteId(null);
        setRouteError('Não foi possível calcular a rota.');
      });

    return () => {
      cancelled = true;
    };
  }, [
    origin?.coordinates?.lat,
    origin?.coordinates?.lng,
    destination?.coordinates?.lat,
    destination?.coordinates?.lng,
    travelMode,
    routeOptions.avoidTolls,
    routeOptions.avoidHighways,
    customRoads,
    mapTolls,
  ]);

  const handleMapClick = useCallback(
    (coords: Coordinates) => {
      if (
        isNavigating ||
        isDrawingRoad ||
        isAddingPlace ||
        isAddingRegion ||
        isAddingBuilding ||
        isDrawingWaterway ||
        isAddingCrosswalk ||
        isAddingToll ||
        isAddingRoundabout
      ) {
        return;
      }

      setDestination({
        id: `pin-${Date.now()}`,
        label: `Ponto no mapa (${formatCoordinates(coords.lat, coords.lng)})`,
        address: `Coordenadas: ${formatCoordinates(coords.lat, coords.lng)}`,
        coordinates: coords,
      });
      setDestInfoOpen(true);
    },
    [
      isNavigating,
      isDrawingRoad,
      isAddingPlace,
      isAddingRegion,
      isAddingBuilding,
      isDrawingWaterway,
      isAddingCrosswalk,
      isAddingToll,
      isAddingRoundabout,
    ]
  );

  // Road builder & map editor handlers
  const handleChangeDraftRoadType = useCallback((type: CustomRoadType) => {
    setDraftRoadType(type);
    setDraftSpeedLimit(CUSTOM_ROAD_META[type].defaultSpeedKmh);
  }, []);

  const snapTargetsForEditor = useMemo(
    () =>
      editingRoadId
        ? customRoads.filter((r) => r.id !== editingRoadId)
        : customRoads,
    [customRoads, editingRoadId]
  );

  const handleAddDraftPoint = useCallback(
    (coords: Coordinates) => {
      const {snapped} = snapPointToCustomRoads(coords, snapTargetsForEditor, 28);
      setDraftRoadPoints((prev) => [...prev, snapped]);
    },
    [snapTargetsForEditor]
  );

  const handleAddDraftPointAtCurrentGps = useCallback(() => {
    const pos = gps.coordinates ?? activePosition;
    const {snapped} = snapPointToCustomRoads(pos, snapTargetsForEditor, 28);
    setDraftRoadPoints((prev) => [...prev, snapped]);
  }, [gps.coordinates, activePosition, snapTargetsForEditor]);

  const handleUpdateDraftPoint = useCallback(
    (index: number, coords: Coordinates) => {
      const {snapped} = snapPointToCustomRoads(coords, snapTargetsForEditor, 24);
      setDraftRoadPoints((prev) =>
        prev.map((pt, idx) => (idx === index ? snapped : pt))
      );
    },
    [snapTargetsForEditor]
  );

  const handleRemoveDraftPoint = useCallback((index: number) => {
    setDraftRoadPoints((prev) => prev.filter((_, idx) => idx !== index));
  }, []);

  const handleUndoDraftPoint = useCallback(() => {
    setDraftRoadPoints((prev) => prev.slice(0, -1));
  }, []);

  const handleClearDraftRoad = useCallback(() => {
    setDraftRoadPoints([]);
    setConnectedRoadName(null);
  }, []);

  const showToast = useCallback((label: string) => {
    if (reportToastTimerRef.current !== null) {
      window.clearTimeout(reportToastTimerRef.current);
    }
    setReportToast({id: `toast-${Date.now()}`, label});
    reportToastTimerRef.current = window.setTimeout(() => {
      setReportToast(null);
      reportToastTimerRef.current = null;
    }, 4500);
  }, []);

  const handleStartEditCustomRoad = useCallback(
    (road: CustomRoad) => {
      if (road.ownerId && road.ownerId !== currentUser?.uid) {
        showToast('Apenas quem criou esta via pode editá-la.');
        return;
      }
      setEditingRoadId(road.id);
      setConnectedRoadName(null);
      setIsAddingPlace(false);
      setIsAddingRegion(false);
      setIsAddingBuilding(false);
      setIsDrawingWaterway(false);
      setIsAddingCrosswalk(false);
      setIsAddingToll(false);
      setIsAddingRoundabout(false);
      setDraftRoadType(road.roadType);
      setDraftRoadName(stripRoadTypePrefix(road.name));
      setDraftSpeedLimit(road.speedLimitKmh);
      setDraftRoadOneWay(Boolean(road.oneWay));
      setDraftRoadRealistic(Boolean(road.isRealistic));
      setDraftRoadPoints(road.points.map((p) => ({...p})));
      setVisibleRoadTypes((prev) => ({...prev, [road.roadType]: true}));
      setIsDrawingRoad(true);
      setFollowGps(false);
      const bounds = computeBoundsFromPoints(road.points);
      if (bounds) {
        mapControllerRef.current?.fitBounds(bounds);
      } else {
        mapControllerRef.current?.flyTo(road.center, 16.5);
      }
    },
    [currentUser?.uid, showToast]
  );

  const handleStartBranchFromRoad = useCallback(
    (road: CustomRoad, anchor?: Coordinates) => {
      const targetSeed = anchor ?? road.center ?? road.points[0];
      const {snapped} = snapPointToCustomRoads(targetSeed, [road], 10000);
      setEditingRoadId(null);
      setConnectedRoadName(road.name);
      setIsAddingPlace(false);
      setIsAddingRegion(false);
      setIsAddingBuilding(false);
      setIsDrawingWaterway(false);
      setIsAddingCrosswalk(false);
      setIsAddingToll(false);
      setIsAddingRoundabout(false);
      setDraftRoadName('');
      setDraftRoadOneWay(false);
      setDraftRoadRealistic(Boolean(road.isRealistic));
      setDraftRoadPoints([snapped]);
      setVisibleRoadTypes((prev) => ({...prev, [road.roadType]: true}));
      setIsDrawingRoad(true);
      setFollowGps(false);
      if (!anchor) {
        const bounds = computeBoundsFromPoints(road.points);
        if (bounds) {
          mapControllerRef.current?.fitBounds(bounds);
        } else {
          mapControllerRef.current?.flyTo(snapped, 16.5);
        }
      }
      showToast(
        `Conectando nova via em "${road.name}" — clique no mapa para continuar`
      );
    },
    [showToast]
  );

  const handleQuickStartRealisticRoad = useCallback(() => {
    setIsAddingPlace(false);
    setIsAddingRegion(false);
    setIsAddingBuilding(false);
    setIsPastingBuilding(false);
    setIsDrawingWaterway(false);
    setIsAddingCrosswalk(false);
    setIsAddingToll(false);
    setIsAddingRoundabout(false);
    setIsAddingBridge(false);
    setIsAddingStreetLight(false);
    if (isDrawingRoad && draftRoadRealistic && !editingRoadId) {
      setIsDrawingRoad(false);
      setDraftRoadRealistic(false);
      return;
    }
    setEditingRoadId(null);
    setConnectedRoadName(null);
    setDraftRoadType('rua');
    setDraftSpeedLimit(CUSTOM_ROAD_META.rua.defaultSpeedKmh);
    setDraftRoadName('');
    setDraftRoadOneWay(false);
    setDraftRoadRealistic(true);
    setDraftRoadPoints([]);
    setIsDrawingRoad(true);
    setFollowGps(false);
  }, [isDrawingRoad, draftRoadRealistic, editingRoadId]);

  const handleReverseDraftRoadPoints = useCallback(() => {
    setDraftRoadPoints((prev) => [...prev].reverse());
  }, []);

  const handleCancelRoadEditor = useCallback(() => {
    setIsDrawingRoad(false);
    setEditingRoadId(null);
    setConnectedRoadName(null);
    setDraftRoadName('');
    setDraftRoadOneWay(false);
    setDraftRoadRealistic(false);
    setDraftRoadPoints([]);
  }, []);

  const handleSaveCustomRoad = useCallback(async () => {
    if (draftRoadPoints.length < 2) return;
    const fullName = formatCustomRoadFullName(draftRoadType, draftRoadName);
    if (!fullName) return;

    const safeName = fullName.slice(0, 160);
    const safeSpeed = Math.max(10, Math.min(180, Math.round(draftSpeedLimit)));
    const lengthMeters = computePolylineLengthMeters(draftRoadPoints);
    const center = computePolylineCenter(draftRoadPoints);
    const encodedPoints = encodeRoadPointsForFirestore(draftRoadPoints);

    if (editingRoadId) {
      const safeId = sanitizeDocId(editingRoadId);

      setLocalRoads((prev) =>
        prev.map((r) =>
          r.id === editingRoadId || r.id === safeId
            ? {
                ...r,
                name: safeName,
                roadType: draftRoadType,
                speedLimitKmh: safeSpeed,
                points: draftRoadPoints,
                lengthMeters,
                center,
                oneWay: draftRoadOneWay,
                isRealistic: draftRoadRealistic,
              }
            : r
        )
      );

      if (currentUser) {
        const isInShared = sharedRoads.some((r) => r.id === safeId);
        const isInLegacy = legacyUserRoads.some((r) => r.id === safeId);
        const sharedPath = `customRoads/${safeId}`;
        const sharedRef = doc(db, 'customRoads', safeId);
        try {
          if (isInShared) {
            await updateDoc(sharedRef, {
              creatorName: getCreatorShortName(currentUser),
              name: safeName,
              roadType: draftRoadType,
              speedLimitKmh: safeSpeed,
              lengthMeters,
              centerLat: center.lat,
              centerLng: center.lng,
              pointsJson: encodedPoints,
              oneWay: draftRoadOneWay,
              isRealistic: draftRoadRealistic,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(sharedRef, {
              ownerId: currentUser.uid,
              creatorName: getCreatorShortName(currentUser),
              name: safeName,
              roadType: draftRoadType,
              speedLimitKmh: safeSpeed,
              lengthMeters,
              centerLat: center.lat,
              centerLng: center.lng,
              pointsJson: encodedPoints,
              oneWay: draftRoadOneWay,
              isRealistic: draftRoadRealistic,
              isPublic: true,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (error) {
          handleFirestoreError(
            error,
            isInShared ? OperationType.UPDATE : OperationType.CREATE,
            sharedPath
          );
          return;
        }

        if (isInLegacy) {
          const legacyPath = `users/${currentUser.uid}/customRoads/${safeId}`;
          try {
            await updateDoc(
              doc(db, 'users', currentUser.uid, 'customRoads', safeId),
              {
                name: safeName,
                roadType: draftRoadType,
                speedLimitKmh: safeSpeed,
                lengthMeters,
                centerLat: center.lat,
                centerLng: center.lng,
                pointsJson: encodedPoints,
                oneWay: draftRoadOneWay,
                isRealistic: draftRoadRealistic,
                updatedAt: serverTimestamp(),
              }
            );
          } catch (error) {
            handleFirestoreError(error, OperationType.UPDATE, legacyPath);
          }
        }
        showToast(`"${safeName}" atualizada no mapa`);
      } else {
        showToast(`"${safeName}" atualizada localmente`);
      }

      setVisibleRoadTypes((prev) => ({...prev, [draftRoadType]: true}));
      setFollowGps(false);
      setEditingRoadId(null);
      setConnectedRoadName(null);
      setDraftRoadName('');
      setDraftRoadOneWay(false);
      setDraftRoadRealistic(false);
      setDraftRoadPoints([]);
      setIsDrawingRoad(false);
      return;
    }

    const roadId = sanitizeDocId(`via_${Date.now()}`);
    const optimisticRoad: CustomRoad = {
      id: roadId,
      name: safeName,
      roadType: draftRoadType,
      speedLimitKmh: safeSpeed,
      points: draftRoadPoints,
      lengthMeters,
      center,
      oneWay: draftRoadOneWay,
      isRealistic: draftRoadRealistic,
      createdAt: Date.now(),
      ...(currentUser
        ? {
            ownerId: currentUser.uid,
            creatorName: getCreatorShortName(currentUser),
            isShared: true,
          }
        : {}),
    };

    if (currentUser) {
      publishedRoadIdsRef.current.add(roadId);
    }

    // Keep the newly drawn line visible immediately with zero flicker
    setLocalRoads((prev) => [
      optimisticRoad,
      ...prev.filter((r) => r.id !== roadId),
    ]);

    if (currentUser) {
      const docRef = doc(db, 'customRoads', roadId);
      try {
        await setDoc(docRef, {
          ownerId: currentUser.uid,
          creatorName: getCreatorShortName(currentUser),
          name: safeName,
          roadType: draftRoadType,
          speedLimitKmh: safeSpeed,
          lengthMeters,
          centerLat: center.lat,
          centerLng: center.lng,
          pointsJson: encodedPoints,
          oneWay: draftRoadOneWay,
          isRealistic: draftRoadRealistic,
          isPublic: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast(
          draftRoadRealistic
            ? `🛣️ "${safeName}" (rua realista) publicada para todos no mapa`
            : `"${safeName}" publicada para todos no mapa`
        );
      } catch (error) {
        publishedRoadIdsRef.current.delete(roadId);
        console.warn('Firestore save failed, keeping local road visible:', error);
        showToast(`"${safeName}" salva no mapa localmente`);
      }
    } else {
      showToast(`"${safeName}" salva no mapa (entre com Google para publicar)`);
    }

    setVisibleRoadTypes((prev) => ({...prev, [draftRoadType]: true}));
    setFollowGps(false);
    setConnectedRoadName(null);
    setDraftRoadName('');
    setDraftRoadOneWay(false);
    setDraftRoadRealistic(false);
    setDraftRoadPoints([]);
    setIsDrawingRoad(false);
  }, [
    draftRoadPoints,
    draftRoadName,
    draftRoadType,
    draftSpeedLimit,
    draftRoadOneWay,
    draftRoadRealistic,
    editingRoadId,
    sharedRoads,
    legacyUserRoads,
    currentUser,
    showToast,
  ]);

  const handleToggleRoadOneWay = useCallback(
    async (road: CustomRoad) => {
      if (road.ownerId && road.ownerId !== currentUser?.uid) {
        showToast('Apenas quem criou esta via pode alterar o sentido.');
        return;
      }

      const nextOneWay = !Boolean(road.oneWay);
      const safeId = sanitizeDocId(road.id);

      if (currentUser) {
        publishedRoadIdsRef.current.add(safeId);
      }

      setLocalRoads((prev) => {
        const exists = prev.some((r) => r.id === road.id || r.id === safeId);
        if (exists) {
          return prev.map((r) =>
            r.id === road.id || r.id === safeId ? {...r, oneWay: nextOneWay} : r
          );
        }
        return [{...road, oneWay: nextOneWay}, ...prev];
      });

      if (currentUser) {
        const isInShared = sharedRoads.some((r) => r.id === safeId);
        const isInLegacy = legacyUserRoads.some((r) => r.id === safeId);
        const sharedPath = `customRoads/${safeId}`;
        const sharedRef = doc(db, 'customRoads', safeId);
        try {
          if (isInShared) {
            await updateDoc(sharedRef, {
              oneWay: nextOneWay,
              updatedAt: serverTimestamp(),
            });
          } else {
            const safeName =
              (
                formatCustomRoadFullName(road.roadType, road.name) ||
                road.name ||
                'Via personalizada'
              ).slice(0, 160);
            const rawSpeed = Number(road.speedLimitKmh);
            const safeSpeed = Number.isFinite(rawSpeed)
              ? Math.max(10, Math.min(180, Math.round(rawSpeed)))
              : CUSTOM_ROAD_META[road.roadType]?.defaultSpeedKmh ?? 45;
            await setDoc(sharedRef, {
              ownerId: currentUser.uid,
              creatorName: getCreatorShortName(currentUser),
              name: safeName,
              roadType: road.roadType,
              speedLimitKmh: safeSpeed,
              lengthMeters: Math.max(
                0,
                Math.min(5000000, Math.round(road.lengthMeters))
              ),
              centerLat: road.center.lat,
              centerLng: road.center.lng,
              pointsJson: encodeRoadPointsForFirestore(road.points),
              oneWay: nextOneWay,
              isRealistic: Boolean(road.isRealistic),
              isPublic: true,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (error) {
          handleFirestoreError(
            error,
            isInShared ? OperationType.UPDATE : OperationType.CREATE,
            sharedPath
          );
        }

        if (isInLegacy) {
          const legacyPath = `users/${currentUser.uid}/customRoads/${safeId}`;
          try {
            await updateDoc(
              doc(db, 'users', currentUser.uid, 'customRoads', safeId),
              {
                oneWay: nextOneWay,
                updatedAt: serverTimestamp(),
              }
            );
          } catch (error) {
            handleFirestoreError(error, OperationType.UPDATE, legacyPath);
          }
        }
      }

      showToast(
        nextOneWay
          ? `"${road.name}" agora é 1 mão (sentido único →)`
          : `"${road.name}" agora é 2 mãos (mão dupla ⇄)`
      );
    },
    [currentUser, sharedRoads, legacyUserRoads, showToast]
  );

  const handleToggleRoadRealistic = useCallback(
    async (road: CustomRoad) => {
      if (road.ownerId && road.ownerId !== currentUser?.uid) {
        showToast('Apenas quem criou esta via pode alterar o estilo.');
        return;
      }

      const nextRealistic = !Boolean(road.isRealistic);
      const safeId = sanitizeDocId(road.id);

      if (currentUser) {
        publishedRoadIdsRef.current.add(safeId);
      }

      setLocalRoads((prev) => {
        const exists = prev.some((r) => r.id === road.id || r.id === safeId);
        if (exists) {
          return prev.map((r) =>
            r.id === road.id || r.id === safeId
              ? {...r, isRealistic: nextRealistic}
              : r
          );
        }
        return [{...road, isRealistic: nextRealistic}, ...prev];
      });

      if (currentUser) {
        const isInShared = sharedRoads.some((r) => r.id === safeId);
        const isInLegacy = legacyUserRoads.some((r) => r.id === safeId);
        const sharedPath = `customRoads/${safeId}`;
        const sharedRef = doc(db, 'customRoads', safeId);
        try {
          if (isInShared) {
            await updateDoc(sharedRef, {
              isRealistic: nextRealistic,
              updatedAt: serverTimestamp(),
            });
          } else {
            const safeName =
              (
                formatCustomRoadFullName(road.roadType, road.name) ||
                road.name ||
                'Via personalizada'
              ).slice(0, 160);
            const rawSpeed = Number(road.speedLimitKmh);
            const safeSpeed = Number.isFinite(rawSpeed)
              ? Math.max(10, Math.min(180, Math.round(rawSpeed)))
              : CUSTOM_ROAD_META[road.roadType]?.defaultSpeedKmh ?? 45;
            await setDoc(sharedRef, {
              ownerId: currentUser.uid,
              creatorName: getCreatorShortName(currentUser),
              name: safeName,
              roadType: road.roadType,
              speedLimitKmh: safeSpeed,
              lengthMeters: Math.max(
                0,
                Math.min(5000000, Math.round(road.lengthMeters))
              ),
              centerLat: road.center.lat,
              centerLng: road.center.lng,
              pointsJson: encodeRoadPointsForFirestore(road.points),
              oneWay: Boolean(road.oneWay),
              isRealistic: nextRealistic,
              isPublic: true,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (error) {
          handleFirestoreError(
            error,
            isInShared ? OperationType.UPDATE : OperationType.CREATE,
            sharedPath
          );
        }

        if (isInLegacy) {
          const legacyPath = `users/${currentUser.uid}/customRoads/${safeId}`;
          try {
            await updateDoc(
              doc(db, 'users', currentUser.uid, 'customRoads', safeId),
              {
                isRealistic: nextRealistic,
                updatedAt: serverTimestamp(),
              }
            );
          } catch (error) {
            handleFirestoreError(error, OperationType.UPDATE, legacyPath);
          }
        }
      }

      showToast(
        nextRealistic
          ? `🛣️ "${road.name}" agora usa asfalto realista`
          : `"${road.name}" voltou para o estilo clássico GPS`
      );
    },
    [currentUser, sharedRoads, legacyUserRoads, showToast]
  );

  const handleDeleteCustomRoad = useCallback(
    async (id: string) => {
      const target = customRoads.find((r) => r.id === id);
      if (target?.ownerId && target.ownerId !== currentUser?.uid) {
        showToast('Apenas quem criou esta via pode excluí-la.');
        return;
      }

      setLocalRoads((prev) => prev.filter((r) => r.id !== id));

      if (currentUser) {
        const safeId = sanitizeDocId(id);
        if (sharedRoads.some((r) => r.id === safeId)) {
          const sharedPath = `customRoads/${safeId}`;
          try {
            await deleteDoc(doc(db, 'customRoads', safeId));
          } catch (error) {
            handleFirestoreError(error, OperationType.DELETE, sharedPath);
          }
        }
        if (legacyUserRoads.some((r) => r.id === safeId)) {
          const legacyPath = `users/${currentUser.uid}/customRoads/${safeId}`;
          try {
            await deleteDoc(
              doc(db, 'users', currentUser.uid, 'customRoads', safeId)
            );
          } catch (error) {
            handleFirestoreError(error, OperationType.DELETE, legacyPath);
          }
        }
      }
    },
    [customRoads, sharedRoads, legacyUserRoads, currentUser, showToast]
  );

  const handleFocusCustomRoad = useCallback((road: CustomRoad) => {
    setFollowGps(false);
    const bounds = computeBoundsFromPoints(road.points);
    if (bounds) {
      mapControllerRef.current?.fitBounds(bounds);
    } else {
      mapControllerRef.current?.flyTo(road.center, 16);
    }
  }, []);

  const handleRouteToCustomRoad = useCallback((road: CustomRoad) => {
    const meta = CUSTOM_ROAD_META[road.roadType];
    setDestination({
      id: `custom-${road.id}`,
      placeId: road.id,
      label: road.name,
      address: `${meta.label} · Limite ${road.speedLimitKmh} km/h`,
      coordinates: road.center,
    });
    setDestInfoOpen(false);
    setFollowGps(false);
  }, []);

  const handleUseGpsOrigin = useCallback(() => {
    if (!gps.coordinates) {
      retryGps();
      return;
    }
    setOrigin({
      id: 'gps-current',
      label: 'Minha localização atual (GPS)',
      coordinates: gps.coordinates,
      isCurrentGps: true,
    });
  }, [gps.coordinates, retryGps]);

  const handleSwapEndpoints = useCallback(() => {
    setOrigin(destination);
    setDestination(origin);
  }, [origin, destination]);

  const handleRecenterGps = useCallback(() => {
    if (!gps.coordinates) {
      retryGps();
    }
    const target = activePosition ?? DEFAULT_CENTER;
    setFollowGps(true);
    mapControllerRef.current?.flyTo(
      target,
      isNavigating ? 17.5 : 16,
      viewMode === '3d' ? (isNavigating ? 64 : 56) : 0,
      isNavigating ? activeHeading : 0
    );
  }, [
    gps.coordinates,
    activePosition,
    activeHeading,
    retryGps,
    viewMode,
    isNavigating,
  ]);

  const handleStartNavigation = useCallback(() => {
    if (!selectedRoute) return;
    setIsDrawingRoad(false);
    setIsAddingPlace(false);
    setIsAddingRegion(false);
    setIsAddingBuilding(false);
    setIsDrawingWaterway(false);
    setIsAddingCrosswalk(false);
    setIsAddingToll(false);
    setIsAddingRoundabout(false);
    setIsAddingBridge(false);
    setIsAddingStreetLight(false);
    setCurrentStepIndex(0);
    setSimDistanceMeters(0);
    setIsSimulating(false);
    setIsNavigating(true);
    setFollowGps(true);
    setDestInfoOpen(false);

    const startPoint = gps.coordinates || selectedRoute.fullPath[0];
    if (startPoint) {
      mapControllerRef.current?.flyTo(
        startPoint,
        17.5,
        viewMode === '3d' ? 64 : 0,
        activeHeading
      );
    }
  }, [selectedRoute, viewMode, gps.coordinates, activeHeading]);

  const handleStopNavigation = useCallback(() => {
    setIsNavigating(false);
    setIsSimulating(false);
    setSimDistanceMeters(0);
    setCurrentStepIndex(0);
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (selectedRoute) {
      setFollowGps(false);
      mapControllerRef.current?.flyOverRoute(selectedRoute);
    }
  }, [selectedRoute]);

  const handleSignIn = useCallback(async () => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as {code?: unknown}).code)
          : '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthError(null);
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Permita pop-ups para entrar com sua conta Google.');
      } else {
        setAuthError('Não foi possível conectar sua conta Google.');
      }
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    setAuthError(null);
    try {
      await signOut(auth);
    } catch {
      setAuthError('Erro ao sair da conta Google.');
    }
  }, []);

  const handleSaveDestination = useCallback(
    async (category: 'home' | 'work' | 'favorite') => {
      if (!destination?.coordinates) return;
      const rawLabel =
        category === 'home'
          ? 'Casa'
          : category === 'work'
            ? 'Trabalho'
            : destination.label;
      const safeLabel = (rawLabel.trim() || 'Destino salvo').slice(0, 160);
      const safeAddress = (
        destination.address?.trim() ||
        formatCoordinates(
          destination.coordinates.lat,
          destination.coordinates.lng
        )
      ).slice(0, 320);
      const rawId =
        category === 'home' || category === 'work'
          ? `saved-${category}`
          : destination.id;
      const safeId = sanitizeDocId(rawId);
      const safePlaceId = destination.placeId?.trim().slice(0, 200);

      if (currentUser) {
        const docPath = `users/${currentUser.uid}/savedPlaces/${safeId}`;
        const docRef = doc(
          db,
          'users',
          currentUser.uid,
          'savedPlaces',
          safeId
        );
        const alreadyExists = savedPlaces.some((item) => item.id === safeId);
        try {
          if (alreadyExists) {
            await updateDoc(docRef, {
              label: safeLabel,
              category,
              address: safeAddress,
              lat: destination.coordinates.lat,
              lng: destination.coordinates.lng,
              ...(safePlaceId ? {placeId: safePlaceId} : {}),
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(docRef, {
              ownerId: currentUser.uid,
              label: safeLabel,
              category,
              address: safeAddress,
              lat: destination.coordinates.lat,
              lng: destination.coordinates.lng,
              ...(safePlaceId ? {placeId: safePlaceId} : {}),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (error) {
          handleFirestoreError(
            error,
            alreadyExists ? OperationType.UPDATE : OperationType.CREATE,
            docPath
          );
        }
        return;
      }

      setSavedPlaces((prev) => {
        const filtered =
          category === 'home' || category === 'work'
            ? prev.filter((item) => item.category !== category)
            : prev.filter((item) => item.id !== safeId);
        return [
          {
            id: safeId,
            label: safeLabel,
            category,
            address: safeAddress,
            coordinates: destination.coordinates!,
            ...(safePlaceId ? {placeId: safePlaceId} : {}),
          },
          ...filtered,
        ];
      });
    },
    [destination, currentUser, savedPlaces]
  );

  const handleRemoveSavedPlace = useCallback(
    async (id: string) => {
      if (currentUser) {
        const safeId = sanitizeDocId(id);
        const docPath = `users/${currentUser.uid}/savedPlaces/${safeId}`;
        try {
          await deleteDoc(
            doc(db, 'users', currentUser.uid, 'savedPlaces', safeId)
          );
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, docPath);
        }
        return;
      }
      setSavedPlaces((prev) => prev.filter((item) => item.id !== id));
    },
    [currentUser]
  );

  const handleToggleAddingPlace = useCallback(() => {
    if (isAddingPlace && draftPlaceCategory === 'plaza') {
      setDraftPlaceCategory('restaurant');
      setDraftPlaceLabel('');
      return;
    }
    setIsAddingPlace((prev) => {
      const next = !prev;
      if (next) {
        setIsDrawingRoad(false);
        setEditingRoadId(null);
        setConnectedRoadName(null);
        setIsAddingRegion(false);
        setIsAddingBuilding(false);
        setIsDrawingWaterway(false);
        setIsAddingCrosswalk(false);
        setIsAddingToll(false);
        setIsAddingRoundabout(false);
        setIsAddingBridge(false);
        setIsAddingStreetLight(false);
        setDraftPlaceCoords(
          mapControllerRef.current?.getCenter() ??
            destination?.coordinates ??
            activePosition
        );
        setDraftPlaceLabel('');
        setDraftPlaceCategory('restaurant');
        setFollowGps(false);
      }
      return next;
    });
  }, [isAddingPlace, draftPlaceCategory, destination?.coordinates, activePosition]);

  const handleQuickStartPlaza = useCallback(() => {
    if (isAddingPlace && draftPlaceCategory === 'plaza') {
      setIsAddingPlace(false);
      setDraftPlaceLabel('');
      setDraftPlaceCoords(null);
      return;
    }
    setIsDrawingRoad(false);
    setEditingRoadId(null);
    setConnectedRoadName(null);
    setIsAddingRegion(false);
    setIsAddingBuilding(false);
    setIsDrawingWaterway(false);
    setIsAddingCrosswalk(false);
    setIsAddingToll(false);
    setIsAddingRoundabout(false);
    setIsAddingBridge(false);
    setIsAddingStreetLight(false);
    setDraftPlaceCoords(
      mapControllerRef.current?.getCenter() ??
        destination?.coordinates ??
        activePosition
    );
    setDraftPlaceLabel('');
    setDraftPlaceCategory('plaza');
    setIsAddingPlace(true);
    setFollowGps(false);
  }, [isAddingPlace, draftPlaceCategory, destination?.coordinates, activePosition]);

  const handleOpenAddPlaceAtDestination = useCallback(() => {
    if (!destination?.coordinates) return;
    setIsDrawingRoad(false);
    setEditingRoadId(null);
    setConnectedRoadName(null);
    setIsAddingRegion(false);
    setIsAddingBuilding(false);
    setIsDrawingWaterway(false);
    setIsAddingCrosswalk(false);
    setIsAddingToll(false);
    setIsAddingRoundabout(false);
    setIsAddingBridge(false);
    setIsAddingStreetLight(false);
    setDraftPlaceCoords(destination.coordinates);
    setDraftPlaceLabel('');
    setDraftPlaceCategory('restaurant');
    setIsAddingPlace(true);
  }, [destination?.coordinates]);

  const handleCancelAddPlace = useCallback(() => {
    setIsAddingPlace(false);
    setDraftPlaceLabel('');
    setDraftPlaceCoords(null);
  }, []);

  const handleSaveNewPlace = useCallback(async () => {
    if (!draftPlaceCoords) return;
    const category = draftPlaceCategory;
    const meta = PLACE_CATEGORY_META[category] ?? PLACE_CATEGORY_META.other;
    const safeLat = Math.max(-90, Math.min(90, Number(draftPlaceCoords.lat)));
    const safeLng = Math.max(-180, Math.min(180, Number(draftPlaceCoords.lng)));
    const safeLabel = (draftPlaceLabel.trim() || meta.label).slice(0, 160);
    const safeAddress = `Coordenadas: ${formatCoordinates(
      safeLat,
      safeLng
    )}`.slice(0, 320);

    if (isPublicPlaceCategory(category)) {
      const placeId = sanitizeDocId(`lugar_${Date.now()}`);
      const optimisticPlace: PublicPlaceItem = {
        id: placeId,
        label: safeLabel,
        category,
        address: safeAddress,
        coordinates: {lat: safeLat, lng: safeLng},
        createdAt: Date.now(),
        ...(currentUser
          ? {
              ownerId: currentUser.uid,
              creatorName: getCreatorShortName(currentUser),
              isShared: true,
            }
          : {}),
      };

      if (currentUser) {
        publishedPlaceIdsRef.current.add(placeId);
      }

      setLocalPublicPlaces((prev) => [
        optimisticPlace,
        ...prev.filter((p) => p.id !== placeId),
      ]);

      if (currentUser) {
        try {
          await setDoc(doc(db, 'publicPlaces', placeId), {
            ownerId: currentUser.uid,
            creatorName: getCreatorShortName(currentUser),
            label: safeLabel,
            category,
            address: safeAddress,
            lat: safeLat,
            lng: safeLng,
            isPublic: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          showToast(
            `${meta.emoji} "${safeLabel}" (${meta.label}) publicado para todos`
          );
        } catch (error) {
          publishedPlaceIdsRef.current.delete(placeId);
          console.warn(
            'Firestore save failed, keeping local place visible:',
            error
          );
          showToast(`${meta.emoji} "${safeLabel}" salvo localmente`);
        }
      } else {
        showToast(
          `${meta.emoji} "${safeLabel}" salvo (entre com Google para publicar)`
        );
      }

      setPlaceCategoryFilter('all');
      setIsAddingPlace(false);
      setDraftPlaceLabel('');
      setDraftPlaceCoords(null);
      return;
    }

    const safeId = sanitizeDocId(
      category === 'home' || category === 'work'
        ? `saved-${category}`
        : `lugar_${Date.now()}`
    );

    if (currentUser) {
      const docPath = `users/${currentUser.uid}/savedPlaces/${safeId}`;
      const docRef = doc(
        db,
        'users',
        currentUser.uid,
        'savedPlaces',
        safeId
      );
      const alreadyExists = savedPlaces.some((item) => item.id === safeId);
      try {
        if (alreadyExists) {
          await updateDoc(docRef, {
            label: safeLabel,
            category,
            address: safeAddress,
            lat: safeLat,
            lng: safeLng,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(docRef, {
            ownerId: currentUser.uid,
            label: safeLabel,
            category,
            address: safeAddress,
            lat: safeLat,
            lng: safeLng,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(
          error,
          alreadyExists ? OperationType.UPDATE : OperationType.CREATE,
          docPath
        );
        return;
      }
    } else {
      setSavedPlaces((prev) => {
        const filtered =
          category === 'home' || category === 'work'
            ? prev.filter((item) => item.category !== category)
            : prev.filter((item) => item.id !== safeId);
        return [
          {
            id: safeId,
            label: safeLabel,
            category,
            address: safeAddress,
            coordinates: {lat: safeLat, lng: safeLng},
          },
          ...filtered,
        ];
      });
    }

    setIsAddingPlace(false);
    setDraftPlaceLabel('');
    setDraftPlaceCoords(null);
    showToast(`Lugar privado "${safeLabel}" salvo`);
  }, [
    draftPlaceCoords,
    draftPlaceCategory,
    draftPlaceLabel,
    currentUser,
    savedPlaces,
    showToast,
  ]);

  const handleDeletePublicPlace = useCallback(
    async (id: string) => {
      const target = publicPlaces.find((p) => p.id === id);
      if (target?.ownerId && target.ownerId !== currentUser?.uid) {
        showToast('Apenas quem adicionou este lugar pode excluí-lo.');
        return;
      }
      setLocalPublicPlaces((prev) => prev.filter((p) => p.id !== id));

      if (currentUser) {
        const safeId = sanitizeDocId(id);
        if (sharedPlaces.some((p) => p.id === safeId)) {
          const docPath = `publicPlaces/${safeId}`;
          try {
            await deleteDoc(doc(db, 'publicPlaces', safeId));
          } catch (error) {
            handleFirestoreError(error, OperationType.DELETE, docPath);
          }
        }
      }
    },
    [publicPlaces, sharedPlaces, currentUser, showToast]
  );

  const handleRouteToPublicPlace = useCallback(
    (place: PublicPlaceItem) => {
      const meta =
        PLACE_CATEGORY_META[place.category] ?? PLACE_CATEGORY_META.other;
      if (!origin?.coordinates && gps.coordinates) {
        setOrigin({
          id: 'gps-current',
          label: 'Minha localização atual (GPS)',
          coordinates: gps.coordinates,
          isCurrentGps: true,
        });
      }
      setDestination({
        id: `public-${place.id}`,
        placeId: place.id,
        label: place.label,
        address: `${meta.label} · ${place.address}`,
        coordinates: place.coordinates,
      });
      setDestInfoOpen(false);
      setFollowGps(false);
    },
    [origin?.coordinates, gps.coordinates]
  );

  const handleFocusPublicPlace = useCallback((place: PublicPlaceItem) => {
    setFollowGps(false);
    mapControllerRef.current?.flyTo(place.coordinates, 17);
  }, []);

  const handleFocusAllPublicPlaces = useCallback(() => {
    const targetList =
      placeCategoryFilter === 'all'
        ? publicPlaces
        : publicPlaces.filter((p) => p.category === placeCategoryFilter);
    const pts = (targetList.length > 0 ? targetList : publicPlaces).map(
      (p) => p.coordinates
    );
    if (pts.length === 0) return;
    if (pts.length === 1) {
      setFollowGps(false);
      mapControllerRef.current?.flyTo(pts[0], 16.5);
      return;
    }
    const bounds = computeBoundsFromPoints(pts);
    if (bounds) {
      setFollowGps(false);
      mapControllerRef.current?.fitBounds(bounds);
    }
  }, [publicPlaces, placeCategoryFilter]);

  const handleStartAddRegion = useCallback(
    (type: MapRegionType) => {
      setIsDrawingRoad(false);
      setEditingRoadId(null);
      setConnectedRoadName(null);
      setIsAddingPlace(false);
      setIsAddingBuilding(false);
      setIsDrawingWaterway(false);
      setIsAddingCrosswalk(false);
      setIsAddingToll(false);
      setIsAddingRoundabout(false);
      setDraftRegionType(type);
      setDraftRegionRadiusMeters(MAP_REGION_META[type].defaultRadiusMeters);
      setDraftRegionName('');
      const seedCoords =
        mapControllerRef.current?.getCenter() ??
        destination?.coordinates ??
        activePosition;
      setDraftRegionCoords(seedCoords);
      setIsAddingRegion(true);
      setFollowGps(false);
    },
    [destination?.coordinates, activePosition]
  );

  const handleChangeDraftRegionType = useCallback((type: MapRegionType) => {
    setDraftRegionType(type);
    setDraftRegionRadiusMeters(MAP_REGION_META[type].defaultRadiusMeters);
  }, []);

  const handleCancelAddRegion = useCallback(() => {
    setIsAddingRegion(false);
    setDraftRegionName('');
    setDraftRegionCoords(null);
  }, []);

  const handleSaveNewRegion = useCallback(async () => {
    if (!draftRegionCoords) return;
    const trimmedName = draftRegionName.trim();
    if (!trimmedName) {
      showToast('Digite o nome do bairro, cidade, estado ou país.');
      return;
    }

    const regionType = normalizeMapRegionType(draftRegionType);
    const meta = MAP_REGION_META[regionType];
    const safeName = trimmedName.slice(0, 160);
    const safeLat = Math.max(-90, Math.min(90, Number(draftRegionCoords.lat)));
    const safeLng = Math.max(-180, Math.min(180, Number(draftRegionCoords.lng)));
    const rawRadius = Number(draftRegionRadiusMeters);
    const safeRadius = Number.isFinite(rawRadius)
      ? Math.max(50, Math.min(2500000, Math.round(rawRadius)))
      : meta.defaultRadiusMeters;

    const regionId = sanitizeDocId(`reg_${Date.now()}`);
    const optimisticRegion: MapRegionItem = {
      id: regionId,
      name: safeName,
      regionType,
      coordinates: {lat: safeLat, lng: safeLng},
      radiusMeters: safeRadius,
      createdAt: Date.now(),
      ...(currentUser
        ? {
            ownerId: currentUser.uid,
            creatorName: getCreatorShortName(currentUser),
            isShared: true,
          }
        : {}),
    };

    if (currentUser) {
      publishedRegionIdsRef.current.add(regionId);
    }

    setLocalMapRegions((prev) => [
      optimisticRegion,
      ...prev.filter((r) => r.id !== regionId),
    ]);

    if (currentUser) {
      try {
        await setDoc(doc(db, 'mapRegions', regionId), {
          ownerId: currentUser.uid,
          creatorName: getCreatorShortName(currentUser),
          name: safeName,
          regionType,
          lat: safeLat,
          lng: safeLng,
          radiusMeters: safeRadius,
          isPublic: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast(
          `${meta.emoji} ${meta.label} "${safeName}" salvo no mapa para todos`
        );
      } catch (error) {
        publishedRegionIdsRef.current.delete(regionId);
        console.warn(
          'Firestore save failed, keeping local map region visible:',
          error
        );
        showToast(`${meta.emoji} ${meta.label} "${safeName}" salvo localmente`);
      }
    } else {
      showToast(
        `${meta.emoji} ${meta.label} "${safeName}" salvo (entre com Google para publicar)`
      );
    }

    setRegionTypeFilter('all');
    setIsAddingRegion(false);
    setDraftRegionName('');
    setDraftRegionCoords(null);
  }, [
    draftRegionCoords,
    draftRegionName,
    draftRegionType,
    draftRegionRadiusMeters,
    currentUser,
    showToast,
  ]);

  const handleDeleteMapRegion = useCallback(
    async (id: string) => {
      const target = mapRegions.find((r) => r.id === id);
      if (target?.ownerId && target.ownerId !== currentUser?.uid) {
        showToast('Apenas quem marcou esta região pode excluí-la.');
        return;
      }
      setLocalMapRegions((prev) => prev.filter((r) => r.id !== id));

      if (currentUser) {
        const safeId = sanitizeDocId(id);
        if (sharedRegions.some((r) => r.id === safeId)) {
          const docPath = `mapRegions/${safeId}`;
          try {
            await deleteDoc(doc(db, 'mapRegions', safeId));
          } catch (error) {
            handleFirestoreError(error, OperationType.DELETE, docPath);
          }
        }
      }
    },
    [mapRegions, sharedRegions, currentUser, showToast]
  );

  const handleFocusMapRegion = useCallback((region: MapRegionItem) => {
    const meta =
      MAP_REGION_META[region.regionType] ?? MAP_REGION_META.neighborhood;
    setFollowGps(false);
    mapControllerRef.current?.flyTo(region.coordinates, meta.focusZoom);
  }, []);

  const handleRouteToMapRegion = useCallback(
    (region: MapRegionItem) => {
      const meta =
        MAP_REGION_META[region.regionType] ?? MAP_REGION_META.neighborhood;
      if (!origin?.coordinates && gps.coordinates) {
        setOrigin({
          id: 'gps-current',
          label: 'Minha localização atual (GPS)',
          coordinates: gps.coordinates,
          isCurrentGps: true,
        });
      }
      setDestination({
        id: `region-${region.id}`,
        placeId: region.id,
        label: region.name,
        address: `${meta.label} · ${region.name}`,
        coordinates: region.coordinates,
      });
      setDestInfoOpen(false);
      setFollowGps(false);
    },
    [origin?.coordinates, gps.coordinates]
  );

  // 3D Building builder & copy/paste handlers
  const handleToggleAddingBuilding = useCallback(() => {
    if (isAddingBuilding && isPastingBuilding) {
      setIsPastingBuilding(false);
      return;
    }
    setIsPastingBuilding(false);
    setIsAddingBuilding((prev) => {
      const next = !prev;
      if (next) {
        setIsDrawingRoad(false);
        setEditingRoadId(null);
        setConnectedRoadName(null);
        setIsAddingPlace(false);
        setIsAddingRegion(false);
        setIsDrawingWaterway(false);
        setIsAddingCrosswalk(false);
        setIsAddingToll(false);
        setIsAddingRoundabout(false);
        setIsAddingBridge(false);
        setIsAddingStreetLight(false);
        setDraftBuildingCoords(
          mapControllerRef.current?.getCenter() ??
            destination?.coordinates ??
            activePosition
        );
        setFollowGps(false);
        if (webglSupported) {
          setViewMode('3d');
        }
      }
      return next;
    });
  }, [
    isAddingBuilding,
    isPastingBuilding,
    destination?.coordinates,
    activePosition,
    webglSupported,
  ]);

  const handleCopyMapBuilding = useCallback(
    (building: MapBuildingItem) => {
      setCopiedBuilding({
        name: building.name,
        buildingType: building.buildingType,
        widthMeters: building.widthMeters,
        depthMeters: building.depthMeters,
        heightMeters: building.heightMeters,
        rotationDeg: building.rotationDeg,
        color: building.color,
      });
      showToast(
        `📋 "${building.name}" (${building.heightMeters}m) copiado! Clique em Colar 3D e toque no mapa.`
      );
    },
    [showToast]
  );

  const handleCopyCurrentDraftBuilding = useCallback(() => {
    const buildingType = normalizeBuildingStyleType(draftBuildingType);
    const meta = BUILDING_STYLE_META[buildingType];
    const safeName = (draftBuildingName.trim() || meta.label).slice(0, 160);
    setCopiedBuilding({
      name: safeName,
      buildingType,
      widthMeters: draftBuildingWidthMeters,
      depthMeters: draftBuildingDepthMeters,
      heightMeters: draftBuildingHeightMeters,
      rotationDeg: draftBuildingRotationDeg,
      color: normalizeHexColor(draftBuildingColor, meta.defaultColor),
    });
    showToast(`📋 Modelo "${safeName}" (${draftBuildingHeightMeters}m) copiado!`);
  }, [
    draftBuildingType,
    draftBuildingName,
    draftBuildingWidthMeters,
    draftBuildingDepthMeters,
    draftBuildingHeightMeters,
    draftBuildingRotationDeg,
    draftBuildingColor,
    showToast,
  ]);

  const handleStartPasteBuilding = useCallback(() => {
    if (!copiedBuilding) {
      showToast('Copie um edifício 3D primeiro para colar.');
      return;
    }
    if (isAddingBuilding && isPastingBuilding) {
      setIsAddingBuilding(false);
      setIsPastingBuilding(false);
      setDraftBuildingCoords(null);
      return;
    }
    setIsDrawingRoad(false);
    setEditingRoadId(null);
    setConnectedRoadName(null);
    setIsAddingPlace(false);
    setIsAddingRegion(false);
    setIsDrawingWaterway(false);
    setIsAddingCrosswalk(false);
    setIsAddingToll(false);
    setIsAddingRoundabout(false);
    setIsAddingBridge(false);
    setIsAddingStreetLight(false);
    setDraftBuildingType(copiedBuilding.buildingType);
    setDraftBuildingName(copiedBuilding.name);
    setDraftBuildingWidthMeters(copiedBuilding.widthMeters);
    setDraftBuildingDepthMeters(copiedBuilding.depthMeters);
    setDraftBuildingHeightMeters(copiedBuilding.heightMeters);
    setDraftBuildingRotationDeg(copiedBuilding.rotationDeg);
    setDraftBuildingColor(copiedBuilding.color);
    setDraftBuildingCoords(
      mapControllerRef.current?.getCenter() ??
        destination?.coordinates ??
        activePosition
    );
    setIsPastingBuilding(true);
    setIsAddingBuilding(true);
    setFollowGps(false);
    if (webglSupported) {
      setViewMode('3d');
    }
  }, [
    copiedBuilding,
    isAddingBuilding,
    isPastingBuilding,
    destination?.coordinates,
    activePosition,
    webglSupported,
    showToast,
  ]);

  const handleClearCopiedBuilding = useCallback(() => {
    setCopiedBuilding(null);
    setIsPastingBuilding(false);
  }, []);

  const handleChangeDraftBuildingType = useCallback(
    (type: BuildingStyleType) => {
      const meta = BUILDING_STYLE_META[type] ?? BUILDING_STYLE_META.commercial;
      setDraftBuildingType(type);
      setDraftBuildingWidthMeters(meta.defaultWidthMeters);
      setDraftBuildingDepthMeters(meta.defaultDepthMeters);
      setDraftBuildingHeightMeters(meta.defaultHeightMeters);
      setDraftBuildingColor(meta.defaultColor);
    },
    []
  );

  const handleCancelAddBuilding = useCallback(() => {
    setIsAddingBuilding(false);
    setIsPastingBuilding(false);
    setDraftBuildingName('');
    setDraftBuildingCoords(null);
  }, []);

  const handleSaveNewBuilding = useCallback(async () => {
    if (!draftBuildingCoords) return;
    const buildingType = normalizeBuildingStyleType(draftBuildingType);
    const meta = BUILDING_STYLE_META[buildingType];
    const safeName = (draftBuildingName.trim() || meta.label).slice(0, 160);
    const safeLat = Number.isFinite(Number(draftBuildingCoords.lat))
      ? Math.max(-90, Math.min(90, Number(draftBuildingCoords.lat)))
      : DEFAULT_CENTER.lat;
    const safeLng = Number.isFinite(Number(draftBuildingCoords.lng))
      ? Math.max(-180, Math.min(180, Number(draftBuildingCoords.lng)))
      : DEFAULT_CENTER.lng;
    const safeWidth = Number.isFinite(Number(draftBuildingWidthMeters))
      ? Math.max(8, Math.min(300, Math.round(Number(draftBuildingWidthMeters))))
      : meta.defaultWidthMeters;
    const safeDepth = Number.isFinite(Number(draftBuildingDepthMeters))
      ? Math.max(8, Math.min(300, Math.round(Number(draftBuildingDepthMeters))))
      : meta.defaultDepthMeters;
    const safeHeight = Number.isFinite(Number(draftBuildingHeightMeters))
      ? Math.max(
          4,
          Math.min(400, Math.round(Number(draftBuildingHeightMeters)))
        )
      : meta.defaultHeightMeters;
    const safeRotation = Number.isFinite(Number(draftBuildingRotationDeg))
      ? ((Math.round(Number(draftBuildingRotationDeg)) % 360) + 360) % 360
      : 0;
    const safeColor = normalizeHexColor(draftBuildingColor, meta.defaultColor);

    const buildingId = sanitizeDocId(`edif_${Date.now()}`);
    const optimisticBuilding: MapBuildingItem = {
      id: buildingId,
      name: safeName,
      buildingType,
      coordinates: {lat: safeLat, lng: safeLng},
      widthMeters: safeWidth,
      depthMeters: safeDepth,
      heightMeters: safeHeight,
      rotationDeg: safeRotation,
      color: safeColor,
      createdAt: Date.now(),
      ...(currentUser
        ? {
            ownerId: currentUser.uid,
            creatorName: getCreatorShortName(currentUser),
            isShared: true,
          }
        : {}),
    };

    if (currentUser) {
      publishedBuildingIdsRef.current.add(buildingId);
    }

    setLocalMapBuildings((prev) => [
      optimisticBuilding,
      ...prev.filter((b) => b.id !== buildingId),
    ]);

    if (currentUser) {
      try {
        await setDoc(doc(db, 'mapBuildings', buildingId), {
          ownerId: currentUser.uid,
          creatorName: getCreatorShortName(currentUser),
          name: safeName,
          buildingType,
          lat: safeLat,
          lng: safeLng,
          widthMeters: safeWidth,
          depthMeters: safeDepth,
          heightMeters: safeHeight,
          rotationDeg: safeRotation,
          color: safeColor,
          isPublic: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast(
          `${meta.emoji} Edifício 3D "${safeName}" (${safeHeight}m) salvo no mapa`
        );
      } catch (error) {
        publishedBuildingIdsRef.current.delete(buildingId);
        console.warn(
          'Firestore save failed, keeping local 3D building visible:',
          error
        );
        showToast(`${meta.emoji} Edifício 3D "${safeName}" salvo localmente`);
      }
    } else {
      showToast(
        `${meta.emoji} Edifício 3D "${safeName}" salvo (entre com Google para publicar)`
      );
    }

    setIsAddingBuilding(false);
    setIsPastingBuilding(false);
    setDraftBuildingName('');
    setDraftBuildingCoords(null);
    if (webglSupported) {
      setViewMode('3d');
    }
    mapControllerRef.current?.flyTo({lat: safeLat, lng: safeLng}, 17.5, 60);
  }, [
    draftBuildingCoords,
    draftBuildingType,
    draftBuildingName,
    draftBuildingWidthMeters,
    draftBuildingDepthMeters,
    draftBuildingHeightMeters,
    draftBuildingRotationDeg,
    draftBuildingColor,
    currentUser,
    webglSupported,
    showToast,
  ]);

  const handleDeleteMapBuilding = useCallback(
    async (id: string) => {
      const target = mapBuildings.find((b) => b.id === id);
      if (target?.ownerId && target.ownerId !== currentUser?.uid) {
        showToast('Apenas quem adicionou este edifício 3D pode excluí-lo.');
        return;
      }
      setLocalMapBuildings((prev) => prev.filter((b) => b.id !== id));

      if (currentUser) {
        const safeId = sanitizeDocId(id);
        if (sharedBuildings.some((b) => b.id === safeId)) {
          const docPath = `mapBuildings/${safeId}`;
          try {
            await deleteDoc(doc(db, 'mapBuildings', safeId));
          } catch (error) {
            handleFirestoreError(error, OperationType.DELETE, docPath);
          }
        }
      }
    },
    [mapBuildings, sharedBuildings, currentUser, showToast]
  );

  const handleFocusMapBuilding = useCallback(
    (building: MapBuildingItem) => {
      setFollowGps(false);
      if (webglSupported) {
        setViewMode('3d');
      }
      mapControllerRef.current?.flyTo(building.coordinates, 17.5, 60);
    },
    [webglSupported]
  );

  const handleRouteToMapBuilding = useCallback(
    (building: MapBuildingItem) => {
      const meta =
        BUILDING_STYLE_META[building.buildingType] ??
        BUILDING_STYLE_META.commercial;
      if (!origin?.coordinates && gps.coordinates) {
        setOrigin({
          id: 'gps-current',
          label: 'Minha localização atual (GPS)',
          coordinates: gps.coordinates,
          isCurrentGps: true,
        });
      }
      setDestination({
        id: `building-${building.id}`,
        placeId: building.id,
        label: building.name,
        address: `Edifício 3D · ${meta.label} (${building.heightMeters}m)`,
        coordinates: building.coordinates,
      });
      setDestInfoOpen(false);
      setFollowGps(false);
    },
    [origin?.coordinates, gps.coordinates]
  );

  // Waterways (Rios, Lagos e Córregos) handlers
  const handleStartAddWaterway = useCallback((type: WaterwayType) => {
    const safeType = normalizeWaterwayType(type);
    setIsDrawingRoad(false);
    setEditingRoadId(null);
    setConnectedRoadName(null);
    setIsAddingPlace(false);
    setIsAddingRegion(false);
    setIsAddingBuilding(false);
    setIsPastingBuilding(false);
    setIsAddingCrosswalk(false);
    setIsAddingToll(false);
    setIsAddingRoundabout(false);
    setIsAddingBridge(false);
    setIsAddingStreetLight(false);
    setDraftWaterType(safeType);
    setDraftWaterWidthMeters(WATERWAY_META[safeType].defaultWidthMeters);
    setDraftWaterName('');
    setDraftWaterPoints([]);
    setIsDrawingWaterway(true);
    setFollowGps(false);
  }, []);

  const handleChangeDraftWaterType = useCallback((type: WaterwayType) => {
    const safeType = normalizeWaterwayType(type);
    setDraftWaterType(safeType);
    setDraftWaterWidthMeters(WATERWAY_META[safeType].defaultWidthMeters);
  }, []);

  const handleAddWaterwayPoint = useCallback((coords: Coordinates) => {
    setDraftWaterPoints((prev) => [...prev, coords]);
  }, []);

  const handleUpdateWaterwayPoint = useCallback(
    (index: number, coords: Coordinates) => {
      setDraftWaterPoints((prev) =>
        prev.map((pt, idx) => (idx === index ? coords : pt))
      );
    },
    []
  );

  const handleRemoveWaterwayPoint = useCallback((index: number) => {
    setDraftWaterPoints((prev) => prev.filter((_, idx) => idx !== index));
  }, []);

  const handleAddWaterwayPointAtGps = useCallback(() => {
    const pos = gps.coordinates ?? activePosition;
    setDraftWaterPoints((prev) => [...prev, pos]);
  }, [gps.coordinates, activePosition]);

  const handleUndoWaterwayPoint = useCallback(() => {
    setDraftWaterPoints((prev) => prev.slice(0, -1));
  }, []);

  const handleClearDraftWaterway = useCallback(() => {
    setDraftWaterPoints([]);
  }, []);

  const handleCancelAddWaterway = useCallback(() => {
    setIsDrawingWaterway(false);
    setDraftWaterName('');
    setDraftWaterPoints([]);
  }, []);

  const handleSaveNewWaterway = useCallback(async () => {
    const waterType = normalizeWaterwayType(draftWaterType);
    const meta = WATERWAY_META[waterType];
    const minPts = waterType === 'lake' ? 1 : 2;
    if (draftWaterPoints.length < minPts) {
      showToast(
        waterType === 'lake'
          ? 'Clique em pelo menos 1 ponto no mapa para posicionar o lago.'
          : `Clique em pelo menos 2 pontos no mapa para traçar o ${meta.label.toLowerCase()}.`
      );
      return;
    }

    const safeName = (draftWaterName.trim() || meta.label).slice(0, 160);
    const rawWidth = Number(draftWaterWidthMeters);
    const safeWidth = Number.isFinite(rawWidth)
      ? Math.max(
          meta.minWidthMeters,
          Math.min(meta.maxWidthMeters, Math.round(rawWidth))
        )
      : meta.defaultWidthMeters;
    const center = computePolylineCenter(draftWaterPoints);
    const encodedPoints = encodeRoadPointsForFirestore(draftWaterPoints);

    const waterId = sanitizeDocId(`agua_${Date.now()}`);
    const optimisticWaterway: MapWaterwayItem = {
      id: waterId,
      name: safeName,
      waterType,
      widthMeters: safeWidth,
      points: draftWaterPoints,
      center,
      createdAt: Date.now(),
      ...(currentUser
        ? {
            ownerId: currentUser.uid,
            creatorName: getCreatorShortName(currentUser),
            isShared: true,
          }
        : {}),
    };

    if (currentUser) {
      publishedWaterwayIdsRef.current.add(waterId);
    }

    setLocalMapWaterways((prev) => [
      optimisticWaterway,
      ...prev.filter((w) => w.id !== waterId),
    ]);

    if (currentUser) {
      try {
        await setDoc(doc(db, 'mapWaterways', waterId), {
          ownerId: currentUser.uid,
          creatorName: getCreatorShortName(currentUser),
          name: safeName,
          waterType,
          widthMeters: safeWidth,
          centerLat: center.lat,
          centerLng: center.lng,
          pointsJson: encodedPoints,
          isPublic: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast(
          `${meta.emoji} ${meta.label} "${safeName}" publicado no mapa para todos`
        );
      } catch (error) {
        publishedWaterwayIdsRef.current.delete(waterId);
        console.warn(
          'Firestore save failed, keeping local waterway visible:',
          error
        );
        showToast(`${meta.emoji} ${meta.label} "${safeName}" salvo localmente`);
      }
    } else {
      showToast(
        `${meta.emoji} ${meta.label} "${safeName}" salvo (entre com Google para publicar)`
      );
    }

    setIsDrawingWaterway(false);
    setDraftWaterName('');
    setDraftWaterPoints([]);
    setFollowGps(false);
  }, [
    draftWaterType,
    draftWaterName,
    draftWaterWidthMeters,
    draftWaterPoints,
    currentUser,
    showToast,
  ]);

  const handleDeleteMapWaterway = useCallback(
    async (id: string) => {
      const target = mapWaterways.find((w) => w.id === id);
      if (target?.ownerId && target.ownerId !== currentUser?.uid) {
        showToast('Apenas quem adicionou este curso d\'água pode excluí-lo.');
        return;
      }
      setLocalMapWaterways((prev) => prev.filter((w) => w.id !== id));

      if (currentUser) {
        const safeId = sanitizeDocId(id);
        if (sharedWaterways.some((w) => w.id === safeId)) {
          const docPath = `mapWaterways/${safeId}`;
          try {
            await deleteDoc(doc(db, 'mapWaterways', safeId));
          } catch (error) {
            handleFirestoreError(error, OperationType.DELETE, docPath);
          }
        }
      }
    },
    [mapWaterways, sharedWaterways, currentUser, showToast]
  );

  const handleFocusMapWaterway = useCallback((waterway: MapWaterwayItem) => {
    setFollowGps(false);
    if (waterway.points.length >= 2) {
      const bounds = computeBoundsFromPoints(waterway.points);
      if (bounds) {
        mapControllerRef.current?.fitBounds(bounds);
        return;
      }
    }
    mapControllerRef.current?.flyTo(waterway.center, 15.5);
  }, []);

  const handleRouteToMapWaterway = useCallback(
    (waterway: MapWaterwayItem) => {
      const meta = WATERWAY_META[waterway.waterType] ?? WATERWAY_META.river;
      if (!origin?.coordinates && gps.coordinates) {
        setOrigin({
          id: 'gps-current',
          label: 'Minha localização atual (GPS)',
          coordinates: gps.coordinates,
          isCurrentGps: true,
        });
      }
      setDestination({
        id: `waterway-${waterway.id}`,
        placeId: waterway.id,
        label: waterway.name,
        address: `${meta.label} · ${waterway.widthMeters} m`,
        coordinates: waterway.center,
      });
      setDestInfoOpen(false);
      setFollowGps(false);
    },
    [origin?.coordinates, gps.coordinates]
  );

  // Pedestrian Crosswalks ("Faixa de Pedestres") handlers
  const handlePickCrosswalkCoords = useCallback(
    (coords: Coordinates) => {
      const {snapped, bearingDeg, widthMeters, road} =
        snapPointAndBearingToCustomRoads(coords, customRoads, 42);
      setDraftCrosswalkCoords(snapped);
      if (road) {
        setDraftCrosswalkBearingDeg(bearingDeg);
        setDraftCrosswalkWidthMeters(widthMeters);
        setDraftCrosswalkName((prev) =>
          prev.trim() ? prev : `Faixa · ${road.name}`
        );
      }
    },
    [customRoads]
  );

  const handleToggleAddingCrosswalk = useCallback(() => {
    setIsAddingCrosswalk((prev) => {
      const next = !prev;
      if (next) {
        setIsDrawingRoad(false);
        setEditingRoadId(null);
        setConnectedRoadName(null);
        setIsAddingPlace(false);
        setIsAddingRegion(false);
        setIsAddingBuilding(false);
        setIsPastingBuilding(false);
        setIsDrawingWaterway(false);
        setIsAddingToll(false);
        setIsAddingRoundabout(false);
        setIsAddingBridge(false);
        setIsAddingStreetLight(false);
        const seed =
          mapControllerRef.current?.getCenter() ??
          destination?.coordinates ??
          activePosition;
        const {snapped, bearingDeg, widthMeters, road} =
          snapPointAndBearingToCustomRoads(seed, customRoads, 42);
        setDraftCrosswalkCoords(snapped);
        setDraftCrosswalkBearingDeg(bearingDeg);
        setDraftCrosswalkWidthMeters(widthMeters);
        setDraftCrosswalkName(road ? `Faixa · ${road.name}` : '');
        setFollowGps(false);
      }
      return next;
    });
  }, [customRoads, destination?.coordinates, activePosition]);

  const handleCancelAddCrosswalk = useCallback(() => {
    setIsAddingCrosswalk(false);
    setDraftCrosswalkCoords(null);
    setDraftCrosswalkName('');
  }, []);

  const handleSaveNewCrosswalk = useCallback(async () => {
    if (!draftCrosswalkCoords) return;
    const safeName = (
      draftCrosswalkName.trim() || 'Faixa de Pedestres'
    ).slice(0, 160);
    const safeLat = Math.max(
      -90,
      Math.min(90, Number(draftCrosswalkCoords.lat))
    );
    const safeLng = Math.max(
      -180,
      Math.min(180, Number(draftCrosswalkCoords.lng))
    );
    const safeBearing = Number.isFinite(Number(draftCrosswalkBearingDeg))
      ? ((Math.round(Number(draftCrosswalkBearingDeg)) % 360) + 360) % 360
      : 0;
    const safeWidth = Number.isFinite(Number(draftCrosswalkWidthMeters))
      ? Math.max(4, Math.min(40, Math.round(Number(draftCrosswalkWidthMeters))))
      : 11;

    const cwId = sanitizeDocId(`faixa_${Date.now()}`);
    const optimisticCw: MapCrosswalkItem = {
      id: cwId,
      name: safeName,
      coordinates: {lat: safeLat, lng: safeLng},
      bearingDeg: safeBearing,
      widthMeters: safeWidth,
      createdAt: Date.now(),
      ...(currentUser
        ? {
            ownerId: currentUser.uid,
            creatorName: getCreatorShortName(currentUser),
            isShared: true,
          }
        : {}),
    };

    if (currentUser) {
      publishedCrosswalkIdsRef.current.add(cwId);
    }

    setLocalMapCrosswalks((prev) => [
      optimisticCw,
      ...prev.filter((c) => c.id !== cwId),
    ]);

    if (currentUser) {
      try {
        await setDoc(doc(db, 'mapCrosswalks', cwId), {
          ownerId: currentUser.uid,
          creatorName: getCreatorShortName(currentUser),
          name: safeName,
          lat: safeLat,
          lng: safeLng,
          bearingDeg: safeBearing,
          widthMeters: safeWidth,
          isPublic: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast(`🚸 "${safeName}" publicada no mapa para todos`);
      } catch (error) {
        publishedCrosswalkIdsRef.current.delete(cwId);
        console.warn(
          'Firestore save failed, keeping local crosswalk visible:',
          error
        );
        showToast(`🚸 "${safeName}" salva localmente`);
      }
    } else {
      showToast(
        `🚸 "${safeName}" salva (entre com Google para publicar)`
      );
    }

    setIsAddingCrosswalk(false);
    setDraftCrosswalkName('');
    setDraftCrosswalkCoords(null);
  }, [
    draftCrosswalkCoords,
    draftCrosswalkName,
    draftCrosswalkBearingDeg,
    draftCrosswalkWidthMeters,
    currentUser,
    showToast,
  ]);

  const handleRotateMapCrosswalk = useCallback(
    async (cw: MapCrosswalkItem) => {
      if (cw.ownerId && cw.ownerId !== currentUser?.uid) {
        showToast('Apenas quem adicionou esta faixa pode girá-la.');
        return;
      }
      const nextBearing = (Math.round(cw.bearingDeg) + 15) % 360;
      const safeId = sanitizeDocId(cw.id);

      setLocalMapCrosswalks((prev) => {
        const exists = prev.some((c) => c.id === cw.id || c.id === safeId);
        if (exists) {
          return prev.map((c) =>
            c.id === cw.id || c.id === safeId
              ? {...c, bearingDeg: nextBearing}
              : c
          );
        }
        return [{...cw, bearingDeg: nextBearing}, ...prev];
      });

      if (currentUser && sharedCrosswalks.some((c) => c.id === safeId)) {
        try {
          await updateDoc(doc(db, 'mapCrosswalks', safeId), {
            bearingDeg: nextBearing,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(
            error,
            OperationType.UPDATE,
            `mapCrosswalks/${safeId}`
          );
        }
      }
      showToast(`🚸 "${cw.name}" girada para ${nextBearing}°`);
    },
    [currentUser, sharedCrosswalks, showToast]
  );

  const handleDeleteMapCrosswalk = useCallback(
    async (id: string) => {
      const target = mapCrosswalks.find((c) => c.id === id);
      if (target?.ownerId && target.ownerId !== currentUser?.uid) {
        showToast('Apenas quem adicionou esta faixa pode excluí-la.');
        return;
      }
      setLocalMapCrosswalks((prev) => prev.filter((c) => c.id !== id));

      if (currentUser) {
        const safeId = sanitizeDocId(id);
        if (sharedCrosswalks.some((c) => c.id === safeId)) {
          const docPath = `mapCrosswalks/${safeId}`;
          try {
            await deleteDoc(doc(db, 'mapCrosswalks', safeId));
          } catch (error) {
            handleFirestoreError(error, OperationType.DELETE, docPath);
          }
        }
      }
    },
    [mapCrosswalks, sharedCrosswalks, currentUser, showToast]
  );

  const handleFocusMapCrosswalk = useCallback((cw: MapCrosswalkItem) => {
    setFollowGps(false);
    mapControllerRef.current?.flyTo(cw.coordinates, 18);
  }, []);

  const handleRouteToMapCrosswalk = useCallback(
    (cw: MapCrosswalkItem) => {
      if (!origin?.coordinates && gps.coordinates) {
        setOrigin({
          id: 'gps-current',
          label: 'Minha localização atual (GPS)',
          coordinates: gps.coordinates,
          isCurrentGps: true,
        });
      }
      setDestination({
        id: `crosswalk-${cw.id}`,
        placeId: cw.id,
        label: cw.name,
        address: `Faixa de Pedestres · ${Math.round(cw.widthMeters)} m`,
        coordinates: cw.coordinates,
      });
      setDestInfoOpen(false);
      setFollowGps(false);
    },
    [origin?.coordinates, gps.coordinates]
  );

  // Toll Plazas ("Pedágios 3D") handlers
  const handlePickTollCoords = useCallback(
    (coords: Coordinates) => {
      const {snapped, bearingDeg, widthMeters, road} =
        snapPointAndBearingToCustomRoads(coords, customRoads, 56);
      setDraftTollCoords(snapped);
      if (road) {
        setDraftTollBearingDeg(bearingDeg);
        const suggestedLanes =
          road.roadType === 'rodovia' || road.roadType === 'rodoanel'
            ? 6
            : road.roadType === 'avenida'
              ? 4
              : 3;
        setDraftTollLanesCount(suggestedLanes);
        setDraftTollWidthMeters(
          Math.max(18, Math.min(48, Math.max(widthMeters * 2, suggestedLanes * 6)))
        );
        setDraftTollName((prev) =>
          prev.trim() ? prev : `Pedágio · ${road.name}`
        );
      }
    },
    [customRoads]
  );

  const handleToggleAddingToll = useCallback(() => {
    setIsAddingToll((prev) => {
      const next = !prev;
      if (next) {
        setIsDrawingRoad(false);
        setEditingRoadId(null);
        setConnectedRoadName(null);
        setIsAddingPlace(false);
        setIsAddingRegion(false);
        setIsAddingBuilding(false);
        setIsPastingBuilding(false);
        setIsDrawingWaterway(false);
        setIsAddingCrosswalk(false);
        setIsAddingRoundabout(false);
        const seed =
          mapControllerRef.current?.getCenter() ??
          destination?.coordinates ??
          activePosition;
        const {snapped, bearingDeg, widthMeters, road} =
          snapPointAndBearingToCustomRoads(seed, customRoads, 56);
        setDraftTollCoords(snapped);
        setDraftTollBearingDeg(bearingDeg);
        const suggestedLanes =
          road?.roadType === 'rodovia' || road?.roadType === 'rodoanel'
            ? 6
            : road?.roadType === 'avenida'
              ? 4
              : DEFAULT_TOLL_LANES;
        setDraftTollLanesCount(suggestedLanes);
        setDraftTollWidthMeters(
          road
            ? Math.max(18, Math.min(48, Math.max(widthMeters * 2, suggestedLanes * 6)))
            : DEFAULT_TOLL_WIDTH_METERS
        );
        setDraftTollName(road ? `Pedágio · ${road.name}` : '');
        setFollowGps(false);
        if (webglSupported) {
          setViewMode('3d');
        }
      }
      return next;
    });
  }, [customRoads, destination?.coordinates, activePosition, webglSupported]);

  const handleCancelAddToll = useCallback(() => {
    setIsAddingToll(false);
    setDraftTollCoords(null);
    setDraftTollName('');
  }, []);

  const handleSaveNewToll = useCallback(async () => {
    if (!draftTollCoords) return;
    const safeName = (
      draftTollName.trim() || 'Praça de Pedágio'
    ).slice(0, 160);
    const safeLat = Math.max(
      -90,
      Math.min(90, Number(draftTollCoords.lat))
    );
    const safeLng = Math.max(
      -180,
      Math.min(180, Number(draftTollCoords.lng))
    );
    const safeBearing = Number.isFinite(Number(draftTollBearingDeg))
      ? ((Math.round(Number(draftTollBearingDeg)) % 360) + 360) % 360
      : 0;
    const safeWidth = Number.isFinite(Number(draftTollWidthMeters))
      ? Math.max(10, Math.min(58, Math.round(Number(draftTollWidthMeters))))
      : DEFAULT_TOLL_WIDTH_METERS;
    const safeLanes = Number.isFinite(Number(draftTollLanesCount))
      ? Math.max(1, Math.min(8, Math.round(Number(draftTollLanesCount))))
      : DEFAULT_TOLL_LANES;
    const safeFee = Number.isFinite(Number(draftTollFeeAmount))
      ? Math.max(
          0,
          Math.min(500, Math.round(Number(draftTollFeeAmount) * 100) / 100)
        )
      : DEFAULT_TOLL_FEE_BRL;

    const tollId = sanitizeDocId(`pedagio_${Date.now()}`);
    const optimisticToll: MapTollItem = {
      id: tollId,
      name: safeName,
      coordinates: {lat: safeLat, lng: safeLng},
      bearingDeg: safeBearing,
      widthMeters: safeWidth,
      lanesCount: safeLanes,
      feeAmount: safeFee,
      createdAt: Date.now(),
      ...(currentUser
        ? {
            ownerId: currentUser.uid,
            creatorName: getCreatorShortName(currentUser),
            isShared: true,
          }
        : {}),
    };

    if (currentUser) {
      publishedTollIdsRef.current.add(tollId);
    }

    setLocalMapTolls((prev) => [
      optimisticToll,
      ...prev.filter((t) => t.id !== tollId),
    ]);

    if (currentUser) {
      try {
        await setDoc(doc(db, 'mapTolls', tollId), {
          ownerId: currentUser.uid,
          creatorName: getCreatorShortName(currentUser),
          name: safeName,
          lat: safeLat,
          lng: safeLng,
          bearingDeg: safeBearing,
          widthMeters: safeWidth,
          lanesCount: safeLanes,
          feeAmount: safeFee,
          isPublic: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast(
          `🛂 "${safeName}" (${formatTollFeeBrl(safeFee)}) publicado no mapa`
        );
      } catch (error) {
        publishedTollIdsRef.current.delete(tollId);
        console.warn(
          'Firestore save failed, keeping local toll visible:',
          error
        );
        showToast(`🛂 "${safeName}" salvo localmente`);
      }
    } else {
      showToast(
        `🛂 "${safeName}" salvo (entre com Google para publicar)`
      );
    }

    setIsAddingToll(false);
    setDraftTollName('');
    setDraftTollCoords(null);
  }, [
    draftTollCoords,
    draftTollName,
    draftTollBearingDeg,
    draftTollWidthMeters,
    draftTollLanesCount,
    draftTollFeeAmount,
    currentUser,
    showToast,
  ]);

  const handleRotateMapToll = useCallback(
    async (toll: MapTollItem) => {
      if (toll.ownerId && toll.ownerId !== currentUser?.uid) {
        showToast('Apenas quem adicionou este pedágio pode girá-lo.');
        return;
      }
      const nextBearing = (Math.round(toll.bearingDeg) + 15) % 360;
      const safeId = sanitizeDocId(toll.id);

      setLocalMapTolls((prev) => {
        const exists = prev.some((t) => t.id === toll.id || t.id === safeId);
        if (exists) {
          return prev.map((t) =>
            t.id === toll.id || t.id === safeId
              ? {...t, bearingDeg: nextBearing}
              : t
          );
        }
        return [{...toll, bearingDeg: nextBearing}, ...prev];
      });

      if (currentUser && sharedTolls.some((t) => t.id === safeId)) {
        try {
          await updateDoc(doc(db, 'mapTolls', safeId), {
            bearingDeg: nextBearing,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(
            error,
            OperationType.UPDATE,
            `mapTolls/${safeId}`
          );
        }
      }
      showToast(`🛂 "${toll.name}" girado para ${nextBearing}°`);
    },
    [currentUser, sharedTolls, showToast]
  );

  const handleDeleteMapToll = useCallback(
    async (id: string) => {
      const target = mapTolls.find((t) => t.id === id);
      if (target?.ownerId && target.ownerId !== currentUser?.uid) {
        showToast('Apenas quem adicionou este pedágio pode excluí-lo.');
        return;
      }
      setLocalMapTolls((prev) => prev.filter((t) => t.id !== id));

      if (currentUser) {
        const safeId = sanitizeDocId(id);
        if (sharedTolls.some((t) => t.id === safeId)) {
          const docPath = `mapTolls/${safeId}`;
          try {
            await deleteDoc(doc(db, 'mapTolls', safeId));
          } catch (error) {
            handleFirestoreError(error, OperationType.DELETE, docPath);
          }
        }
      }
    },
    [mapTolls, sharedTolls, currentUser, showToast]
  );

  const handleFocusMapToll = useCallback((toll: MapTollItem) => {
    setFollowGps(false);
    mapControllerRef.current?.flyTo(toll.coordinates, 17.8);
  }, []);

  const handleRouteToMapToll = useCallback(
    (toll: MapTollItem) => {
      if (!origin?.coordinates && gps.coordinates) {
        setOrigin({
          id: 'gps-current',
          label: 'Minha localização atual (GPS)',
          coordinates: gps.coordinates,
          isCurrentGps: true,
        });
      }
      setDestination({
        id: `toll-${toll.id}`,
        placeId: toll.id,
        label: toll.name,
        address: `Pedágio · ${formatTollFeeBrl(toll.feeAmount)} · ${toll.lanesCount} cabines`,
        coordinates: toll.coordinates,
      });
      setDestInfoOpen(false);
      setFollowGps(false);
    },
    [origin?.coordinates, gps.coordinates]
  );

  // Roundabouts ("Rotatórias 3D") handlers
  const handlePickRoundaboutCoords = useCallback(
    (coords: Coordinates) => {
      const {snapped, road} = snapPointAndBearingToCustomRoads(
        coords,
        customRoads,
        56
      );
      setDraftRoundaboutCoords(snapped);
      if (road) {
        setDraftRoundaboutName((prev) =>
          prev.trim() ? prev : `Rotatória · ${road.name}`
        );
      }
    },
    [customRoads]
  );

  const handleToggleAddingRoundabout = useCallback(() => {
    setIsAddingRoundabout((prev) => {
      const next = !prev;
      if (next) {
        setIsDrawingRoad(false);
        setEditingRoadId(null);
        setConnectedRoadName(null);
        setIsAddingPlace(false);
        setIsAddingRegion(false);
        setIsAddingBuilding(false);
        setIsPastingBuilding(false);
        setIsDrawingWaterway(false);
        setIsAddingCrosswalk(false);
        setIsAddingToll(false);
        setIsAddingBridge(false);
        setIsAddingStreetLight(false);
        const seed =
          mapControllerRef.current?.getCenter() ??
          destination?.coordinates ??
          activePosition;
        const {snapped, road} = snapPointAndBearingToCustomRoads(
          seed,
          customRoads,
          56
        );
        setDraftRoundaboutCoords(snapped);
        setDraftRoundaboutName(road ? `Rotatória · ${road.name}` : '');
        setFollowGps(false);
        if (webglSupported) {
          setViewMode('3d');
        }
      }
      return next;
    });
  }, [customRoads, destination?.coordinates, activePosition, webglSupported]);

  const handleChangeDraftRoundaboutOuterMeters = useCallback((outer: number) => {
    const safeOuter = Math.max(10, Math.min(48, Math.round(outer)));
    setDraftRoundaboutOuterMeters(safeOuter);
    setDraftRoundaboutInnerMeters((prev) =>
      Math.max(3, Math.min(prev, safeOuter - 4))
    );
  }, []);

  const handleChangeDraftRoundaboutInnerMeters = useCallback(
    (inner: number) => {
      const maxInner = Math.max(3, Math.min(34, draftRoundaboutOuterMeters - 4));
      setDraftRoundaboutInnerMeters(
        Math.max(3, Math.min(maxInner, Math.round(inner)))
      );
    },
    [draftRoundaboutOuterMeters]
  );

  const handleCancelAddRoundabout = useCallback(() => {
    setIsAddingRoundabout(false);
    setDraftRoundaboutCoords(null);
    setDraftRoundaboutName('');
  }, []);

  const handleSaveNewRoundabout = useCallback(async () => {
    if (!draftRoundaboutCoords) return;
    const safeName = (draftRoundaboutName.trim() || 'Rotatória').slice(0, 160);
    const safeLat = Math.max(
      -90,
      Math.min(90, Number(draftRoundaboutCoords.lat))
    );
    const safeLng = Math.max(
      -180,
      Math.min(180, Number(draftRoundaboutCoords.lng))
    );
    const dims = clampRoundaboutDimensions(
      draftRoundaboutOuterMeters,
      draftRoundaboutInnerMeters,
      draftRoundaboutLanesCount
    );

    const rbId = sanitizeDocId(`rotatoria_${Date.now()}`);
    const optimisticRb: MapRoundaboutItem = {
      id: rbId,
      name: safeName,
      coordinates: {lat: safeLat, lng: safeLng},
      outerRadiusMeters: dims.outerRadiusMeters,
      innerRadiusMeters: dims.innerRadiusMeters,
      lanesCount: dims.lanesCount,
      createdAt: Date.now(),
      ...(currentUser
        ? {
            ownerId: currentUser.uid,
            creatorName: getCreatorShortName(currentUser),
            isShared: true,
          }
        : {}),
    };

    if (currentUser) {
      publishedRoundaboutIdsRef.current.add(rbId);
    }

    setLocalMapRoundabouts((prev) => [
      optimisticRb,
      ...prev.filter((r) => r.id !== rbId),
    ]);

    if (currentUser) {
      try {
        await setDoc(doc(db, 'mapRoundabouts', rbId), {
          ownerId: currentUser.uid,
          creatorName: getCreatorShortName(currentUser),
          name: safeName,
          lat: safeLat,
          lng: safeLng,
          outerRadiusMeters: dims.outerRadiusMeters,
          innerRadiusMeters: dims.innerRadiusMeters,
          lanesCount: dims.lanesCount,
          isPublic: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast(
          `🔄 "${safeName}" (Ø ${dims.outerRadiusMeters * 2}m) publicada no mapa`
        );
      } catch (error) {
        publishedRoundaboutIdsRef.current.delete(rbId);
        console.warn(
          'Firestore save failed, keeping local roundabout visible:',
          error
        );
        showToast(`🔄 "${safeName}" salva localmente`);
      }
    } else {
      showToast(
        `🔄 "${safeName}" salva (entre com Google para publicar)`
      );
    }

    setIsAddingRoundabout(false);
    setDraftRoundaboutName('');
    setDraftRoundaboutCoords(null);
  }, [
    draftRoundaboutCoords,
    draftRoundaboutName,
    draftRoundaboutOuterMeters,
    draftRoundaboutInnerMeters,
    draftRoundaboutLanesCount,
    currentUser,
    showToast,
  ]);

  const handleDeleteMapRoundabout = useCallback(
    async (id: string) => {
      const target = mapRoundabouts.find((r) => r.id === id);
      if (target?.ownerId && target.ownerId !== currentUser?.uid) {
        showToast('Apenas quem adicionou esta rotatória pode excluí-la.');
        return;
      }
      setLocalMapRoundabouts((prev) => prev.filter((r) => r.id !== id));

      if (currentUser) {
        const safeId = sanitizeDocId(id);
        if (sharedRoundabouts.some((r) => r.id === safeId)) {
          const docPath = `mapRoundabouts/${safeId}`;
          try {
            await deleteDoc(doc(db, 'mapRoundabouts', safeId));
          } catch (error) {
            handleFirestoreError(error, OperationType.DELETE, docPath);
          }
        }
      }
    },
    [mapRoundabouts, sharedRoundabouts, currentUser, showToast]
  );

  const handleFocusMapRoundabout = useCallback((rb: MapRoundaboutItem) => {
    setFollowGps(false);
    mapControllerRef.current?.flyTo(rb.coordinates, 17.8);
  }, []);

  const handleRouteToMapRoundabout = useCallback(
    (rb: MapRoundaboutItem) => {
      if (!origin?.coordinates && gps.coordinates) {
        setOrigin({
          id: 'gps-current',
          label: 'Minha localização atual (GPS)',
          coordinates: gps.coordinates,
          isCurrentGps: true,
        });
      }
      setDestination({
        id: `roundabout-${rb.id}`,
        placeId: rb.id,
        label: rb.name,
        address: `Rotatória · Ø ${Math.round(rb.outerRadiusMeters * 2)} m · ${rb.lanesCount} faixa${rb.lanesCount === 1 ? '' : 's'}`,
        coordinates: rb.coordinates,
      });
      setDestInfoOpen(false);
      setFollowGps(false);
    },
    [origin?.coordinates, gps.coordinates]
  );

  // 3D Bridges ("Pontes em 3D") handlers
  const handlePickBridgeCoords = useCallback(
    (coords: Coordinates) => {
      const {snapped, bearingDeg, widthMeters, road} =
        snapPointAndBearingToCustomRoads(coords, customRoads, 56);
      setDraftBridgeCoords(snapped);
      if (road) {
        setDraftBridgeBearingDeg(bearingDeg);
        setDraftBridgeWidthMeters(Math.max(10, Math.min(40, widthMeters + 4)));
        setDraftBridgeName((prev) =>
          prev.trim() ? prev : `Ponte · ${road.name}`
        );
      }
    },
    [customRoads]
  );

  const handleToggleAddingBridge = useCallback(() => {
    setIsAddingBridge((prev) => {
      const next = !prev;
      if (next) {
        setIsDrawingRoad(false);
        setEditingRoadId(null);
        setConnectedRoadName(null);
        setIsAddingPlace(false);
        setIsAddingRegion(false);
        setIsAddingBuilding(false);
        setIsPastingBuilding(false);
        setIsDrawingWaterway(false);
        setIsAddingCrosswalk(false);
        setIsAddingToll(false);
        setIsAddingRoundabout(false);
        setIsAddingStreetLight(false);
        const seed =
          mapControllerRef.current?.getCenter() ??
          destination?.coordinates ??
          activePosition;
        const {snapped, bearingDeg, widthMeters, road} =
          snapPointAndBearingToCustomRoads(seed, customRoads, 56);
        setDraftBridgeCoords(snapped);
        setDraftBridgeBearingDeg(bearingDeg);
        if (road) {
          setDraftBridgeWidthMeters(Math.max(10, Math.min(40, widthMeters + 4)));
          setDraftBridgeName(`Ponte · ${road.name}`);
        } else {
          setDraftBridgeName('');
        }
        setFollowGps(false);
        if (webglSupported) {
          setViewMode('3d');
        }
      }
      return next;
    });
  }, [customRoads, destination?.coordinates, activePosition, webglSupported]);

  const handleChangeDraftBridgeType = useCallback((type: BridgeStyleType) => {
    setDraftBridgeType(type);
    const meta = BRIDGE_STYLE_META[type];
    if (meta) {
      setDraftBridgeLengthMeters(meta.defaultLength);
      setDraftBridgeWidthMeters(meta.defaultWidth);
      setDraftBridgeClearanceMeters(meta.defaultClearance);
    }
  }, []);

  const handleCancelAddBridge = useCallback(() => {
    setIsAddingBridge(false);
    setDraftBridgeCoords(null);
    setDraftBridgeName('');
  }, []);

  const handleSaveNewBridge = useCallback(async () => {
    if (!draftBridgeCoords) return;
    const bridgeType: BridgeStyleType =
      draftBridgeType === 'arch' || draftBridgeType === 'girder'
        ? draftBridgeType
        : 'cable_stayed';
    const meta = BRIDGE_STYLE_META[bridgeType];
    const safeName = (draftBridgeName.trim() || meta.label).slice(0, 160);
    const safeLat = Math.max(-90, Math.min(90, Number(draftBridgeCoords.lat)));
    const safeLng = Math.max(-180, Math.min(180, Number(draftBridgeCoords.lng)));
    const safeBearing = Number.isFinite(Number(draftBridgeBearingDeg))
      ? ((Math.round(Number(draftBridgeBearingDeg)) % 360) + 360) % 360
      : 0;
    const dims = clampBridgeDimensions(
      draftBridgeLengthMeters,
      draftBridgeWidthMeters,
      draftBridgeClearanceMeters
    );

    const bridgeId = sanitizeDocId(`ponte_${Date.now()}`);
    const optimisticBridge: MapBridgeItem = {
      id: bridgeId,
      name: safeName,
      bridgeType,
      coordinates: {lat: safeLat, lng: safeLng},
      bearingDeg: safeBearing,
      lengthMeters: dims.lengthMeters,
      widthMeters: dims.widthMeters,
      clearanceMeters: dims.clearanceMeters,
      createdAt: Date.now(),
      ...(currentUser
        ? {
            ownerId: currentUser.uid,
            creatorName: getCreatorShortName(currentUser),
            isShared: true,
          }
        : {}),
    };

    if (currentUser) {
      publishedBridgeIdsRef.current.add(bridgeId);
    }

    setLocalMapBridges((prev) => [
      optimisticBridge,
      ...prev.filter((b) => b.id !== bridgeId),
    ]);

    if (currentUser) {
      try {
        await setDoc(doc(db, 'mapBridges', bridgeId), {
          ownerId: currentUser.uid,
          creatorName: getCreatorShortName(currentUser),
          name: safeName,
          bridgeType,
          lat: safeLat,
          lng: safeLng,
          bearingDeg: safeBearing,
          lengthMeters: dims.lengthMeters,
          widthMeters: dims.widthMeters,
          clearanceMeters: dims.clearanceMeters,
          isPublic: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast(
          `${meta.emoji} "${safeName}" (${dims.lengthMeters}m) publicada no mapa`
        );
      } catch (error) {
        publishedBridgeIdsRef.current.delete(bridgeId);
        console.warn(
          'Firestore save failed, keeping local bridge visible:',
          error
        );
        showToast(`${meta.emoji} "${safeName}" salva localmente`);
      }
    } else {
      showToast(
        `${meta.emoji} "${safeName}" salva (entre com Google para publicar)`
      );
    }

    setIsAddingBridge(false);
    setDraftBridgeName('');
    setDraftBridgeCoords(null);
  }, [
    draftBridgeCoords,
    draftBridgeType,
    draftBridgeName,
    draftBridgeBearingDeg,
    draftBridgeLengthMeters,
    draftBridgeWidthMeters,
    draftBridgeClearanceMeters,
    currentUser,
    showToast,
  ]);

  const handleRotateMapBridge = useCallback(
    async (bridge: MapBridgeItem) => {
      if (bridge.ownerId && bridge.ownerId !== currentUser?.uid) {
        showToast('Apenas quem adicionou esta ponte pode girá-la.');
        return;
      }
      const nextBearing = (Math.round(bridge.bearingDeg) + 15) % 360;
      const safeId = sanitizeDocId(bridge.id);

      setLocalMapBridges((prev) => {
        const exists = prev.some((b) => b.id === bridge.id || b.id === safeId);
        if (exists) {
          return prev.map((b) =>
            b.id === bridge.id || b.id === safeId
              ? {...b, bearingDeg: nextBearing}
              : b
          );
        }
        return [{...bridge, bearingDeg: nextBearing}, ...prev];
      });

      if (currentUser && sharedBridges.some((b) => b.id === safeId)) {
        try {
          await updateDoc(doc(db, 'mapBridges', safeId), {
            bearingDeg: nextBearing,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(
            error,
            OperationType.UPDATE,
            `mapBridges/${safeId}`
          );
        }
      }
      showToast(`🌉 "${bridge.name}" girada para ${nextBearing}°`);
    },
    [currentUser, sharedBridges, showToast]
  );

  const handleDeleteMapBridge = useCallback(
    async (id: string) => {
      const target = mapBridges.find((b) => b.id === id);
      if (target?.ownerId && target.ownerId !== currentUser?.uid) {
        showToast('Apenas quem adicionou esta ponte pode excluí-la.');
        return;
      }
      setLocalMapBridges((prev) => prev.filter((b) => b.id !== id));

      if (currentUser) {
        const safeId = sanitizeDocId(id);
        if (sharedBridges.some((b) => b.id === safeId)) {
          const docPath = `mapBridges/${safeId}`;
          try {
            await deleteDoc(doc(db, 'mapBridges', safeId));
          } catch (error) {
            handleFirestoreError(error, OperationType.DELETE, docPath);
          }
        }
      }
    },
    [mapBridges, sharedBridges, currentUser, showToast]
  );

  const handleFocusMapBridge = useCallback((bridge: MapBridgeItem) => {
    setFollowGps(false);
    mapControllerRef.current?.flyTo(bridge.coordinates, 17.4, 58);
  }, []);

  const handleRouteToMapBridge = useCallback(
    (bridge: MapBridgeItem) => {
      const meta =
        BRIDGE_STYLE_META[bridge.bridgeType] ?? BRIDGE_STYLE_META.cable_stayed;
      if (!origin?.coordinates && gps.coordinates) {
        setOrigin({
          id: 'gps-current',
          label: 'Minha localização atual (GPS)',
          coordinates: gps.coordinates,
          isCurrentGps: true,
        });
      }
      setDestination({
        id: `bridge-${bridge.id}`,
        placeId: bridge.id,
        label: bridge.name,
        address: `${meta.label} · ${Math.round(bridge.lengthMeters)}m · alt ${Math.round(bridge.clearanceMeters)}m`,
        coordinates: bridge.coordinates,
      });
      setDestInfoOpen(false);
      setFollowGps(false);
    },
    [origin?.coordinates, gps.coordinates]
  );

  // 3D Street Lights ("Postes de Luz que acendem de noite") handlers
  const handlePickStreetLightCoords = useCallback(
    (coords: Coordinates) => {
      const {snapped, bearingDeg, road} = snapPointAndBearingToCustomRoads(
        coords,
        customRoads,
        36
      );
      setDraftStreetLightCoords(snapped);
      if (road) {
        setDraftStreetLightBearingDeg(bearingDeg);
        setDraftStreetLightName((prev) =>
          prev.trim() ? prev : `Poste · ${road.name}`
        );
      }
    },
    [customRoads]
  );

  const handleToggleAddingStreetLight = useCallback(() => {
    setIsAddingStreetLight((prev) => {
      const next = !prev;
      if (next) {
        setIsDrawingRoad(false);
        setEditingRoadId(null);
        setConnectedRoadName(null);
        setIsAddingPlace(false);
        setIsAddingRegion(false);
        setIsAddingBuilding(false);
        setIsPastingBuilding(false);
        setIsDrawingWaterway(false);
        setIsAddingCrosswalk(false);
        setIsAddingToll(false);
        setIsAddingRoundabout(false);
        setIsAddingBridge(false);
        const seed =
          mapControllerRef.current?.getCenter() ??
          destination?.coordinates ??
          activePosition;
        const {snapped, bearingDeg, road} = snapPointAndBearingToCustomRoads(
          seed,
          customRoads,
          36
        );
        setDraftStreetLightCoords(snapped);
        setDraftStreetLightBearingDeg(bearingDeg);
        setDraftStreetLightName(road ? `Poste · ${road.name}` : '');
        setFollowGps(false);
        if (webglSupported) {
          setViewMode('3d');
        }
      }
      return next;
    });
  }, [customRoads, destination?.coordinates, activePosition, webglSupported]);

  const handleChangeDraftStreetLightStyle = useCallback(
    (style: StreetLightStyleType) => {
      setDraftStreetLightStyle(style);
      const meta = STREET_LIGHT_STYLE_META[style];
      if (meta) {
        setDraftStreetLightHeightMeters(meta.defaultHeight);
      }
    },
    []
  );

  const handleCancelAddStreetLight = useCallback(() => {
    setIsAddingStreetLight(false);
    setDraftStreetLightCoords(null);
    setDraftStreetLightName('');
  }, []);

  const handleSaveNewStreetLight = useCallback(async () => {
    if (!draftStreetLightCoords) return;
    const lightStyle: StreetLightStyleType =
      draftStreetLightStyle === 'double' ||
      draftStreetLightStyle === 'modern_led'
        ? draftStreetLightStyle
        : 'single';
    const meta = STREET_LIGHT_STYLE_META[lightStyle];
    const safeName = (draftStreetLightName.trim() || meta.label).slice(0, 160);
    const safeLat = Math.max(
      -90,
      Math.min(90, Number(draftStreetLightCoords.lat))
    );
    const safeLng = Math.max(
      -180,
      Math.min(180, Number(draftStreetLightCoords.lng))
    );
    const safeBearing = Number.isFinite(Number(draftStreetLightBearingDeg))
      ? ((Math.round(Number(draftStreetLightBearingDeg)) % 360) + 360) % 360
      : 0;
    const safeHeight = clampStreetLightHeight(draftStreetLightHeightMeters);

    const lightId = sanitizeDocId(`poste_${Date.now()}`);
    const optimisticLight: MapStreetLightItem = {
      id: lightId,
      name: safeName,
      lightStyle,
      coordinates: {lat: safeLat, lng: safeLng},
      bearingDeg: safeBearing,
      heightMeters: safeHeight,
      createdAt: Date.now(),
      ...(currentUser
        ? {
            ownerId: currentUser.uid,
            creatorName: getCreatorShortName(currentUser),
            isShared: true,
          }
        : {}),
    };

    if (currentUser) {
      publishedStreetLightIdsRef.current.add(lightId);
    }

    setLocalMapStreetLights((prev) => [
      optimisticLight,
      ...prev.filter((s) => s.id !== lightId),
    ]);

    if (currentUser) {
      try {
        await setDoc(doc(db, 'mapStreetLights', lightId), {
          ownerId: currentUser.uid,
          creatorName: getCreatorShortName(currentUser),
          name: safeName,
          lightStyle,
          lat: safeLat,
          lng: safeLng,
          bearingDeg: safeBearing,
          heightMeters: safeHeight,
          isPublic: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast(
          `${meta.emoji} "${safeName}" instalado! Clique em outro ponto ou toque em Parar.`
        );
      } catch (error) {
        publishedStreetLightIdsRef.current.delete(lightId);
        console.warn(
          'Firestore save failed, keeping local street light visible:',
          error
        );
        showToast(`${meta.emoji} "${safeName}" salvo localmente`);
      }
    } else {
      showToast(
        `${meta.emoji} "${safeName}" instalado (entre com Google para publicar)`
      );
    }
  }, [
    draftStreetLightCoords,
    draftStreetLightStyle,
    draftStreetLightName,
    draftStreetLightBearingDeg,
    draftStreetLightHeightMeters,
    currentUser,
    showToast,
  ]);

  const handleRotateMapStreetLight = useCallback(
    async (light: MapStreetLightItem) => {
      if (light.ownerId && light.ownerId !== currentUser?.uid) {
        showToast('Apenas quem instalou este poste pode girá-lo.');
        return;
      }
      const nextBearing = (Math.round(light.bearingDeg) + 45) % 360;
      const safeId = sanitizeDocId(light.id);

      setLocalMapStreetLights((prev) => {
        const exists = prev.some((s) => s.id === light.id || s.id === safeId);
        if (exists) {
          return prev.map((s) =>
            s.id === light.id || s.id === safeId
              ? {...s, bearingDeg: nextBearing}
              : s
          );
        }
        return [{...light, bearingDeg: nextBearing}, ...prev];
      });

      if (currentUser && sharedStreetLights.some((s) => s.id === safeId)) {
        try {
          await updateDoc(doc(db, 'mapStreetLights', safeId), {
            bearingDeg: nextBearing,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(
            error,
            OperationType.UPDATE,
            `mapStreetLights/${safeId}`
          );
        }
      }
      showToast(`💡 "${light.name}" girado para ${nextBearing}°`);
    },
    [currentUser, sharedStreetLights, showToast]
  );

  const handleDeleteMapStreetLight = useCallback(
    async (id: string) => {
      const target = mapStreetLights.find((s) => s.id === id);
      if (target?.ownerId && target.ownerId !== currentUser?.uid) {
        showToast('Apenas quem instalou este poste pode excluí-lo.');
        return;
      }
      setLocalMapStreetLights((prev) => prev.filter((s) => s.id !== id));

      if (currentUser) {
        const safeId = sanitizeDocId(id);
        if (sharedStreetLights.some((s) => s.id === safeId)) {
          const docPath = `mapStreetLights/${safeId}`;
          try {
            await deleteDoc(doc(db, 'mapStreetLights', safeId));
          } catch (error) {
            handleFirestoreError(error, OperationType.DELETE, docPath);
          }
        }
      }
    },
    [mapStreetLights, sharedStreetLights, currentUser, showToast]
  );

  const handleFocusMapStreetLight = useCallback(
    (light: MapStreetLightItem) => {
      setFollowGps(false);
      mapControllerRef.current?.flyTo(light.coordinates, 18.2, 58);
    },
    []
  );

  const handleStepChange = useCallback(
    (nextIndex: number) => {
      setCurrentStepIndex(nextIndex);
      if (isSimulating && selectedRoute && routeCumulativeDistances.length > 0) {
        const step = selectedRoute.steps[nextIndex];
        if (step?.startLocation) {
          const closestIdx = selectedRoute.fullPath.findIndex(
            (p) => computeHaversineMeters(p, step.startLocation!) < 30
          );
          if (closestIdx >= 0) {
            setSimDistanceMeters(routeCumulativeDistances[closestIdx] ?? 0);
          }
        }
      }
    },
    [isSimulating, selectedRoute, routeCumulativeDistances]
  );

  const handleStopFollowGps = useCallback(() => {
    setFollowGps(false);
  }, []);

  const handleRemoveDestination = useCallback(() => {
    setDestination(null);
    setDestInfoOpen(false);
  }, []);

  const handleReportIncident = useCallback(
    (category: ReportCategory) => {
      const coords = activePosition ?? DEFAULT_CENTER;
      const newReport: RoadReportItem = {
        id: `report-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        category,
        coordinates: {lat: coords.lat, lng: coords.lng},
        createdAt: Date.now(),
        confirmedCount: 1,
      };
      setRoadReports((prev) => [newReport, ...prev]);

      if (reportToastTimerRef.current !== null) {
        window.clearTimeout(reportToastTimerRef.current);
      }
      setReportToast({id: newReport.id, label: REPORT_LABELS[category]});
      reportToastTimerRef.current = window.setTimeout(() => {
        setReportToast(null);
        reportToastTimerRef.current = null;
      }, 4500);

      if (isNavigating && voiceEnabled) {
        speakPtBrWithGoogleFemale(REPORT_LABELS[category]);
      }
    },
    [activePosition, isNavigating, voiceEnabled]
  );

  const handleConfirmReport = useCallback((id: string) => {
    setRoadReports((prev) =>
      prev.map((item) =>
        item.id === id
          ? {...item, confirmedCount: item.confirmedCount + 1}
          : item
      )
    );
  }, []);

  const handleRemoveReport = useCallback((id: string) => {
    setRoadReports((prev) => prev.filter((item) => item.id !== id));
    setReportToast((prev) => (prev?.id === id ? null : prev));
  }, []);

  useEffect(() => {
    if (!isNavigating) {
      alertedReportIdsRef.current.clear();
      return;
    }
    if (!voiceEnabled || !activePosition || roadReports.length === 0) return;

    const now = Date.now();
    for (const report of roadReports) {
      if (
        report.category === 'traffic_light' ||
        report.category === 'stop_sign'
      ) {
        continue;
      }
      if (alertedReportIdsRef.current.has(report.id)) continue;
      if (now - report.createdAt < 12000) continue;
      const dist = computeHaversineMeters(activePosition, report.coordinates);
      if (dist <= 120) {
        alertedReportIdsRef.current.add(report.id);
        speakPtBrWithGoogleFemale(REPORT_PROXIMITY_ALERTS[report.category]);
        break;
      }
    }
  }, [isNavigating, voiceEnabled, activePosition, roadReports]);

  const biasCenter = gps.coordinates ?? DEFAULT_CENTER;
  const showProfileSphere = Boolean(currentUser && isPeriodicAvatarActive);
  const userPhotoUrl = currentUser?.photoURL ?? null;
  const userInitials = getInitials(currentUser);
  const userDisplayName = currentUser?.displayName ?? null;

  const currentStreetName = useCurrentStreetName({
    activePosition,
    isNavigating,
    selectedRoute,
    currentStepIndex,
    customRoads,
  });

  const speedLimitKmh = useSpeedLimit({
    activePosition,
    currentStreetName,
    customRoads,
  });

  const liveSpeedKmh = formatSpeedKmh(gps.speedMps);
  const isIdleSpeedExceeded =
    speedLimitKmh !== null && liveSpeedKmh > speedLimitKmh;

  useEffect(() => {
    if (!gps.coordinates) return;
    if (!initialGpsPosRef.current) {
      initialGpsPosRef.current = gps.coordinates;
      return;
    }
    if (
      !hasMovedGpsRef.current &&
      computeHaversineMeters(initialGpsPosRef.current, gps.coordinates) >= 15
    ) {
      hasMovedGpsRef.current = true;
    }
  }, [gps.coordinates]);

  // Speak "Semáforo à frente." or "Pare à frente." when approaching a reported signal ahead
  useEffect(() => {
    if (!activePosition) return;
    const isDriving =
      isNavigating ||
      hasMovedGpsRef.current ||
      (gps.speedMps !== null && gps.speedMps >= 1.2);
    if (!isDriving) return;

    const reportedSignals = roadReports
      .filter(
        (r) => r.category === 'traffic_light' || r.category === 'stop_sign'
      )
      .map((r) => ({
        id: r.id,
        kind: r.category as 'traffic_light' | 'stop_sign',
        coordinates: r.coordinates,
        createdAt: r.createdAt,
      }));

    if (reportedSignals.length === 0) return;

    const now = Date.now();
    if (now - lastAheadSignalVoiceAtRef.current < 12000) return;

    const routePath =
      isNavigating && selectedRoute ? selectedRoute.fullPath : null;

    for (const signal of reportedSignals) {
      if (now - signal.createdAt < 6000) continue;

      const lastAlertAt = alertedTrafficLightMapRef.current.get(signal.id);
      if (lastAlertAt && now - lastAlertAt < 90000) continue;

      const dist = computeHaversineMeters(activePosition, signal.coordinates);
      if (dist > 130 || dist < 8) continue;

      const bearingToSignal = computeBearingDegrees(
        activePosition,
        signal.coordinates
      );
      const angleDiff = Math.abs(
        ((bearingToSignal - activeHeading + 540) % 360) - 180
      );
      if (angleDiff > 55) continue;

      if (routePath && routePath.length > 1) {
        let onRoute = false;
        const step = routePath.length > 400 ? 2 : 1;
        for (let i = 0; i < routePath.length; i += step) {
          if (computeHaversineMeters(signal.coordinates, routePath[i]) <= 40) {
            onRoute = true;
            break;
          }
        }
        if (!onRoute) continue;
      }

      alertedTrafficLightMapRef.current.set(signal.id, now);
      lastAheadSignalVoiceAtRef.current = now;

      setAheadSignalAlert(signal.kind);
      if (aheadAlertTimerRef.current !== null) {
        window.clearTimeout(aheadAlertTimerRef.current);
      }
      aheadAlertTimerRef.current = window.setTimeout(() => {
        setAheadSignalAlert(null);
        aheadAlertTimerRef.current = null;
      }, 4200);

      if (voiceEnabled) {
        speakPtBrWithGoogleFemale(
          signal.kind === 'stop_sign' ? 'Pare à frente.' : 'Semáforo à frente.',
          null,
          {queue: true}
        );
      }
      break;
    }
  }, [
    activePosition,
    activeHeading,
    isNavigating,
    voiceEnabled,
    selectedRoute,
    roadReports,
    gps.speedMps,
  ]);

  return (
    <div className="relative w-full h-full overflow-hidden">
      <MapLibreView
        defaultCenter={DEFAULT_CENTER}
        viewMode={viewMode}
        layers={layers}
        activePosition={activePosition}
        activeHeading={activeHeading}
        followGps={followGps}
        onStopFollowGps={handleStopFollowGps}
        origin={origin}
        destination={destination}
        routes={routes}
        selectedRoute={selectedRoute}
        onSelectRoute={setSelectedRouteId}
        isNavigating={isNavigating}
        destInfoOpen={destInfoOpen}
        onSetDestInfoOpen={setDestInfoOpen}
        onMapClick={handleMapClick}
        onStartNavigation={handleStartNavigation}
        onRemoveDestination={handleRemoveDestination}
        roadReports={roadReports}
        onConfirmReport={handleConfirmReport}
        onRemoveReport={handleRemoveReport}
        controllerRef={mapControllerRef}
        showProfileSphere={showProfileSphere}
        userPhotoUrl={userPhotoUrl}
        userInitials={userInitials}
        userDisplayName={userDisplayName}
        vehicleCursor={vehicleCursor}
        currentStreetName={currentStreetName}
        customRoads={customRoads}
        visibleRoadTypes={visibleRoadTypes}
        currentUserId={currentUser?.uid ?? null}
        isDrawingRoad={isDrawingRoad}
        editingRoadId={editingRoadId}
        connectedRoadName={connectedRoadName}
        draftRoadPoints={draftRoadPoints}
        draftRoadType={draftRoadType}
        draftRoadLabel={formatCustomRoadFullName(draftRoadType, draftRoadName)}
        draftRoadOneWay={draftRoadOneWay}
        draftRoadRealistic={draftRoadRealistic}
        onAddDraftPoint={handleAddDraftPoint}
        onUpdateDraftPoint={handleUpdateDraftPoint}
        onRemoveDraftPoint={handleRemoveDraftPoint}
        onStartEditCustomRoad={handleStartEditCustomRoad}
        onStartBranchFromRoad={handleStartBranchFromRoad}
        onToggleRoadOneWay={(road) => void handleToggleRoadOneWay(road)}
        onToggleRoadRealistic={(road) => void handleToggleRoadRealistic(road)}
        onFocusCustomRoadAsDestination={handleRouteToCustomRoad}
        onDeleteCustomRoad={(id) => void handleDeleteCustomRoad(id)}
        savedPlaces={savedPlaces}
        onSelectSavedPlace={(item) => {
          setDestination({
            id: item.id,
            placeId: item.placeId,
            label: item.label,
            address: item.address,
            coordinates: item.coordinates,
          });
          setDestInfoOpen(false);
        }}
        onRemoveSavedPlace={(id) => void handleRemoveSavedPlace(id)}
        onSaveDestinationSpot={handleOpenAddPlaceAtDestination}
        publicPlaces={publicPlaces}
        placeCategoryFilter={placeCategoryFilter}
        onRouteToPublicPlace={handleRouteToPublicPlace}
        onDeletePublicPlace={(id) => void handleDeletePublicPlace(id)}
        isAddingPlace={isAddingPlace}
        draftPlaceCoords={draftPlaceCoords}
        draftPlaceLabel={draftPlaceLabel}
        draftPlaceCategory={draftPlaceCategory}
        onPickPlaceCoords={setDraftPlaceCoords}
        mapRegions={mapRegions}
        regionTypeFilter={regionTypeFilter}
        onRouteToMapRegion={handleRouteToMapRegion}
        onFocusMapRegion={handleFocusMapRegion}
        onDeleteMapRegion={(id) => void handleDeleteMapRegion(id)}
        isAddingRegion={isAddingRegion}
        draftRegionCoords={draftRegionCoords}
        draftRegionName={draftRegionName}
        draftRegionType={draftRegionType}
        draftRegionRadiusMeters={draftRegionRadiusMeters}
        onPickRegionCoords={setDraftRegionCoords}
        mapBuildings={mapBuildings}
        onRouteToMapBuilding={handleRouteToMapBuilding}
        onFocusMapBuilding={handleFocusMapBuilding}
        onCopyMapBuilding={handleCopyMapBuilding}
        onDeleteMapBuilding={(id) => void handleDeleteMapBuilding(id)}
        isAddingBuilding={isAddingBuilding}
        isPastingBuilding={isPastingBuilding}
        draftBuildingCoords={draftBuildingCoords}
        draftBuildingName={draftBuildingName}
        draftBuildingType={draftBuildingType}
        draftBuildingWidthMeters={draftBuildingWidthMeters}
        draftBuildingDepthMeters={draftBuildingDepthMeters}
        draftBuildingHeightMeters={draftBuildingHeightMeters}
        draftBuildingRotationDeg={draftBuildingRotationDeg}
        draftBuildingColor={draftBuildingColor}
        onPickBuildingCoords={setDraftBuildingCoords}
        onSaveDraftBuilding={() => void handleSaveNewBuilding()}
        mapWaterways={mapWaterways}
        onRouteToMapWaterway={handleRouteToMapWaterway}
        onFocusMapWaterway={handleFocusMapWaterway}
        onDeleteMapWaterway={(id) => void handleDeleteMapWaterway(id)}
        isDrawingWaterway={isDrawingWaterway}
        draftWaterType={draftWaterType}
        draftWaterName={draftWaterName}
        draftWaterWidthMeters={draftWaterWidthMeters}
        draftWaterPoints={draftWaterPoints}
        onAddWaterwayPoint={handleAddWaterwayPoint}
        onUpdateWaterwayPoint={handleUpdateWaterwayPoint}
        onRemoveWaterwayPoint={handleRemoveWaterwayPoint}
        onSaveDraftWaterway={() => void handleSaveNewWaterway()}
        mapCrosswalks={mapCrosswalks}
        isAddingCrosswalk={isAddingCrosswalk}
        draftCrosswalkCoords={draftCrosswalkCoords}
        draftCrosswalkBearingDeg={draftCrosswalkBearingDeg}
        draftCrosswalkWidthMeters={draftCrosswalkWidthMeters}
        draftCrosswalkName={draftCrosswalkName}
        onPickCrosswalkCoords={handlePickCrosswalkCoords}
        onSaveDraftCrosswalk={() => void handleSaveNewCrosswalk()}
        onRotateMapCrosswalk={(cw) => void handleRotateMapCrosswalk(cw)}
        onRouteToMapCrosswalk={handleRouteToMapCrosswalk}
        onDeleteMapCrosswalk={(id) => void handleDeleteMapCrosswalk(id)}
        mapTolls={mapTolls}
        isAddingToll={isAddingToll}
        draftTollCoords={draftTollCoords}
        draftTollBearingDeg={draftTollBearingDeg}
        draftTollWidthMeters={draftTollWidthMeters}
        draftTollLanesCount={draftTollLanesCount}
        draftTollFeeAmount={draftTollFeeAmount}
        draftTollName={draftTollName}
        onPickTollCoords={handlePickTollCoords}
        onSaveDraftToll={() => void handleSaveNewToll()}
        onRotateMapToll={(toll) => void handleRotateMapToll(toll)}
        onRouteToMapToll={handleRouteToMapToll}
        onDeleteMapToll={(id) => void handleDeleteMapToll(id)}
        mapRoundabouts={mapRoundabouts}
        isAddingRoundabout={isAddingRoundabout}
        draftRoundaboutCoords={draftRoundaboutCoords}
        draftRoundaboutOuterMeters={draftRoundaboutOuterMeters}
        draftRoundaboutInnerMeters={draftRoundaboutInnerMeters}
        draftRoundaboutLanesCount={draftRoundaboutLanesCount}
        draftRoundaboutName={draftRoundaboutName}
        onPickRoundaboutCoords={handlePickRoundaboutCoords}
        onSaveDraftRoundabout={() => void handleSaveNewRoundabout()}
        onRouteToMapRoundabout={handleRouteToMapRoundabout}
        onDeleteMapRoundabout={(id) => void handleDeleteMapRoundabout(id)}
        mapBridges={mapBridges}
        isAddingBridge={isAddingBridge}
        draftBridgeCoords={draftBridgeCoords}
        draftBridgeType={draftBridgeType}
        draftBridgeBearingDeg={draftBridgeBearingDeg}
        draftBridgeLengthMeters={draftBridgeLengthMeters}
        draftBridgeWidthMeters={draftBridgeWidthMeters}
        draftBridgeClearanceMeters={draftBridgeClearanceMeters}
        draftBridgeName={draftBridgeName}
        onPickBridgeCoords={handlePickBridgeCoords}
        onSaveDraftBridge={() => void handleSaveNewBridge()}
        onRotateMapBridge={(bridge) => void handleRotateMapBridge(bridge)}
        onRouteToMapBridge={handleRouteToMapBridge}
        onDeleteMapBridge={(id) => void handleDeleteMapBridge(id)}
        mapStreetLights={mapStreetLights}
        isAddingStreetLight={isAddingStreetLight}
        draftStreetLightCoords={draftStreetLightCoords}
        draftStreetLightStyle={draftStreetLightStyle}
        draftStreetLightBearingDeg={draftStreetLightBearingDeg}
        draftStreetLightHeightMeters={draftStreetLightHeightMeters}
        draftStreetLightName={draftStreetLightName}
        onPickStreetLightCoords={handlePickStreetLightCoords}
        onSaveDraftStreetLight={() => void handleSaveNewStreetLight()}
        onRotateMapStreetLight={(light) => void handleRotateMapStreetLight(light)}
        onDeleteMapStreetLight={(id) => void handleDeleteMapStreetLight(id)}
      />

      {!isNavigating &&
        !isDrawingRoad &&
        !isAddingPlace &&
        !isAddingRegion &&
        !isAddingBuilding &&
        !isDrawingWaterway &&
        !isAddingCrosswalk &&
        !isAddingToll &&
        !isAddingRoundabout &&
        !isAddingBridge &&
        !isAddingStreetLight &&
        !aheadSignalAlert && (
        <div
          aria-label="Vias visíveis no mapa"
          className="fixed top-4 left-3 md:left-[424px] z-30 max-w-[calc(100vw-88px)] md:max-w-[calc(100vw-585px)] overflow-x-auto gps-scroll"
        >
          <div className="inline-flex items-center gap-1 cartographic-glass rounded-2xl p-1">
            {CUSTOM_ROAD_TYPES.map((type) => {
              const meta = CUSTOM_ROAD_META[type];
              const visible = visibleRoadTypes[type] !== false;
              const count = customRoads.filter((r) => r.roadType === type).length;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() =>
                    setVisibleRoadTypes((prev) => ({
                      ...prev,
                      [type]: !(prev[type] !== false),
                    }))
                  }
                  title={
                    visible
                      ? `Ocultar ${meta.label} (${meta.defaultSpeedKmh} km/h)`
                      : `Mostrar ${meta.label} (${meta.defaultSpeedKmh} km/h)`
                  }
                  className={`h-8 px-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-all border ${
                    visible
                      ? 'bg-slate-900 text-white border-slate-700/80 dark:bg-slate-800 dark:border-slate-600/80 shadow-xs'
                      : 'bg-transparent text-slate-400 dark:text-slate-500 border-transparent opacity-65 hover:opacity-100 hover:bg-slate-100/70 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{
                      backgroundColor: meta.color,
                      opacity: visible ? 1 : 0.4,
                    }}
                  />
                  <span>{meta.label}</span>
                  <span className="text-[10px] font-bold font-mono-tabular opacity-75">
                    {count > 0 ? count : `${meta.defaultSpeedKmh}`}
                  </span>
                </button>
              );
            })}
            {customRoads.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const visiblePts = customRoads
                    .filter((r) => visibleRoadTypes[r.roadType] !== false)
                    .flatMap((r) => r.points);
                  const bounds = computeBoundsFromPoints(
                    visiblePts.length > 0
                      ? visiblePts
                      : customRoads.flatMap((r) => r.points)
                  );
                  if (bounds) {
                    setFollowGps(false);
                    mapControllerRef.current?.fitBounds(bounds);
                  }
                }}
                title="Centralizar mapa nas vias criadas"
                className="h-8 px-2.5 rounded-xl text-xs font-semibold flex items-center gap-1 whitespace-nowrap bg-gradient-to-r from-sky-600 to-blue-600 text-white hover:from-sky-500 hover:to-blue-600 shadow-xs transition-all shrink-0"
              >
                <span>Ver vias</span>
              </button>
            )}
          </div>
        </div>
      )}

      <AccountButton
        user={currentUser}
        authReady={authReady}
        isSigningIn={isSigningIn}
        authError={authError}
        hiddenOnMobile={isNavigating}
        showProfileSphere={showProfileSphere}
        onToggleProfileSphere={() => setIsPeriodicAvatarActive((v) => !v)}
        onSignIn={() => void handleSignIn()}
        onSignOut={() => void handleSignOut()}
      />

      {aheadSignalAlert && (
        <div
          className={`fixed top-16 md:top-4 left-1/2 -translate-x-1/2 z-50 text-white border rounded-2xl shadow-xl px-4 py-2.5 text-xs md:text-sm flex items-center gap-2.5 pointer-events-none ${
            aheadSignalAlert === 'stop_sign'
              ? 'bg-red-700/95 border-red-400'
              : 'bg-slate-900/95 border-slate-700'
          }`}
        >
          {aheadSignalAlert === 'stop_sign' ? (
            <svg
              width="18"
              height="18"
              viewBox="0 0 20 20"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="shrink-0"
            >
              <polygon
                points="6.5,2 13.5,2 18,6.5 18,13.5 13.5,18 6.5,18 2,13.5 2,6.5"
                fill="#dc2626"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              <text
                x="10"
                y="11.8"
                textAnchor="middle"
                fill="#ffffff"
                fontSize="5"
                fontWeight="800"
                fontFamily="sans-serif"
              >
                PARE
              </text>
            </svg>
          ) : (
            <svg
              width="14"
              height="18"
              viewBox="0 0 12 16"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="shrink-0"
            >
              <rect
                x="1"
                y="0.8"
                width="10"
                height="14.4"
                rx="3"
                fill="#0f172a"
                stroke="#64748b"
                strokeWidth="1"
              />
              <circle cx="6" cy="3.8" r="1.5" fill="#ef4444" />
              <circle cx="6" cy="8" r="1.5" fill="#f59e0b" />
              <circle cx="6" cy="12.2" r="1.5" fill="#22c55e" />
            </svg>
          )}
          <span className="font-semibold whitespace-nowrap">
            {aheadSignalAlert === 'stop_sign'
              ? 'Pare à frente'
              : 'Semáforo à frente'}
          </span>
        </div>
      )}

      {reportToast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-slate-900/92 backdrop-blur-xl text-white border border-slate-700/80 rounded-2xl shadow-2xl px-4 py-2.5 text-xs md:text-sm flex items-center gap-3">
          <span className="font-medium whitespace-nowrap">
            {reportToast.label}
          </span>
          {reportToast.id.startsWith('report-') && (
            <button
              type="button"
              onClick={() => handleRemoveReport(reportToast.id)}
              className="text-amber-400 hover:text-amber-300 font-semibold whitespace-nowrap"
            >
              Desfazer
            </button>
          )}
        </div>
      )}

      {!isNavigating && speedLimitKmh !== null && (
        <div className="fixed top-4 left-4 md:left-[424px] z-20 flex items-center gap-2.5 cartographic-glass rounded-2xl px-2.5 py-2 pointer-events-none">
          <SpeedLimitSign
            limitKmh={speedLimitKmh}
            isExceeded={isIdleSpeedExceeded}
            size="sm"
          />
          {gps.status === 'active' && (
            <div className="pr-1 flex flex-col leading-none">
              <span
                className={`text-base font-bold font-mono-tabular ${
                  isIdleSpeedExceeded
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-slate-900 dark:text-white'
                }`}
              >
                {liveSpeedKmh}
              </span>
              <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                km/h
              </span>
            </div>
          )}
        </div>
      )}

      {isNavigating && selectedRoute ? (
        <NavigationHUD
          route={selectedRoute}
          destination={destination}
          gps={gps}
          activePosition={activePosition}
          currentStepIndex={currentStepIndex}
          onStepChange={handleStepChange}
          voiceEnabled={voiceEnabled}
          onToggleVoice={() => setVoiceEnabled((v) => !v)}
          isSimulating={isSimulating}
          onToggleSimulation={() => {
            setIsSimulating((sim) => !sim);
            setFollowGps(true);
          }}
          onStopNavigation={handleStopNavigation}
          speedLimitKmh={speedLimitKmh}
        />
      ) : (
        <NavigationSidebar
          gps={gps}
          onRetryGps={retryGps}
          origin={origin}
          destination={destination}
          onSelectOrigin={setOrigin}
          onSelectDestination={(loc) => {
            setDestination(loc);
            if (loc) setDestInfoOpen(false);
          }}
          onSwapEndpoints={handleSwapEndpoints}
          onUseGpsOrigin={handleUseGpsOrigin}
          travelMode={travelMode}
          onChangeTravelMode={setTravelMode}
          routeOptions={routeOptions}
          onChangeRouteOptions={(next) =>
            setRouteOptions((prev) => ({...prev, ...next}))
          }
          routes={routes}
          selectedRouteId={selectedRoute?.id ?? null}
          onSelectRoute={setSelectedRouteId}
          isComputingRoute={isComputingRoute}
          routeError={routeError}
          onStartNavigation={handleStartNavigation}
          savedPlaces={savedPlaces}
          onSaveDestination={(cat) => void handleSaveDestination(cat)}
          onRemoveSavedPlace={(id) => void handleRemoveSavedPlace(id)}
          onSelectSavedPlace={(item) => {
            setDestination({
              id: item.id,
              placeId: item.placeId,
              label: item.label,
              address: item.address,
              coordinates: item.coordinates,
            });
          }}
          publicPlaces={publicPlaces}
          placeCategoryFilter={placeCategoryFilter}
          onChangePlaceCategoryFilter={setPlaceCategoryFilter}
          onRouteToPublicPlace={handleRouteToPublicPlace}
          onFocusPublicPlace={handleFocusPublicPlace}
          onFocusAllPublicPlaces={handleFocusAllPublicPlaces}
          onDeletePublicPlace={(id) => void handleDeletePublicPlace(id)}
          biasCenter={biasCenter}
          customRoads={customRoads}
          currentUserId={currentUser?.uid ?? null}
          isDrawingRoad={isDrawingRoad}
          editingRoadId={editingRoadId}
          connectedRoadName={connectedRoadName}
          onSetDrawingRoad={(active) => {
            if (!active && editingRoadId) {
              handleCancelRoadEditor();
            } else {
              if (active) {
                setIsAddingPlace(false);
                setIsAddingRegion(false);
                setIsAddingBuilding(false);
                setIsDrawingWaterway(false);
                setIsAddingCrosswalk(false);
                setIsAddingToll(false);
                setIsAddingRoundabout(false);
                if (!isDrawingRoad) {
                  setDraftRoadRealistic(false);
                }
              }
              if (!active) {
                setConnectedRoadName(null);
                setDraftRoadRealistic(false);
              }
              setIsDrawingRoad(active);
            }
          }}
          draftRoadType={draftRoadType}
          onChangeDraftRoadType={handleChangeDraftRoadType}
          draftRoadName={draftRoadName}
          onChangeDraftRoadName={setDraftRoadName}
          draftSpeedLimit={draftSpeedLimit}
          onChangeDraftSpeedLimit={setDraftSpeedLimit}
          draftRoadOneWay={draftRoadOneWay}
          onChangeDraftRoadOneWay={setDraftRoadOneWay}
          draftRoadRealistic={draftRoadRealistic}
          onChangeDraftRoadRealistic={setDraftRoadRealistic}
          onQuickStartRealisticRoad={handleQuickStartRealisticRoad}
          onReverseDraftRoadPoints={handleReverseDraftRoadPoints}
          draftRoadPoints={draftRoadPoints}
          onAddDraftPointAtCurrentGps={handleAddDraftPointAtCurrentGps}
          onUndoDraftPoint={handleUndoDraftPoint}
          onClearDraftRoad={handleClearDraftRoad}
          onCancelRoadEditor={handleCancelRoadEditor}
          onSaveCustomRoad={() => void handleSaveCustomRoad()}
          onStartEditCustomRoad={handleStartEditCustomRoad}
          onStartBranchFromRoad={(road) => handleStartBranchFromRoad(road)}
          onToggleRoadOneWay={(road) => void handleToggleRoadOneWay(road)}
          onToggleRoadRealistic={(road) => void handleToggleRoadRealistic(road)}
          onFocusCustomRoad={handleFocusCustomRoad}
          onRouteToCustomRoad={handleRouteToCustomRoad}
          onDeleteCustomRoad={(id) => void handleDeleteCustomRoad(id)}
          isAddingPlace={isAddingPlace}
          onToggleAddingPlace={handleToggleAddingPlace}
          onQuickStartPlaza={handleQuickStartPlaza}
          draftPlaceCoords={draftPlaceCoords}
          draftPlaceLabel={draftPlaceLabel}
          onChangeDraftPlaceLabel={setDraftPlaceLabel}
          draftPlaceCategory={draftPlaceCategory}
          onChangeDraftPlaceCategory={setDraftPlaceCategory}
          onUseGpsForPlace={() =>
            setDraftPlaceCoords(gps.coordinates ?? activePosition)
          }
          onSaveNewPlace={() => void handleSaveNewPlace()}
          onCancelAddPlace={handleCancelAddPlace}
          mapRegions={mapRegions}
          regionTypeFilter={regionTypeFilter}
          onChangeRegionTypeFilter={setRegionTypeFilter}
          isAddingRegion={isAddingRegion}
          draftRegionType={draftRegionType}
          draftRegionName={draftRegionName}
          draftRegionCoords={draftRegionCoords}
          draftRegionRadiusMeters={draftRegionRadiusMeters}
          onStartAddRegion={handleStartAddRegion}
          onChangeDraftRegionType={handleChangeDraftRegionType}
          onChangeDraftRegionName={setDraftRegionName}
          onChangeDraftRegionRadiusMeters={setDraftRegionRadiusMeters}
          onUseGpsForRegion={() =>
            setDraftRegionCoords(gps.coordinates ?? activePosition)
          }
          onSaveNewRegion={() => void handleSaveNewRegion()}
          onCancelAddRegion={handleCancelAddRegion}
          onRouteToMapRegion={handleRouteToMapRegion}
          onFocusMapRegion={handleFocusMapRegion}
          onDeleteMapRegion={(id) => void handleDeleteMapRegion(id)}
          mapBuildings={mapBuildings}
          copiedBuilding={copiedBuilding}
          isAddingBuilding={isAddingBuilding}
          isPastingBuilding={isPastingBuilding}
          draftBuildingType={draftBuildingType}
          draftBuildingName={draftBuildingName}
          draftBuildingCoords={draftBuildingCoords}
          draftBuildingWidthMeters={draftBuildingWidthMeters}
          draftBuildingDepthMeters={draftBuildingDepthMeters}
          draftBuildingHeightMeters={draftBuildingHeightMeters}
          draftBuildingRotationDeg={draftBuildingRotationDeg}
          draftBuildingColor={draftBuildingColor}
          onToggleAddingBuilding={handleToggleAddingBuilding}
          onStartPasteBuilding={handleStartPasteBuilding}
          onClearCopiedBuilding={handleClearCopiedBuilding}
          onCopyMapBuilding={handleCopyMapBuilding}
          onCopyCurrentDraftBuilding={handleCopyCurrentDraftBuilding}
          onChangeDraftBuildingType={handleChangeDraftBuildingType}
          onChangeDraftBuildingName={setDraftBuildingName}
          onChangeDraftBuildingWidthMeters={setDraftBuildingWidthMeters}
          onChangeDraftBuildingDepthMeters={setDraftBuildingDepthMeters}
          onChangeDraftBuildingHeightMeters={setDraftBuildingHeightMeters}
          onChangeDraftBuildingRotationDeg={setDraftBuildingRotationDeg}
          onChangeDraftBuildingColor={setDraftBuildingColor}
          onUseGpsForBuilding={() =>
            setDraftBuildingCoords(gps.coordinates ?? activePosition)
          }
          onSaveNewBuilding={() => void handleSaveNewBuilding()}
          onCancelAddBuilding={handleCancelAddBuilding}
          onRouteToMapBuilding={handleRouteToMapBuilding}
          onFocusMapBuilding={handleFocusMapBuilding}
          onDeleteMapBuilding={(id) => void handleDeleteMapBuilding(id)}
          mapWaterways={mapWaterways}
          isDrawingWaterway={isDrawingWaterway}
          draftWaterType={draftWaterType}
          draftWaterName={draftWaterName}
          draftWaterWidthMeters={draftWaterWidthMeters}
          draftWaterPoints={draftWaterPoints}
          onStartAddWaterway={handleStartAddWaterway}
          onChangeDraftWaterType={handleChangeDraftWaterType}
          onChangeDraftWaterName={setDraftWaterName}
          onChangeDraftWaterWidthMeters={setDraftWaterWidthMeters}
          onAddWaterwayPointAtGps={handleAddWaterwayPointAtGps}
          onUndoWaterwayPoint={handleUndoWaterwayPoint}
          onClearDraftWaterway={handleClearDraftWaterway}
          onSaveNewWaterway={() => void handleSaveNewWaterway()}
          onCancelAddWaterway={handleCancelAddWaterway}
          onRouteToMapWaterway={handleRouteToMapWaterway}
          onFocusMapWaterway={handleFocusMapWaterway}
          onDeleteMapWaterway={(id) => void handleDeleteMapWaterway(id)}
          mapCrosswalks={mapCrosswalks}
          isAddingCrosswalk={isAddingCrosswalk}
          draftCrosswalkCoords={draftCrosswalkCoords}
          draftCrosswalkName={draftCrosswalkName}
          draftCrosswalkBearingDeg={draftCrosswalkBearingDeg}
          draftCrosswalkWidthMeters={draftCrosswalkWidthMeters}
          onToggleAddingCrosswalk={handleToggleAddingCrosswalk}
          onChangeDraftCrosswalkName={setDraftCrosswalkName}
          onChangeDraftCrosswalkBearingDeg={setDraftCrosswalkBearingDeg}
          onChangeDraftCrosswalkWidthMeters={setDraftCrosswalkWidthMeters}
          onUseGpsForCrosswalk={() =>
            handlePickCrosswalkCoords(gps.coordinates ?? activePosition)
          }
          onSaveNewCrosswalk={() => void handleSaveNewCrosswalk()}
          onCancelAddCrosswalk={handleCancelAddCrosswalk}
          onRotateMapCrosswalk={(cw) => void handleRotateMapCrosswalk(cw)}
          onFocusMapCrosswalk={handleFocusMapCrosswalk}
          onRouteToMapCrosswalk={handleRouteToMapCrosswalk}
          onDeleteMapCrosswalk={(id) => void handleDeleteMapCrosswalk(id)}
          mapTolls={mapTolls}
          isAddingToll={isAddingToll}
          draftTollCoords={draftTollCoords}
          draftTollName={draftTollName}
          draftTollBearingDeg={draftTollBearingDeg}
          draftTollWidthMeters={draftTollWidthMeters}
          draftTollLanesCount={draftTollLanesCount}
          draftTollFeeAmount={draftTollFeeAmount}
          onToggleAddingToll={handleToggleAddingToll}
          onChangeDraftTollName={setDraftTollName}
          onChangeDraftTollBearingDeg={setDraftTollBearingDeg}
          onChangeDraftTollWidthMeters={setDraftTollWidthMeters}
          onChangeDraftTollLanesCount={setDraftTollLanesCount}
          onChangeDraftTollFeeAmount={setDraftTollFeeAmount}
          onUseGpsForToll={() =>
            handlePickTollCoords(gps.coordinates ?? activePosition)
          }
          onSaveNewToll={() => void handleSaveNewToll()}
          onCancelAddToll={handleCancelAddToll}
          onRotateMapToll={(toll) => void handleRotateMapToll(toll)}
          onFocusMapToll={handleFocusMapToll}
          onRouteToMapToll={handleRouteToMapToll}
          onDeleteMapToll={(id) => void handleDeleteMapToll(id)}
          mapRoundabouts={mapRoundabouts}
          isAddingRoundabout={isAddingRoundabout}
          draftRoundaboutCoords={draftRoundaboutCoords}
          draftRoundaboutName={draftRoundaboutName}
          draftRoundaboutOuterMeters={draftRoundaboutOuterMeters}
          draftRoundaboutInnerMeters={draftRoundaboutInnerMeters}
          draftRoundaboutLanesCount={draftRoundaboutLanesCount}
          onToggleAddingRoundabout={handleToggleAddingRoundabout}
          onChangeDraftRoundaboutName={setDraftRoundaboutName}
          onChangeDraftRoundaboutOuterMeters={handleChangeDraftRoundaboutOuterMeters}
          onChangeDraftRoundaboutInnerMeters={handleChangeDraftRoundaboutInnerMeters}
          onChangeDraftRoundaboutLanesCount={setDraftRoundaboutLanesCount}
          onUseGpsForRoundabout={() =>
            handlePickRoundaboutCoords(gps.coordinates ?? activePosition)
          }
          onSaveNewRoundabout={() => void handleSaveNewRoundabout()}
          onCancelAddRoundabout={handleCancelAddRoundabout}
          onFocusMapRoundabout={handleFocusMapRoundabout}
          onRouteToMapRoundabout={handleRouteToMapRoundabout}
          onDeleteMapRoundabout={(id) => void handleDeleteMapRoundabout(id)}
          mapBridges={mapBridges}
          isAddingBridge={isAddingBridge}
          draftBridgeCoords={draftBridgeCoords}
          draftBridgeName={draftBridgeName}
          draftBridgeType={draftBridgeType}
          draftBridgeBearingDeg={draftBridgeBearingDeg}
          draftBridgeLengthMeters={draftBridgeLengthMeters}
          draftBridgeWidthMeters={draftBridgeWidthMeters}
          draftBridgeClearanceMeters={draftBridgeClearanceMeters}
          onToggleAddingBridge={handleToggleAddingBridge}
          onChangeDraftBridgeName={setDraftBridgeName}
          onChangeDraftBridgeType={handleChangeDraftBridgeType}
          onChangeDraftBridgeBearingDeg={setDraftBridgeBearingDeg}
          onChangeDraftBridgeLengthMeters={setDraftBridgeLengthMeters}
          onChangeDraftBridgeWidthMeters={setDraftBridgeWidthMeters}
          onChangeDraftBridgeClearanceMeters={setDraftBridgeClearanceMeters}
          onUseGpsForBridge={() =>
            handlePickBridgeCoords(gps.coordinates ?? activePosition)
          }
          onSaveNewBridge={() => void handleSaveNewBridge()}
          onCancelAddBridge={handleCancelAddBridge}
          onRotateMapBridge={(bridge) => void handleRotateMapBridge(bridge)}
          onFocusMapBridge={handleFocusMapBridge}
          onRouteToMapBridge={handleRouteToMapBridge}
          onDeleteMapBridge={(id) => void handleDeleteMapBridge(id)}
          mapStreetLights={mapStreetLights}
          isAddingStreetLight={isAddingStreetLight}
          draftStreetLightCoords={draftStreetLightCoords}
          draftStreetLightName={draftStreetLightName}
          draftStreetLightStyle={draftStreetLightStyle}
          draftStreetLightBearingDeg={draftStreetLightBearingDeg}
          draftStreetLightHeightMeters={draftStreetLightHeightMeters}
          isDarkMode={layers.darkMode}
          onToggleDarkMode={() => onUpdateLayers({darkMode: !layers.darkMode})}
          onToggleAddingStreetLight={handleToggleAddingStreetLight}
          onChangeDraftStreetLightName={setDraftStreetLightName}
          onChangeDraftStreetLightStyle={handleChangeDraftStreetLightStyle}
          onChangeDraftStreetLightBearingDeg={setDraftStreetLightBearingDeg}
          onChangeDraftStreetLightHeightMeters={setDraftStreetLightHeightMeters}
          onUseGpsForStreetLight={() =>
            handlePickStreetLightCoords(gps.coordinates ?? activePosition)
          }
          onSaveNewStreetLight={() => void handleSaveNewStreetLight()}
          onCancelAddStreetLight={handleCancelAddStreetLight}
          onRotateMapStreetLight={(light) =>
            void handleRotateMapStreetLight(light)
          }
          onFocusMapStreetLight={handleFocusMapStreetLight}
          onDeleteMapStreetLight={(id) => void handleDeleteMapStreetLight(id)}
        />
      )}

      <MapControlsOverlay
        viewMode={viewMode}
        onChangeViewMode={setViewMode}
        webglSupported={webglSupported}
        mapControllerRef={mapControllerRef}
        selectedRoute={selectedRoute}
        activePosition={activePosition}
        destinationCoords={destination?.coordinates ?? null}
        gps={gps}
        followGps={followGps}
        onRecenterGps={handleRecenterGps}
        layers={layers}
        onUpdateLayers={onUpdateLayers}
        isNavigating={isNavigating}
        onReportIncident={handleReportIncident}
        isDrawingRoad={isDrawingRoad}
        isDrawingRealisticRoad={draftRoadRealistic}
        onToggleDrawingRoad={() => {
          if (isDrawingRoad && editingRoadId) {
            handleCancelRoadEditor();
          } else if (isDrawingRoad && draftRoadRealistic) {
            setIsAddingPlace(false);
            setIsAddingRegion(false);
            setIsAddingBuilding(false);
            setIsDrawingWaterway(false);
            setIsAddingCrosswalk(false);
            setIsAddingToll(false);
            setIsAddingRoundabout(false);
            setIsAddingBridge(false);
            setIsAddingStreetLight(false);
            setDraftRoadRealistic(false);
          } else {
            setIsAddingPlace(false);
            setIsAddingRegion(false);
            setIsAddingBuilding(false);
            setIsDrawingWaterway(false);
            setIsAddingCrosswalk(false);
            setIsAddingToll(false);
            setIsAddingRoundabout(false);
            setIsAddingBridge(false);
            setIsAddingStreetLight(false);
            setDraftRoadRealistic(false);
            setIsDrawingRoad((d) => !d);
          }
        }}
        onQuickStartRealisticRoad={handleQuickStartRealisticRoad}
        isAddingPlace={isAddingPlace}
        draftPlaceCategory={draftPlaceCategory}
        onToggleAddingPlace={handleToggleAddingPlace}
        onQuickStartPlaza={handleQuickStartPlaza}
        isAddingRegion={isAddingRegion}
        draftRegionType={draftRegionType}
        onQuickStartRegion={handleStartAddRegion}
        onCancelAddRegion={handleCancelAddRegion}
        isAddingBuilding={isAddingBuilding}
        isPastingBuilding={isPastingBuilding}
        copiedBuildingName={copiedBuilding?.name ?? null}
        onToggleAddingBuilding={handleToggleAddingBuilding}
        onStartPasteBuilding={handleStartPasteBuilding}
        isDrawingWaterway={isDrawingWaterway}
        draftWaterType={draftWaterType}
        onQuickStartWaterway={handleStartAddWaterway}
        onCancelAddWaterway={handleCancelAddWaterway}
        isAddingCrosswalk={isAddingCrosswalk}
        onToggleAddingCrosswalk={handleToggleAddingCrosswalk}
        isAddingToll={isAddingToll}
        onToggleAddingToll={handleToggleAddingToll}
        isAddingRoundabout={isAddingRoundabout}
        onToggleAddingRoundabout={handleToggleAddingRoundabout}
        isAddingBridge={isAddingBridge}
        onToggleAddingBridge={handleToggleAddingBridge}
        isAddingStreetLight={isAddingStreetLight}
        onToggleAddingStreetLight={handleToggleAddingStreetLight}
        vehicleCursor={vehicleCursor}
        onToggleVehicleCursor={handleToggleVehicleCursor}
      />
    </div>
  );
}

export default function App() {
  const lastScheduleNightRef = useRef<boolean>(isNightSchedule());
  const [layers, setLayers] = useState<MapLayerSettings>(() => ({
    traffic: true,
    transit: false,
    bicycling: false,
    mapType: 'roadmap',
    darkMode: isNightSchedule(),
  }));

  useEffect(() => {
    let boundaryTimerId: number | null = null;

    const syncScheduledTheme = () => {
      const nowNight = isNightSchedule();
      if (nowNight !== lastScheduleNightRef.current) {
        lastScheduleNightRef.current = nowNight;
        setLayers((prev) => ({...prev, darkMode: nowNight}));
      }
    };

    const scheduleNextBoundary = () => {
      if (boundaryTimerId !== null) {
        window.clearTimeout(boundaryTimerId);
      }
      boundaryTimerId = window.setTimeout(() => {
        syncScheduledTheme();
        scheduleNextBoundary();
      }, getMillisUntilNextThemeBoundary());
    };

    syncScheduledTheme();
    scheduleNextBoundary();

    const intervalId = window.setInterval(syncScheduledTheme, 30000);
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        syncScheduledTheme();
        scheduleNextBoundary();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);

    return () => {
      if (boundaryTimerId !== null) {
        window.clearTimeout(boundaryTimerId);
      }
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
    };
  }, []);

  return (
    <ErrorBoundary>
      <div className="h-dvh w-screen flex flex-col overflow-hidden bg-slate-100 dark:bg-slate-950">
        <div className="flex-1 min-h-0 relative">
          <GpsWorkspace
            layers={layers}
            onUpdateLayers={(next) =>
              setLayers((prev) => ({...prev, ...next}))
            }
          />
        </div>
      </div>
    </ErrorBoundary>
  );
}
