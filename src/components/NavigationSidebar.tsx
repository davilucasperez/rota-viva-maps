import {useEffect, useState} from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  ArrowUpDown,
  Bike,
  Bookmark,
  Briefcase,
  Building2,
  Bus,
  Car,
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardPaste,
  Compass,
  Copy,
  Eye,
  Footprints,
  GitBranch,
  Globe,
  Home,
  Loader2,
  MapPin,
  Navigation,
  Pencil,
  Plus,
  RotateCw,
  Route,
  Trash2,
  Undo2,
  Waves,
  X,
} from 'lucide-react';
import {
  AnyPlaceCategory,
  BridgeStyleType,
  BuildingStyleType,
  ComputedRouteInfo,
  CopiedBuildingTemplate,
  Coordinates,
  CustomRoad,
  CustomRoadType,
  GpsPositionState,
  LocationEndpoint,
  MapBridgeItem,
  MapBuildingItem,
  MapCrosswalkItem,
  MapRegionItem,
  MapRegionType,
  MapRoundaboutItem,
  MapStreetLightItem,
  MapTollItem,
  MapWaterwayItem,
  PublicPlaceCategory,
  PublicPlaceItem,
  RouteOptions,
  SavedPlaceItem,
  StreetLightStyleType,
  TravelModeOption,
  WaterwayType,
} from '../types/gps';
import {
  BUILDING_COLOR_PRESETS,
  BUILDING_STYLE_META,
  BUILDING_STYLE_TYPES,
} from '../utils/mapBuildings';
import {
  CUSTOM_ROAD_META,
  CUSTOM_ROAD_TYPES,
  computePolylineLengthMeters,
  formatCustomRoadFullName,
  stripRoadTypePrefix,
} from '../utils/customRoads';
import {MAP_REGION_META, MAP_REGION_TYPES} from '../utils/mapRegions';
import {formatTollFeeBrl} from '../utils/mapTolls';
import {BRIDGE_STYLE_META, BRIDGE_STYLE_TYPES} from '../utils/mapBridges';
import {
  STREET_LIGHT_STYLE_META,
  STREET_LIGHT_STYLE_TYPES,
} from '../utils/mapStreetLights';
import {WATERWAY_META, WATERWAY_TYPES} from '../utils/mapWaterways';
import {
  PLACE_CATEGORY_META,
  PRIVATE_PLACE_CATEGORIES,
  PUBLIC_PLACE_CATEGORIES,
  isPublicPlaceCategory,
} from '../utils/placeCategories';
import {
  formatCoordinates,
  formatDistance,
  formatEtaClock,
} from '../utils/formatters';
import {ManeuverIcon} from './ManeuverIcon';
import {PlaceSearchInput} from './PlaceSearchInput';

interface NavigationSidebarProps {
  gps: GpsPositionState;
  onRetryGps: () => void;
  origin: LocationEndpoint | null;
  destination: LocationEndpoint | null;
  onSelectOrigin: (loc: LocationEndpoint | null) => void;
  onSelectDestination: (loc: LocationEndpoint | null) => void;
  onSwapEndpoints: () => void;
  onUseGpsOrigin: () => void;
  travelMode: TravelModeOption;
  onChangeTravelMode: (mode: TravelModeOption) => void;
  routeOptions: RouteOptions;
  onChangeRouteOptions: (next: Partial<RouteOptions>) => void;
  routes: ComputedRouteInfo[];
  selectedRouteId: string | null;
  onSelectRoute: (id: string) => void;
  isComputingRoute: boolean;
  routeError: string | null;
  onStartNavigation: () => void;
  savedPlaces: SavedPlaceItem[];
  onSaveDestination: (category: 'home' | 'work' | 'favorite') => void;
  onRemoveSavedPlace: (id: string) => void;
  onSelectSavedPlace: (item: SavedPlaceItem) => void;
  publicPlaces: PublicPlaceItem[];
  placeCategoryFilter: PublicPlaceCategory | 'all';
  onChangePlaceCategoryFilter: (cat: PublicPlaceCategory | 'all') => void;
  onRouteToPublicPlace: (item: PublicPlaceItem) => void;
  onFocusPublicPlace: (item: PublicPlaceItem) => void;
  onFocusAllPublicPlaces: () => void;
  onDeletePublicPlace: (id: string) => void;
  biasCenter: Coordinates | null;
  customRoads: CustomRoad[];
  currentUserId?: string | null;
  isDrawingRoad: boolean;
  editingRoadId?: string | null;
  connectedRoadName?: string | null;
  onSetDrawingRoad: (active: boolean) => void;
  draftRoadType: CustomRoadType;
  onChangeDraftRoadType: (type: CustomRoadType) => void;
  draftRoadName: string;
  onChangeDraftRoadName: (name: string) => void;
  draftSpeedLimit: number;
  onChangeDraftSpeedLimit: (speed: number) => void;
  draftRoadOneWay: boolean;
  onChangeDraftRoadOneWay: (oneWay: boolean) => void;
  draftRoadRealistic: boolean;
  onChangeDraftRoadRealistic: (realistic: boolean) => void;
  onQuickStartRealisticRoad: () => void;
  onReverseDraftRoadPoints: () => void;
  draftRoadPoints: Coordinates[];
  onAddDraftPointAtCurrentGps: () => void;
  onUndoDraftPoint: () => void;
  onClearDraftRoad: () => void;
  onCancelRoadEditor: () => void;
  onSaveCustomRoad: () => void;
  onStartEditCustomRoad: (road: CustomRoad) => void;
  onStartBranchFromRoad: (road: CustomRoad) => void;
  onToggleRoadOneWay: (road: CustomRoad) => void;
  onToggleRoadRealistic: (road: CustomRoad) => void;
  onFocusCustomRoad: (road: CustomRoad) => void;
  onRouteToCustomRoad: (road: CustomRoad) => void;
  onDeleteCustomRoad: (id: string) => void;
  isAddingPlace: boolean;
  onToggleAddingPlace: () => void;
  onQuickStartPlaza: () => void;
  draftPlaceCoords: Coordinates | null;
  draftPlaceLabel: string;
  onChangeDraftPlaceLabel: (label: string) => void;
  draftPlaceCategory: AnyPlaceCategory;
  onChangeDraftPlaceCategory: (category: AnyPlaceCategory) => void;
  onUseGpsForPlace: () => void;
  onSaveNewPlace: () => void;
  onCancelAddPlace: () => void;
  mapRegions: MapRegionItem[];
  regionTypeFilter: MapRegionType | 'all';
  onChangeRegionTypeFilter: (filter: MapRegionType | 'all') => void;
  isAddingRegion: boolean;
  draftRegionType: MapRegionType;
  draftRegionName: string;
  draftRegionCoords: Coordinates | null;
  draftRegionRadiusMeters: number;
  onStartAddRegion: (type: MapRegionType) => void;
  onChangeDraftRegionType: (type: MapRegionType) => void;
  onChangeDraftRegionName: (name: string) => void;
  onChangeDraftRegionRadiusMeters: (radius: number) => void;
  onUseGpsForRegion: () => void;
  onSaveNewRegion: () => void;
  onCancelAddRegion: () => void;
  onRouteToMapRegion: (region: MapRegionItem) => void;
  onFocusMapRegion: (region: MapRegionItem) => void;
  onDeleteMapRegion: (id: string) => void;
  mapBuildings: MapBuildingItem[];
  copiedBuilding: CopiedBuildingTemplate | null;
  isAddingBuilding: boolean;
  isPastingBuilding: boolean;
  draftBuildingType: BuildingStyleType;
  draftBuildingName: string;
  draftBuildingCoords: Coordinates | null;
  draftBuildingWidthMeters: number;
  draftBuildingDepthMeters: number;
  draftBuildingHeightMeters: number;
  draftBuildingRotationDeg: number;
  draftBuildingColor: string;
  onToggleAddingBuilding: () => void;
  onStartPasteBuilding: () => void;
  onClearCopiedBuilding: () => void;
  onCopyMapBuilding: (building: MapBuildingItem) => void;
  onCopyCurrentDraftBuilding: () => void;
  onChangeDraftBuildingType: (type: BuildingStyleType) => void;
  onChangeDraftBuildingName: (name: string) => void;
  onChangeDraftBuildingWidthMeters: (width: number) => void;
  onChangeDraftBuildingDepthMeters: (depth: number) => void;
  onChangeDraftBuildingHeightMeters: (height: number) => void;
  onChangeDraftBuildingRotationDeg: (deg: number) => void;
  onChangeDraftBuildingColor: (color: string) => void;
  onUseGpsForBuilding: () => void;
  onSaveNewBuilding: () => void;
  onCancelAddBuilding: () => void;
  onRouteToMapBuilding: (building: MapBuildingItem) => void;
  onFocusMapBuilding: (building: MapBuildingItem) => void;
  onDeleteMapBuilding: (id: string) => void;
  mapWaterways: MapWaterwayItem[];
  isDrawingWaterway: boolean;
  draftWaterType: WaterwayType;
  draftWaterName: string;
  draftWaterWidthMeters: number;
  draftWaterPoints: Coordinates[];
  onStartAddWaterway: (type: WaterwayType) => void;
  onChangeDraftWaterType: (type: WaterwayType) => void;
  onChangeDraftWaterName: (name: string) => void;
  onChangeDraftWaterWidthMeters: (width: number) => void;
  onAddWaterwayPointAtGps: () => void;
  onUndoWaterwayPoint: () => void;
  onClearDraftWaterway: () => void;
  onSaveNewWaterway: () => void;
  onCancelAddWaterway: () => void;
  onRouteToMapWaterway: (waterway: MapWaterwayItem) => void;
  onFocusMapWaterway: (waterway: MapWaterwayItem) => void;
  onDeleteMapWaterway: (id: string) => void;
  mapCrosswalks: MapCrosswalkItem[];
  isAddingCrosswalk: boolean;
  draftCrosswalkCoords: Coordinates | null;
  draftCrosswalkName: string;
  draftCrosswalkBearingDeg: number;
  draftCrosswalkWidthMeters: number;
  onToggleAddingCrosswalk: () => void;
  onChangeDraftCrosswalkName: (name: string) => void;
  onChangeDraftCrosswalkBearingDeg: (deg: number) => void;
  onChangeDraftCrosswalkWidthMeters: (width: number) => void;
  onUseGpsForCrosswalk: () => void;
  onSaveNewCrosswalk: () => void;
  onCancelAddCrosswalk: () => void;
  onRotateMapCrosswalk: (cw: MapCrosswalkItem) => void;
  onFocusMapCrosswalk: (cw: MapCrosswalkItem) => void;
  onRouteToMapCrosswalk: (cw: MapCrosswalkItem) => void;
  onDeleteMapCrosswalk: (id: string) => void;
  mapTolls: MapTollItem[];
  isAddingToll: boolean;
  draftTollCoords: Coordinates | null;
  draftTollName: string;
  draftTollBearingDeg: number;
  draftTollWidthMeters: number;
  draftTollLanesCount: number;
  draftTollFeeAmount: number;
  onToggleAddingToll: () => void;
  onChangeDraftTollName: (name: string) => void;
  onChangeDraftTollBearingDeg: (deg: number) => void;
  onChangeDraftTollWidthMeters: (width: number) => void;
  onChangeDraftTollLanesCount: (lanes: number) => void;
  onChangeDraftTollFeeAmount: (fee: number) => void;
  onUseGpsForToll: () => void;
  onSaveNewToll: () => void;
  onCancelAddToll: () => void;
  onRotateMapToll: (toll: MapTollItem) => void;
  onFocusMapToll: (toll: MapTollItem) => void;
  onRouteToMapToll: (toll: MapTollItem) => void;
  onDeleteMapToll: (id: string) => void;
  mapRoundabouts: MapRoundaboutItem[];
  isAddingRoundabout: boolean;
  draftRoundaboutCoords: Coordinates | null;
  draftRoundaboutName: string;
  draftRoundaboutOuterMeters: number;
  draftRoundaboutInnerMeters: number;
  draftRoundaboutLanesCount: number;
  onToggleAddingRoundabout: () => void;
  onChangeDraftRoundaboutName: (name: string) => void;
  onChangeDraftRoundaboutOuterMeters: (outer: number) => void;
  onChangeDraftRoundaboutInnerMeters: (inner: number) => void;
  onChangeDraftRoundaboutLanesCount: (lanes: number) => void;
  onUseGpsForRoundabout: () => void;
  onSaveNewRoundabout: () => void;
  onCancelAddRoundabout: () => void;
  onFocusMapRoundabout: (rb: MapRoundaboutItem) => void;
  onRouteToMapRoundabout: (rb: MapRoundaboutItem) => void;
  onDeleteMapRoundabout: (id: string) => void;
  mapBridges: MapBridgeItem[];
  isAddingBridge: boolean;
  draftBridgeCoords: Coordinates | null;
  draftBridgeName: string;
  draftBridgeType: BridgeStyleType;
  draftBridgeBearingDeg: number;
  draftBridgeLengthMeters: number;
  draftBridgeWidthMeters: number;
  draftBridgeClearanceMeters: number;
  onToggleAddingBridge: () => void;
  onChangeDraftBridgeName: (name: string) => void;
  onChangeDraftBridgeType: (type: BridgeStyleType) => void;
  onChangeDraftBridgeBearingDeg: (deg: number) => void;
  onChangeDraftBridgeLengthMeters: (length: number) => void;
  onChangeDraftBridgeWidthMeters: (width: number) => void;
  onChangeDraftBridgeClearanceMeters: (clearance: number) => void;
  onUseGpsForBridge: () => void;
  onSaveNewBridge: () => void;
  onCancelAddBridge: () => void;
  onRotateMapBridge: (bridge: MapBridgeItem) => void;
  onFocusMapBridge: (bridge: MapBridgeItem) => void;
  onRouteToMapBridge: (bridge: MapBridgeItem) => void;
  onDeleteMapBridge: (id: string) => void;
  mapStreetLights: MapStreetLightItem[];
  isAddingStreetLight: boolean;
  draftStreetLightCoords: Coordinates | null;
  draftStreetLightName: string;
  draftStreetLightStyle: StreetLightStyleType;
  draftStreetLightBearingDeg: number;
  draftStreetLightHeightMeters: number;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  onToggleAddingStreetLight: () => void;
  onChangeDraftStreetLightName: (name: string) => void;
  onChangeDraftStreetLightStyle: (style: StreetLightStyleType) => void;
  onChangeDraftStreetLightBearingDeg: (deg: number) => void;
  onChangeDraftStreetLightHeightMeters: (height: number) => void;
  onUseGpsForStreetLight: () => void;
  onSaveNewStreetLight: () => void;
  onCancelAddStreetLight: () => void;
  onRotateMapStreetLight: (light: MapStreetLightItem) => void;
  onFocusMapStreetLight: (light: MapStreetLightItem) => void;
  onDeleteMapStreetLight: (id: string) => void;
}

const TRAVEL_MODES: {
  id: TravelModeOption;
  label: string;
  Icon: typeof Car;
}[] = [
  {id: 'DRIVING', label: 'Carro', Icon: Car},
  {id: 'TWO_WHEELER', label: 'Moto', Icon: Compass},
  {id: 'WALKING', label: 'A pé', Icon: Footprints},
  {id: 'BICYCLING', label: 'Bike', Icon: Bike},
  {id: 'TRANSIT', label: 'Ônibus', Icon: Bus},
];

export function NavigationSidebar({
  gps,
  onRetryGps,
  origin,
  destination,
  onSelectOrigin,
  onSelectDestination,
  onSwapEndpoints,
  onUseGpsOrigin,
  travelMode,
  onChangeTravelMode,
  routeOptions,
  onChangeRouteOptions,
  routes,
  selectedRouteId,
  onSelectRoute,
  isComputingRoute,
  routeError,
  onStartNavigation,
  savedPlaces,
  onSaveDestination,
  onRemoveSavedPlace,
  onSelectSavedPlace,
  publicPlaces,
  placeCategoryFilter,
  onChangePlaceCategoryFilter,
  onRouteToPublicPlace,
  onFocusPublicPlace,
  onFocusAllPublicPlaces,
  onDeletePublicPlace,
  biasCenter,
  customRoads,
  currentUserId = null,
  isDrawingRoad,
  editingRoadId = null,
  connectedRoadName = null,
  onSetDrawingRoad,
  draftRoadType,
  onChangeDraftRoadType,
  draftRoadName,
  onChangeDraftRoadName,
  draftSpeedLimit,
  onChangeDraftSpeedLimit,
  draftRoadOneWay,
  onChangeDraftRoadOneWay,
  draftRoadRealistic,
  onChangeDraftRoadRealistic,
  onQuickStartRealisticRoad,
  onReverseDraftRoadPoints,
  draftRoadPoints,
  onAddDraftPointAtCurrentGps,
  onUndoDraftPoint,
  onClearDraftRoad,
  onCancelRoadEditor,
  onSaveCustomRoad,
  onStartEditCustomRoad,
  onStartBranchFromRoad,
  onToggleRoadOneWay,
  onToggleRoadRealistic,
  onFocusCustomRoad,
  onRouteToCustomRoad,
  onDeleteCustomRoad,
  isAddingPlace,
  onToggleAddingPlace,
  onQuickStartPlaza,
  draftPlaceCoords,
  draftPlaceLabel,
  onChangeDraftPlaceLabel,
  draftPlaceCategory,
  onChangeDraftPlaceCategory,
  onUseGpsForPlace,
  onSaveNewPlace,
  onCancelAddPlace,
  mapRegions,
  regionTypeFilter,
  onChangeRegionTypeFilter,
  isAddingRegion,
  draftRegionType,
  draftRegionName,
  draftRegionCoords,
  draftRegionRadiusMeters,
  onStartAddRegion,
  onChangeDraftRegionType,
  onChangeDraftRegionName,
  onChangeDraftRegionRadiusMeters,
  onUseGpsForRegion,
  onSaveNewRegion,
  onCancelAddRegion,
  onRouteToMapRegion,
  onFocusMapRegion,
  onDeleteMapRegion,
  mapBuildings,
  copiedBuilding,
  isAddingBuilding,
  isPastingBuilding,
  draftBuildingType,
  draftBuildingName,
  draftBuildingCoords,
  draftBuildingWidthMeters,
  draftBuildingDepthMeters,
  draftBuildingHeightMeters,
  draftBuildingRotationDeg,
  draftBuildingColor,
  onToggleAddingBuilding,
  onStartPasteBuilding,
  onClearCopiedBuilding,
  onCopyMapBuilding,
  onCopyCurrentDraftBuilding,
  onChangeDraftBuildingType,
  onChangeDraftBuildingName,
  onChangeDraftBuildingWidthMeters,
  onChangeDraftBuildingDepthMeters,
  onChangeDraftBuildingHeightMeters,
  onChangeDraftBuildingRotationDeg,
  onChangeDraftBuildingColor,
  onUseGpsForBuilding,
  onSaveNewBuilding,
  onCancelAddBuilding,
  onRouteToMapBuilding,
  onFocusMapBuilding,
  onDeleteMapBuilding,
  mapWaterways,
  isDrawingWaterway,
  draftWaterType,
  draftWaterName,
  draftWaterWidthMeters,
  draftWaterPoints,
  onStartAddWaterway,
  onChangeDraftWaterType,
  onChangeDraftWaterName,
  onChangeDraftWaterWidthMeters,
  onAddWaterwayPointAtGps,
  onUndoWaterwayPoint,
  onClearDraftWaterway,
  onSaveNewWaterway,
  onCancelAddWaterway,
  onRouteToMapWaterway,
  onFocusMapWaterway,
  onDeleteMapWaterway,
  mapCrosswalks,
  isAddingCrosswalk,
  draftCrosswalkCoords,
  draftCrosswalkName,
  draftCrosswalkBearingDeg,
  draftCrosswalkWidthMeters,
  onToggleAddingCrosswalk,
  onChangeDraftCrosswalkName,
  onChangeDraftCrosswalkBearingDeg,
  onChangeDraftCrosswalkWidthMeters,
  onUseGpsForCrosswalk,
  onSaveNewCrosswalk,
  onCancelAddCrosswalk,
  onRotateMapCrosswalk,
  onFocusMapCrosswalk,
  onRouteToMapCrosswalk,
  onDeleteMapCrosswalk,
  mapTolls,
  isAddingToll,
  draftTollCoords,
  draftTollName,
  draftTollBearingDeg,
  draftTollWidthMeters,
  draftTollLanesCount,
  draftTollFeeAmount,
  onToggleAddingToll,
  onChangeDraftTollName,
  onChangeDraftTollBearingDeg,
  onChangeDraftTollWidthMeters,
  onChangeDraftTollLanesCount,
  onChangeDraftTollFeeAmount,
  onUseGpsForToll,
  onSaveNewToll,
  onCancelAddToll,
  onRotateMapToll,
  onFocusMapToll,
  onRouteToMapToll,
  onDeleteMapToll,
  mapRoundabouts,
  isAddingRoundabout,
  draftRoundaboutCoords,
  draftRoundaboutName,
  draftRoundaboutOuterMeters,
  draftRoundaboutInnerMeters,
  draftRoundaboutLanesCount,
  onToggleAddingRoundabout,
  onChangeDraftRoundaboutName,
  onChangeDraftRoundaboutOuterMeters,
  onChangeDraftRoundaboutInnerMeters,
  onChangeDraftRoundaboutLanesCount,
  onUseGpsForRoundabout,
  onSaveNewRoundabout,
  onCancelAddRoundabout,
  onFocusMapRoundabout,
  onRouteToMapRoundabout,
  onDeleteMapRoundabout,
  mapBridges,
  isAddingBridge,
  draftBridgeCoords,
  draftBridgeName,
  draftBridgeType,
  draftBridgeBearingDeg,
  draftBridgeLengthMeters,
  draftBridgeWidthMeters,
  draftBridgeClearanceMeters,
  onToggleAddingBridge,
  onChangeDraftBridgeName,
  onChangeDraftBridgeType,
  onChangeDraftBridgeBearingDeg,
  onChangeDraftBridgeLengthMeters,
  onChangeDraftBridgeWidthMeters,
  onChangeDraftBridgeClearanceMeters,
  onUseGpsForBridge,
  onSaveNewBridge,
  onCancelAddBridge,
  onRotateMapBridge,
  onFocusMapBridge,
  onRouteToMapBridge,
  onDeleteMapBridge,
  mapStreetLights,
  isAddingStreetLight,
  draftStreetLightCoords,
  draftStreetLightName,
  draftStreetLightStyle,
  draftStreetLightBearingDeg,
  draftStreetLightHeightMeters,
  isDarkMode,
  onToggleDarkMode,
  onToggleAddingStreetLight,
  onChangeDraftStreetLightName,
  onChangeDraftStreetLightStyle,
  onChangeDraftStreetLightBearingDeg,
  onChangeDraftStreetLightHeightMeters,
  onUseGpsForStreetLight,
  onSaveNewStreetLight,
  onCancelAddStreetLight,
  onRotateMapStreetLight,
  onFocusMapStreetLight,
  onDeleteMapStreetLight,
}: NavigationSidebarProps) {
  const [activeTab, setActiveTab] = useState<
    'routes' | 'roads' | 'saved' | 'regions' | 'buildings' | 'waterways'
  >('routes');
  const [waterwayFilter, setWaterwayFilter] = useState<WaterwayType | 'all'>(
    'all'
  );
  const [showSteps, setShowSteps] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState(true);

  useEffect(() => {
    if (
      isDrawingRoad ||
      isAddingCrosswalk ||
      isAddingToll ||
      isAddingRoundabout ||
      isAddingBridge ||
      isAddingStreetLight
    ) {
      setActiveTab('roads');
    }
  }, [
    isDrawingRoad,
    isAddingCrosswalk,
    isAddingToll,
    isAddingRoundabout,
    isAddingBridge,
    isAddingStreetLight,
  ]);

  useEffect(() => {
    if (isAddingPlace) {
      setActiveTab('saved');
    }
  }, [isAddingPlace]);

  useEffect(() => {
    if (isAddingRegion) {
      setActiveTab('regions');
    }
  }, [isAddingRegion]);

  useEffect(() => {
    if (isAddingBuilding) {
      setActiveTab('buildings');
    }
  }, [isAddingBuilding]);

  useEffect(() => {
    if (isDrawingWaterway) {
      setActiveTab('waterways');
    }
  }, [isDrawingWaterway]);

  useEffect(() => {
    if (
      destination?.id &&
      !isDrawingRoad &&
      !isAddingCrosswalk &&
      !isAddingPlace &&
      !isAddingRegion &&
      !isAddingBuilding &&
      !isDrawingWaterway
    ) {
      setActiveTab('routes');
    }
  }, [
    destination?.id,
    isDrawingRoad,
    isAddingCrosswalk,
    isAddingPlace,
    isAddingRegion,
    isAddingBuilding,
    isDrawingWaterway,
  ]);

  const selectedRoute =
    routes.find((r) => r.id === selectedRouteId) ?? routes[0] ?? null;

  const draftMeta = CUSTOM_ROAD_META[draftRoadType] ?? CUSTOM_ROAD_META.rua;
  const draftLengthMeters = computePolylineLengthMeters(draftRoadPoints);
  const previewFullRoadName = formatCustomRoadFullName(
    draftRoadType,
    draftRoadName
  );
  const canSaveDraft =
    draftRoadPoints.length >= 2 && previewFullRoadName.length > 0;

  const gpsStatusText =
    gps.status === 'active'
      ? 'GPS ativo'
      : gps.status === 'requesting'
        ? 'Buscando sinal GPS...'
        : gps.status === 'denied'
          ? 'GPS bloqueado'
          : 'GPS indisponível';

  return (
    <aside
      aria-label="Painel de navegação GPS"
      className={`fixed z-30 left-3 right-3 bottom-3 md:bottom-4 md:top-4 md:left-4 md:right-auto md:w-[404px] flex flex-col cartographic-glass rounded-[22px] overflow-hidden transition-all ${
        mobileExpanded ? 'max-h-[72dvh] md:max-h-none' : 'max-h-[144px] md:max-h-none'
      }`}
    >
      {/* Header */}
      <div className="px-4 pt-3.5 pb-3 border-b border-slate-200/75 dark:border-slate-800/80 flex items-center justify-between gap-3 shrink-0 bg-gradient-to-b from-slate-50/60 to-transparent dark:from-slate-800/30">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-500 to-blue-700 text-white flex items-center justify-center shrink-0 shadow-md shadow-sky-500/25 ring-1 ring-white/25">
            <Navigation className="w-4 h-4" />
          </div>
          <div className="flex items-baseline gap-1 min-w-0">
            <span className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
              RotaViva
            </span>
            <span className="text-xs font-bold tracking-wider uppercase text-sky-600 dark:text-sky-400 whitespace-nowrap">
              GPS
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {gps.status === 'denied' || gps.status === 'error' ? (
            <button
              type="button"
              onClick={onRetryGps}
              className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:text-sky-700 dark:hover:text-sky-300 hover:underline whitespace-nowrap min-h-[34px] px-1.5"
            >
              Ativar GPS
            </button>
          ) : (
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
              {gpsStatusText}
            </span>
          )}

          <button
            type="button"
            onClick={() => setMobileExpanded((e) => !e)}
            aria-label={mobileExpanded ? 'Recolher painel' : 'Expandir painel'}
            className="md:hidden min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {mobileExpanded ? (
              <ChevronDown className="w-5 h-5" />
            ) : (
              <ChevronUp className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

      {/* Origin & Destination Inputs */}
      <div className="px-4 pt-3 pb-3 space-y-2.5 border-b border-slate-200/75 dark:border-slate-800/80 shrink-0">
        <div className="flex items-center gap-2">
          <div className="flex-1 space-y-2 min-w-0">
            <PlaceSearchInput
              label="Origem"
              placeholder="Ponto de partida, lugar, bairro ou via"
              value={origin}
              onSelect={onSelectOrigin}
              biasCenter={biasCenter}
              customRoads={customRoads}
              savedPlaces={savedPlaces}
              publicPlaces={publicPlaces}
              mapRegions={mapRegions}
              mapBuildings={mapBuildings}
              mapWaterways={mapWaterways}
              allowUseGps
              gpsAvailable={Boolean(gps.coordinates)}
              onUseGps={onUseGpsOrigin}
              leadingDotColor="sky"
            />
            <PlaceSearchInput
              label="Destino"
              placeholder="Buscar lugar, 3D, rio/lago, bairro ou rua..."
              value={destination}
              onSelect={(loc) => {
                onSelectDestination(loc);
                if (loc) setActiveTab('routes');
              }}
              biasCenter={biasCenter}
              customRoads={customRoads}
              savedPlaces={savedPlaces}
              publicPlaces={publicPlaces}
              mapRegions={mapRegions}
              mapBuildings={mapBuildings}
              mapWaterways={mapWaterways}
              leadingDotColor="rose"
            />
          </div>

          <button
            type="button"
            onClick={onSwapEndpoints}
            aria-label="Inverter origem e destino"
            title="Inverter origem e destino"
            className="w-10 h-10 flex items-center justify-center rounded-xl bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200/85 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:border-sky-400 hover:text-sky-600 dark:hover:text-sky-400 hover:bg-white dark:hover:bg-slate-800 transition-all shrink-0"
          >
            <ArrowUpDown className="w-4 h-4" />
          </button>
        </div>

        {/* Travel Mode Segmented Control */}
        <div className="grid grid-cols-5 gap-1 bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/60 p-1 rounded-xl">
          {TRAVEL_MODES.map(({id, label, Icon}) => {
            const active = travelMode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChangeTravelMode(id)}
                className={`min-h-[36px] px-1.5 rounded-lg flex items-center justify-center gap-1 text-xs font-semibold whitespace-nowrap transition-all ${
                  active
                    ? 'bg-white dark:bg-slate-700 text-sky-600 dark:text-sky-300 shadow-sm ring-1 ring-slate-900/5 dark:ring-white/10'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>

        {/* Section Navigation Tabs (Quiet Architectural Tray) */}
        <div className="grid grid-cols-3 gap-1 bg-slate-100/75 dark:bg-slate-800/55 border border-slate-200/70 dark:border-slate-700/55 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('routes')}
            className={`min-h-[34px] px-2 text-[11px] font-semibold rounded-lg whitespace-nowrap transition-all ${
              activeTab === 'routes'
                ? 'bg-white dark:bg-slate-700/90 text-sky-700 dark:text-sky-300 shadow-sm ring-1 ring-sky-500/25'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-white/60 dark:hover:bg-slate-800/70'
            }`}
          >
            Rotas
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('roads')}
            className={`min-h-[34px] px-2 text-[11px] font-semibold rounded-lg whitespace-nowrap transition-all ${
              activeTab === 'roads'
                ? 'bg-sky-600 text-white shadow-sm shadow-sky-600/25'
                : 'text-slate-600 dark:text-slate-400 hover:text-sky-700 dark:hover:text-sky-300 hover:bg-white/60 dark:hover:bg-slate-800/70'
            }`}
          >
            Ruas{' '}
            <span className="font-mono-tabular opacity-80">
              ({customRoads.length})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('saved')}
            className={`min-h-[34px] px-2 text-[11px] font-semibold rounded-lg whitespace-nowrap transition-all ${
              activeTab === 'saved'
                ? 'bg-rose-600 text-white shadow-sm shadow-rose-600/25'
                : 'text-slate-600 dark:text-slate-400 hover:text-rose-700 dark:hover:text-rose-300 hover:bg-white/60 dark:hover:bg-slate-800/70'
            }`}
          >
            Lugares{' '}
            <span className="font-mono-tabular opacity-80">
              ({publicPlaces.length + savedPlaces.length})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('regions')}
            className={`min-h-[34px] px-2 text-[11px] font-semibold rounded-lg whitespace-nowrap transition-all ${
              activeTab === 'regions'
                ? 'bg-violet-600 text-white shadow-sm shadow-violet-600/25'
                : 'text-slate-600 dark:text-slate-400 hover:text-violet-700 dark:hover:text-violet-300 hover:bg-white/60 dark:hover:bg-slate-800/70'
            }`}
          >
            Regiões{' '}
            <span className="font-mono-tabular opacity-80">
              ({mapRegions.length})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('buildings')}
            className={`min-h-[34px] px-2 text-[11px] font-semibold rounded-lg whitespace-nowrap transition-all ${
              activeTab === 'buildings'
                ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/25'
                : 'text-slate-600 dark:text-slate-400 hover:text-indigo-700 dark:hover:text-indigo-300 hover:bg-white/60 dark:hover:bg-slate-800/70'
            }`}
          >
            3D{' '}
            <span className="font-mono-tabular opacity-80">
              ({mapBuildings.length})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('waterways')}
            className={`min-h-[34px] px-2 text-[11px] font-semibold rounded-lg whitespace-nowrap transition-all ${
              activeTab === 'waterways'
                ? 'bg-cyan-600 text-white shadow-sm shadow-cyan-600/25'
                : 'text-slate-600 dark:text-slate-400 hover:text-cyan-700 dark:hover:text-cyan-300 hover:bg-white/60 dark:hover:bg-slate-800/70'
            }`}
          >
            Rios/Lagos{' '}
            <span className="font-mono-tabular opacity-80">
              ({mapWaterways.length})
            </span>
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto gps-scroll p-4 space-y-4">
        {activeTab === 'routes' && (
          <>
            {(travelMode === 'DRIVING' || travelMode === 'TWO_WHEELER') && (
              <div className="flex items-center gap-3 text-xs">
                <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300 min-h-[36px]">
                  <input
                    type="checkbox"
                    checked={routeOptions.avoidTolls}
                    onChange={(e) =>
                      onChangeRouteOptions({avoidTolls: e.target.checked})
                    }
                    className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                  />
                  <span>Evitar pedágios</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300 min-h-[36px]">
                  <input
                    type="checkbox"
                    checked={routeOptions.avoidHighways}
                    onChange={(e) =>
                      onChangeRouteOptions({avoidHighways: e.target.checked})
                    }
                    className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                  />
                  <span>Evitar rodovias</span>
                </label>
              </div>
            )}

            {isComputingRoute && (
              <div className="py-8 flex flex-col items-center justify-center text-center gap-2 text-slate-500 dark:text-slate-400">
                <Loader2 className="w-6 h-6 text-sky-600 animate-spin" />
                <p className="text-sm font-medium">
                  Calculando rota pelas suas vias...
                </p>
              </div>
            )}

            {!isComputingRoute && routeError && (
              <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/70 text-xs text-rose-700 dark:text-rose-300">
                {routeError}
              </div>
            )}

            {!isComputingRoute && !routeError && routes.length === 0 && (
              <div className="py-3 space-y-3">
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Toque em <strong>Criar Rua</strong> para desenhar suas ruas,
                  avenidas, rodovias, rodoanéis e travessas, ou clique no mapa
                  para marcar um destino.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('roads');
                      onQuickStartRealisticRoad();
                    }}
                    className="min-h-[42px] px-3 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white font-semibold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                  >
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 18 18"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      className="shrink-0"
                      aria-hidden="true"
                    >
                      <path
                        d="M5 2.5L2.5 15.5H15.5L13 2.5H5Z"
                        fill="#334155"
                        stroke="#cbd5e1"
                        strokeWidth="1.2"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M9 4V6.8M9 8.8V11.4M9 13.4V15"
                        stroke="#facc15"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                    </svg>
                    <span>Add Rua Realista</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('roads');
                      onChangeDraftRoadRealistic(false);
                      onSetDrawingRoad(true);
                    }}
                    className="min-h-[42px] px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                  >
                    <Route className="w-4 h-4 shrink-0" />
                    <span>Criar Via Clássica</span>
                  </button>
                </div>
                {gps.status === 'denied' && gps.errorMessage && (
                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-xs text-amber-800 dark:text-amber-200">
                    {gps.errorMessage}
                  </div>
                )}
              </div>
            )}

            {!isComputingRoute && routes.length > 0 && (
              <div className="space-y-3">
                <div className="space-y-2">
                  {routes.map((route, idx) => {
                    const isSelected = route.id === selectedRoute?.id;
                    return (
                      <button
                        key={route.id}
                        type="button"
                        onClick={() => onSelectRoute(route.id)}
                        className={`w-full text-left p-3.5 rounded-2xl border transition-all ${
                          isSelected
                            ? 'bg-sky-50/85 dark:bg-sky-950/45 border-sky-500/80 shadow-sm ring-1 ring-sky-500/25'
                            : 'bg-slate-50/70 dark:bg-slate-800/45 border-slate-200/80 dark:border-slate-700/70 hover:bg-slate-100/80 dark:hover:bg-slate-800'
                        }`}
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <div className="flex items-baseline gap-2">
                            <span className="text-lg font-bold text-slate-900 dark:text-white font-mono-tabular">
                              {route.durationText}
                            </span>
                            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                              ({route.distanceText})
                            </span>
                          </div>
                          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 font-mono-tabular">
                            Chegada {formatEtaClock(route.durationMillis)}
                          </span>
                        </div>

                        <div className="mt-1 flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs text-slate-600 dark:text-slate-400">
                          <span>
                            {route.description
                              ? `Via ${route.description}`
                              : idx === 0
                                ? 'Rota recomendada'
                                : `Alternativa ${idx}`}
                          </span>
                          {route.usesCustomRoads && (
                            <span className="text-emerald-700 dark:text-emerald-400 font-semibold text-[11px]">
                              · Suas vias
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {selectedRoute && (
                  <div className="space-y-2.5 pt-1">
                    <button
                      type="button"
                      onClick={onStartNavigation}
                      className="w-full min-h-[48px] px-4 rounded-xl bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-600 active:scale-[0.99] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-sky-600/25 transition-all"
                    >
                      <Navigation className="w-4 h-4" />
                      <span>Iniciar Navegação</span>
                    </button>

                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setShowSteps((s) => !s)}
                        className="min-h-[40px] px-3 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        {showSteps
                          ? 'Ocultar instruções'
                          : `Ver passo a passo (${selectedRoute.steps.length})`}
                      </button>

                      {destination?.coordinates && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onSaveDestination('favorite')}
                            title="Salvar destino nos favoritos"
                            className="min-h-[40px] px-2.5 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1 transition-colors"
                          >
                            <Bookmark className="w-3.5 h-3.5" />
                            <span>Salvar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onSaveDestination('home')}
                            title="Definir como Casa"
                            className="min-w-[36px] min-h-[36px] rounded-xl text-slate-500 hover:text-sky-600 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors"
                          >
                            <Home className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onSaveDestination('work')}
                            title="Definir como Trabalho"
                            className="min-w-[36px] min-h-[36px] rounded-xl text-slate-500 hover:text-sky-600 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors"
                          >
                            <Briefcase className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {showSteps && (
                      <ol className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                        {selectedRoute.steps.map((step) => (
                          <li
                            key={step.index}
                            className="p-3 flex items-start gap-3 text-xs bg-white dark:bg-slate-900"
                          >
                            <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0 mt-0.5">
                              <ManeuverIcon
                                maneuver={step.maneuver}
                                className="w-4 h-4"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-slate-800 dark:text-slate-100 font-medium leading-snug">
                                {step.instruction}
                              </p>
                              <div className="text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                                {step.distanceText}
                                {step.durationText && ` · ${step.durationText}`}
                              </div>
                            </div>
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {activeTab === 'roads' && (
          <div className="space-y-4">
            {/* Road Builder Studio */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Route className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                  <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {editingRoadId
                      ? 'Editando via no mapa'
                      : 'Editor de Mapa (Criar Via)'}
                  </span>
                </div>
                {editingRoadId ? (
                  <button
                    type="button"
                    onClick={onCancelRoadEditor}
                    className="min-h-[34px] px-3 rounded-xl text-xs font-semibold bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-300 dark:hover:bg-slate-600 flex items-center gap-1 shrink-0 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Cancelar</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5 flex-wrap justify-end shrink-0">
                    <button
                      type="button"
                      onClick={onToggleAddingCrosswalk}
                      title="Adicionar faixa de pedestres em qualquer rua"
                      className={`min-h-[34px] px-2.5 rounded-xl text-xs font-semibold flex items-center gap-1 whitespace-nowrap transition-colors ${
                        isAddingCrosswalk
                          ? 'bg-amber-400 text-slate-950 shadow-sm'
                          : 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 hover:bg-amber-200 dark:hover:bg-amber-900/70'
                      }`}
                    >
                      <span aria-hidden="true">🚸</span>
                      <span>{isAddingCrosswalk ? 'Parar' : 'Faixa'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onToggleAddingToll}
                      title="Adicionar praça de pedágio 3D em qualquer rodovia ou via"
                      className={`min-h-[34px] px-2.5 rounded-xl text-xs font-semibold flex items-center gap-1 whitespace-nowrap transition-colors ${
                        isAddingToll
                          ? 'bg-sky-400 text-slate-950 shadow-sm'
                          : 'bg-sky-100 dark:bg-sky-950/60 text-sky-900 dark:text-sky-200 hover:bg-sky-200 dark:hover:bg-sky-900/70'
                      }`}
                    >
                      <span aria-hidden="true">🛂</span>
                      <span>{isAddingToll ? 'Parar' : 'Pedágio'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onToggleAddingRoundabout}
                      title="Adicionar rotatória 3D em qualquer cruzamento ou via"
                      className={`min-h-[34px] px-2.5 rounded-xl text-xs font-semibold flex items-center gap-1 whitespace-nowrap transition-colors ${
                        isAddingRoundabout
                          ? 'bg-emerald-400 text-slate-950 shadow-sm'
                          : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 hover:bg-emerald-200 dark:hover:bg-emerald-900/70'
                      }`}
                    >
                      <span aria-hidden="true">🔄</span>
                      <span>{isAddingRoundabout ? 'Parar' : 'Rotatória'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onToggleAddingBridge}
                      title="Adicionar ponte 3D sobre rios, lagos ou vias"
                      className={`min-h-[34px] px-2.5 rounded-xl text-xs font-semibold flex items-center gap-1 whitespace-nowrap transition-colors ${
                        isAddingBridge
                          ? 'bg-sky-400 text-slate-950 shadow-sm'
                          : 'bg-sky-100 dark:bg-sky-950/60 text-sky-900 dark:text-sky-200 hover:bg-sky-200 dark:hover:bg-sky-900/70'
                      }`}
                    >
                      <span aria-hidden="true">🌉</span>
                      <span>{isAddingBridge ? 'Parar' : 'Ponte 3D'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onToggleAddingStreetLight}
                      title="Adicionar poste de luz de rua que acende de noite"
                      className={`min-h-[34px] px-2.5 rounded-xl text-xs font-semibold flex items-center gap-1 whitespace-nowrap transition-colors ${
                        isAddingStreetLight
                          ? 'bg-amber-400 text-slate-950 shadow-sm'
                          : 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 hover:bg-amber-200 dark:hover:bg-amber-900/70'
                      }`}
                    >
                      <span aria-hidden="true">💡</span>
                      <span>{isAddingStreetLight ? 'Parar' : 'Poste Luz'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onQuickStartRealisticRoad}
                      title="Desenhar rua realista com asfalto, calçada e faixas"
                      className={`min-h-[34px] px-2.5 rounded-xl text-xs font-semibold flex items-center gap-1 whitespace-nowrap transition-colors ${
                        isDrawingRoad && draftRoadRealistic
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'bg-slate-900 dark:bg-slate-700 text-white hover:bg-slate-800 dark:hover:bg-slate-600'
                      }`}
                    >
                      <span>Rua Realista</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetDrawingRoad(!isDrawingRoad)}
                      className={`min-h-[34px] px-2.5 rounded-xl text-xs font-semibold flex items-center gap-1 whitespace-nowrap transition-colors ${
                        isDrawingRoad && !draftRoadRealistic
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'bg-sky-600 text-white hover:bg-sky-700'
                      }`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>{isDrawingRoad ? 'Parar' : 'Desenhar'}</span>
                    </button>
                  </div>
                )}
              </div>

              {isAddingBridge && (
                <div className="p-3 rounded-xl bg-sky-50/95 dark:bg-sky-950/35 border border-sky-300/80 dark:border-sky-700/70 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-sky-950 dark:text-sky-200 flex items-center gap-1.5">
                      <span aria-hidden="true">🌉</span>
                      <span>Adicionar Ponte em 3D</span>
                    </span>
                    <button
                      type="button"
                      onClick={onUseGpsForBridge}
                      className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-sky-300 dark:border-sky-700 text-[11px] font-semibold text-sky-900 dark:text-sky-200 hover:bg-sky-100 dark:hover:bg-sky-950/60"
                    >
                      Usar GPS
                    </button>
                  </div>
                  <p className="text-[11px] leading-relaxed text-sky-900/90 dark:text-sky-200/90">
                    Clique sobre qualquer rio, lago ou cruzamento no mapa para posicionar a ponte 3D com rampas, pilares e luzes noturnas.
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {BRIDGE_STYLE_TYPES.map((bType) => {
                      const bMeta = BRIDGE_STYLE_META[bType];
                      const active = draftBridgeType === bType;
                      return (
                        <button
                          key={bType}
                          type="button"
                          onClick={() => onChangeDraftBridgeType(bType)}
                          className={`py-1.5 px-1.5 rounded-xl border text-[11px] font-bold flex flex-col items-center gap-0.5 transition-colors ${
                            active
                              ? 'bg-sky-600 border-sky-500 text-white shadow-sm'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-sky-400'
                          }`}
                        >
                          <span>{bMeta.emoji}</span>
                          <span className="truncate max-w-full">{bMeta.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Nome da ponte / viaduto
                    </label>
                    <input
                      type="text"
                      value={draftBridgeName}
                      onChange={(e) => onChangeDraftBridgeName(e.target.value)}
                      placeholder="Ex: Ponte Estaiada Octávio Frias"
                      maxLength={120}
                      className="w-full h-9 px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-400/50"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                        <span>Comprimento</span>
                        <span className="font-bold tabular-nums">
                          {Math.round(draftBridgeLengthMeters)} m
                        </span>
                      </div>
                      <input
                        type="range"
                        min={20}
                        max={240}
                        step={5}
                        value={Math.round(draftBridgeLengthMeters)}
                        onChange={(e) =>
                          onChangeDraftBridgeLengthMeters(Number(e.target.value))
                        }
                        className="w-full accent-sky-500"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                        <span>Altura livre</span>
                        <span className="font-bold tabular-nums">
                          {Math.round(draftBridgeClearanceMeters)} m
                        </span>
                      </div>
                      <input
                        type="range"
                        min={4}
                        max={32}
                        value={Math.round(draftBridgeClearanceMeters)}
                        onChange={(e) =>
                          onChangeDraftBridgeClearanceMeters(Number(e.target.value))
                        }
                        className="w-full accent-sky-500"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                        <span>Largura</span>
                        <span className="font-bold tabular-nums">
                          {Math.round(draftBridgeWidthMeters)} m
                        </span>
                      </div>
                      <input
                        type="range"
                        min={8}
                        max={40}
                        value={Math.round(draftBridgeWidthMeters)}
                        onChange={(e) =>
                          onChangeDraftBridgeWidthMeters(Number(e.target.value))
                        }
                        className="w-full accent-sky-500"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                        <span>Direção</span>
                        <span className="font-bold tabular-nums">
                          {Math.round(draftBridgeBearingDeg)}°
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={359}
                        value={Math.round(draftBridgeBearingDeg)}
                        onChange={(e) =>
                          onChangeDraftBridgeBearingDeg(Number(e.target.value))
                        }
                        className="w-full accent-sky-500"
                      />
                      <div className="flex items-center gap-1 mt-1">
                        <button
                          type="button"
                          onClick={() =>
                            onChangeDraftBridgeBearingDeg(
                              (Math.round(draftBridgeBearingDeg) + 15) % 360
                            )
                          }
                          className="flex-1 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-700 dark:text-slate-200"
                        >
                          +15°
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onChangeDraftBridgeBearingDeg(
                              (Math.round(draftBridgeBearingDeg) + 90) % 360
                            )
                          }
                          className="flex-1 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-700 dark:text-slate-200"
                        >
                          +90°
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={onSaveNewBridge}
                      disabled={!draftBridgeCoords}
                      className="flex-1 min-h-[38px] px-3 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Check className="w-4 h-4" />
                      <span>Salvar Ponte 3D</span>
                    </button>
                    <button
                      type="button"
                      onClick={onCancelAddBridge}
                      className="min-h-[38px] px-3 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 font-semibold text-xs flex items-center justify-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Cancelar</span>
                    </button>
                  </div>
                </div>
              )}

              {isAddingStreetLight && (
                <div className="p-3 rounded-xl bg-amber-50/95 dark:bg-amber-950/35 border border-amber-300/80 dark:border-amber-700/70 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-amber-950 dark:text-amber-200 flex items-center gap-1.5">
                      <span aria-hidden="true">💡</span>
                      <span>Adicionar Poste de Luz 3D</span>
                    </span>
                    <button
                      type="button"
                      onClick={onUseGpsForStreetLight}
                      className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-[11px] font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-950/60"
                    >
                      Usar GPS
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white/80 dark:bg-slate-900/70 border border-amber-200 dark:border-amber-800/60">
                    <span className="text-[11px] font-medium text-amber-950 dark:text-amber-200">
                      {isDarkMode
                        ? '🌙 Noite ativa: postes acesos na rua'
                        : '☀️ Dia: postes acendem ao anoitecer'}
                    </span>
                    <button
                      type="button"
                      onClick={onToggleDarkMode}
                      className="px-2 py-0.5 rounded-md bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-extrabold shrink-0"
                    >
                      {isDarkMode ? 'Ver Dia' : 'Testar Noite'}
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {STREET_LIGHT_STYLE_TYPES.map((sType) => {
                      const sMeta = STREET_LIGHT_STYLE_META[sType];
                      const active = draftStreetLightStyle === sType;
                      return (
                        <button
                          key={sType}
                          type="button"
                          onClick={() => onChangeDraftStreetLightStyle(sType)}
                          className={`py-1.5 px-1.5 rounded-xl border text-[11px] font-bold flex flex-col items-center gap-0.5 transition-colors ${
                            active
                              ? 'bg-amber-400 border-amber-300 text-slate-950 shadow-sm'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-amber-400'
                          }`}
                        >
                          <span>{sMeta.emoji}</span>
                          <span className="truncate max-w-full">{sMeta.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Referência / rua
                    </label>
                    <input
                      type="text"
                      value={draftStreetLightName}
                      onChange={(e) => onChangeDraftStreetLightName(e.target.value)}
                      placeholder="Ex: Poste Av. Paulista 01"
                      maxLength={120}
                      className="w-full h-9 px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-400/50"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                        <span>Altura do poste</span>
                        <span className="font-bold tabular-nums">
                          {Math.round(draftStreetLightHeightMeters)} m
                        </span>
                      </div>
                      <input
                        type="range"
                        min={5}
                        max={18}
                        value={Math.round(draftStreetLightHeightMeters)}
                        onChange={(e) =>
                          onChangeDraftStreetLightHeightMeters(
                            Number(e.target.value)
                          )
                        }
                        className="w-full accent-amber-500"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                        <span>Direção do braço</span>
                        <span className="font-bold tabular-nums">
                          {Math.round(draftStreetLightBearingDeg)}°
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={359}
                        value={Math.round(draftStreetLightBearingDeg)}
                        onChange={(e) =>
                          onChangeDraftStreetLightBearingDeg(
                            Number(e.target.value)
                          )
                        }
                        className="w-full accent-amber-500"
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={onSaveNewStreetLight}
                      disabled={!draftStreetLightCoords}
                      className="flex-1 min-h-[38px] px-3 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Check className="w-4 h-4" />
                      <span>Instalar Poste</span>
                    </button>
                    <button
                      type="button"
                      onClick={onCancelAddStreetLight}
                      className="min-h-[38px] px-3 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 font-semibold text-xs flex items-center justify-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Cancelar</span>
                    </button>
                  </div>
                </div>
              )}

              {isAddingRoundabout && (
                <div className="p-3 rounded-xl bg-emerald-50/95 dark:bg-emerald-950/35 border border-emerald-300/80 dark:border-emerald-700/70 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-emerald-950 dark:text-emerald-200 flex items-center gap-1.5">
                      <span aria-hidden="true">🔄</span>
                      <span>Adicionar Rotatória 3D</span>
                    </span>
                    <button
                      type="button"
                      onClick={onUseGpsForRoundabout}
                      className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-[11px] font-semibold text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-950/60"
                    >
                      Usar GPS
                    </button>
                  </div>
                  <p className="text-[11px] leading-relaxed text-emerald-900/90 dark:text-emerald-200/90">
                    Clique em qualquer cruzamento ou rua no mapa para posicionar a rotatória 3D com faixas e ilha central (ou arraste o marcador).
                  </p>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Nome / referência
                    </label>
                    <input
                      type="text"
                      value={draftRoundaboutName}
                      onChange={(e) => onChangeDraftRoundaboutName(e.target.value)}
                      placeholder="Ex: Rotatória do Parque / Av. Brasil"
                      maxLength={120}
                      className="w-full h-9 px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-400/50"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                        <span>Raio externo</span>
                        <span className="font-bold tabular-nums">
                          {Math.round(draftRoundaboutOuterMeters)} m (Ø {Math.round(draftRoundaboutOuterMeters * 2)}m)
                        </span>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={48}
                        value={Math.round(draftRoundaboutOuterMeters)}
                        onChange={(e) =>
                          onChangeDraftRoundaboutOuterMeters(Number(e.target.value))
                        }
                        className="w-full accent-emerald-500"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                        <span>Ilha central</span>
                        <span className="font-bold tabular-nums">
                          {Math.round(draftRoundaboutInnerMeters)} m
                        </span>
                      </div>
                      <input
                        type="range"
                        min={3}
                        max={Math.max(4, Math.min(34, Math.round(draftRoundaboutOuterMeters) - 4))}
                        value={Math.round(draftRoundaboutInnerMeters)}
                        onChange={(e) =>
                          onChangeDraftRoundaboutInnerMeters(Number(e.target.value))
                        }
                        className="w-full accent-emerald-500"
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                      <span>Faixas circulares</span>
                      <span className="font-bold tabular-nums">
                        {Math.round(draftRoundaboutLanesCount)} faixa{Math.round(draftRoundaboutLanesCount) === 1 ? '' : 's'}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[1, 2, 3].map((lanes) => (
                        <button
                          key={lanes}
                          type="button"
                          onClick={() => onChangeDraftRoundaboutLanesCount(lanes)}
                          className={`py-1.5 rounded-xl border text-xs font-bold transition-colors ${
                            Math.round(draftRoundaboutLanesCount) === lanes
                              ? 'bg-emerald-600 border-emerald-500 text-white shadow-sm'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-emerald-400'
                          }`}
                        >
                          {lanes} faixa{lanes === 1 ? '' : 's'}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={onSaveNewRoundabout}
                      disabled={!draftRoundaboutCoords}
                      className="flex-1 min-h-[38px] px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Check className="w-4 h-4" />
                      <span>Salvar Rotatória</span>
                    </button>
                    <button
                      type="button"
                      onClick={onCancelAddRoundabout}
                      className="min-h-[38px] px-3 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 font-semibold text-xs flex items-center justify-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Cancelar</span>
                    </button>
                  </div>
                </div>
              )}

              {isAddingToll && (
                <div className="p-3 rounded-xl bg-sky-50/95 dark:bg-sky-950/35 border border-sky-300/80 dark:border-sky-700/70 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-sky-950 dark:text-sky-200 flex items-center gap-1.5">
                      <span aria-hidden="true">🛂</span>
                      <span>Adicionar Praça de Pedágio 3D</span>
                    </span>
                    <button
                      type="button"
                      onClick={onUseGpsForToll}
                      className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-sky-300 dark:border-sky-700 text-[11px] font-semibold text-sky-900 dark:text-sky-200 hover:bg-sky-100 dark:hover:bg-sky-950/60"
                    >
                      Usar GPS
                    </button>
                  </div>
                  <p className="text-[11px] leading-relaxed text-sky-900/90 dark:text-sky-200/90">
                    Clique em cima de qualquer rodovia ou via no mapa para encaixar a praça de pedágio automaticamente (ou arraste o marcador).
                  </p>
                  <div className="grid grid-cols-[1fr_110px] gap-2">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Nome da praça
                      </label>
                      <input
                        type="text"
                        value={draftTollName}
                        onChange={(e) => onChangeDraftTollName(e.target.value)}
                        placeholder="Ex: Pedágio Castelo Km 26"
                        maxLength={120}
                        className="w-full h-9 px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-400/50"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Tarifa (R$)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={500}
                        step={0.5}
                        value={Number.isFinite(draftTollFeeAmount) ? draftTollFeeAmount : 0}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          onChangeDraftTollFeeAmount(
                            Number.isFinite(v) ? Math.max(0, Math.min(500, v)) : 0
                          );
                        }}
                        className="w-full h-9 px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-400/50"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                        <span>Direção da via</span>
                        <span className="font-bold tabular-nums">{Math.round(draftTollBearingDeg)}°</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={359}
                        value={Math.round(draftTollBearingDeg)}
                        onChange={(e) =>
                          onChangeDraftTollBearingDeg(Number(e.target.value))
                        }
                        className="w-full accent-sky-500"
                      />
                      <div className="flex items-center gap-1 mt-1">
                        <button
                          type="button"
                          onClick={() =>
                            onChangeDraftTollBearingDeg(
                              (Math.round(draftTollBearingDeg) + 15) % 360
                            )
                          }
                          className="flex-1 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-700 dark:text-slate-200"
                        >
                          +15°
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onChangeDraftTollBearingDeg(
                              (Math.round(draftTollBearingDeg) + 90) % 360
                            )
                          }
                          className="flex-1 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-700 dark:text-slate-200"
                        >
                          +90°
                        </button>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div>
                        <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                          <span>Cabines</span>
                          <span className="font-bold tabular-nums">{Math.round(draftTollLanesCount)} pistas</span>
                        </div>
                        <input
                          type="range"
                          min={2}
                          max={8}
                          value={Math.round(draftTollLanesCount)}
                          onChange={(e) => {
                            const lanes = Number(e.target.value);
                            onChangeDraftTollLanesCount(lanes);
                            onChangeDraftTollWidthMeters(Math.max(14, Math.min(48, lanes * 6)));
                          }}
                          className="w-full accent-sky-500"
                        />
                      </div>
                      <div>
                        <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                          <span>Largura</span>
                          <span className="font-bold tabular-nums">{Math.round(draftTollWidthMeters)} m</span>
                        </div>
                        <input
                          type="range"
                          min={12}
                          max={48}
                          value={Math.round(draftTollWidthMeters)}
                          onChange={(e) =>
                            onChangeDraftTollWidthMeters(Number(e.target.value))
                          }
                          className="w-full accent-sky-500"
                        />
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={onSaveNewToll}
                      disabled={!draftTollCoords}
                      className="flex-1 min-h-[38px] px-3 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Check className="w-4 h-4" />
                      <span>Salvar Pedágio</span>
                    </button>
                    <button
                      type="button"
                      onClick={onCancelAddToll}
                      className="min-h-[38px] px-3 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 font-semibold text-xs flex items-center justify-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Cancelar</span>
                    </button>
                  </div>
                </div>
              )}

              {isAddingCrosswalk && (
                <div className="p-3 rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-300/80 dark:border-amber-700/70 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-amber-950 dark:text-amber-200 flex items-center gap-1.5">
                      <span aria-hidden="true">🚸</span>
                      <span>Adicionar Faixa de Pedestres</span>
                    </span>
                    <button
                      type="button"
                      onClick={onUseGpsForCrosswalk}
                      className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-[11px] font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-950/60"
                    >
                      Usar GPS
                    </button>
                  </div>
                  <p className="text-[11px] leading-relaxed text-amber-900/90 dark:text-amber-200/90">
                    Clique em cima de qualquer rua no mapa para encaixar e alinhar a faixa automaticamente (ou arraste o marcador amarelo).
                  </p>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Nome / referência
                    </label>
                    <input
                      type="text"
                      value={draftCrosswalkName}
                      onChange={(e) => onChangeDraftCrosswalkName(e.target.value)}
                      placeholder="Ex: Faixa Escola / Av. Paulista"
                      maxLength={120}
                      className="w-full h-9 px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-400/50"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                        <span>Direção da via</span>
                        <span className="font-bold tabular-nums">{Math.round(draftCrosswalkBearingDeg)}°</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={359}
                        value={Math.round(draftCrosswalkBearingDeg)}
                        onChange={(e) =>
                          onChangeDraftCrosswalkBearingDeg(Number(e.target.value))
                        }
                        className="w-full accent-amber-500"
                      />
                      <div className="flex items-center gap-1 mt-1">
                        <button
                          type="button"
                          onClick={() =>
                            onChangeDraftCrosswalkBearingDeg(
                              (Math.round(draftCrosswalkBearingDeg) + 15) % 360
                            )
                          }
                          className="flex-1 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-700 dark:text-slate-200"
                        >
                          +15°
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onChangeDraftCrosswalkBearingDeg(
                              (Math.round(draftCrosswalkBearingDeg) + 90) % 360
                            )
                          }
                          className="flex-1 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-700 dark:text-slate-200"
                        >
                          +90°
                        </button>
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                        <span>Largura</span>
                        <span className="font-bold tabular-nums">{Math.round(draftCrosswalkWidthMeters)} m</span>
                      </div>
                      <input
                        type="range"
                        min={6}
                        max={24}
                        value={Math.round(draftCrosswalkWidthMeters)}
                        onChange={(e) =>
                          onChangeDraftCrosswalkWidthMeters(Number(e.target.value))
                        }
                        className="w-full accent-amber-500"
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={onSaveNewCrosswalk}
                      disabled={!draftCrosswalkCoords}
                      className="flex-1 min-h-[38px] px-3 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Check className="w-4 h-4" />
                      <span>Salvar Faixa</span>
                    </button>
                    <button
                      type="button"
                      onClick={onCancelAddCrosswalk}
                      className="min-h-[38px] px-3 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 font-semibold text-xs flex items-center justify-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Cancelar</span>
                    </button>
                  </div>
                </div>
              )}

              {isDrawingRoad && (
                <div className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300 bg-sky-50/80 dark:bg-sky-950/40 border border-sky-200/70 dark:border-sky-800/60 rounded-xl px-2.5 py-2">
                  {connectedRoadName ? (
                    <>
                      Conectando nova via em{' '}
                      <strong>{connectedRoadName}</strong>. Clique no mapa para
                      puxar a nova via, ou <strong>arraste os nós</strong> para
                      ajustar.
                    </>
                  ) : (
                    <>
                      Clique no mapa para adicionar nós,{' '}
                      <strong>arraste os nós</strong> para ajustar a linha e use{' '}
                      <strong>Shift+clique</strong> ou botão direito em um nó
                      para removê-lo.
                    </>
                  )}
                </div>
              )}

              {/* Road Type Chips */}
              <div className="space-y-1.5">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  1. Escolha o tipo (vai no nome da via)
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {CUSTOM_ROAD_TYPES.map((type) => {
                    const meta = CUSTOM_ROAD_META[type];
                    const selected = draftRoadType === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => onChangeDraftRoadType(type)}
                        className={`px-3 py-2 rounded-xl border text-left transition-all flex items-center justify-between ${
                          selected
                            ? 'bg-sky-600 border-sky-500 text-white shadow-sm'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-sky-400'
                        }`}
                      >
                        <span className="text-xs font-bold">{meta.label}</span>
                        <span
                          className={`text-[11px] font-semibold tabular-nums ${
                            selected
                              ? 'text-sky-100'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {meta.defaultSpeedKmh} km/h
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Prefixed Street Name + Speed Limit */}
              <div className="space-y-2">
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                      2. Nome com {draftMeta.prefix}
                    </label>
                    <div className="flex items-center h-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 overflow-hidden focus-within:ring-2 focus-within:ring-sky-500/40">
                      <span className="px-2.5 h-full flex items-center bg-slate-100 dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 text-xs font-bold text-sky-700 dark:text-sky-300 shrink-0">
                        {draftMeta.prefix}
                      </span>
                      <input
                        type="text"
                        value={stripRoadTypePrefix(draftRoadName)}
                        onChange={(e) => onChangeDraftRoadName(e.target.value)}
                        placeholder="Ex: Paulista / das Flores"
                        maxLength={120}
                        className="w-full h-full px-2.5 bg-transparent text-sm text-slate-900 dark:text-white focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                      Limite km/h
                    </label>
                    <input
                      type="number"
                      min={10}
                      max={180}
                      value={draftSpeedLimit}
                      onChange={(e) =>
                        onChangeDraftSpeedLimit(
                          Math.max(
                            10,
                            Math.min(180, Number(e.target.value) || 45)
                          )
                        )
                      }
                      className="w-full h-10 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                    />
                  </div>
                </div>

                {previewFullRoadName && (
                  <div className="text-[11px] text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/40 border border-sky-200/70 dark:border-sky-800/60 rounded-lg px-2.5 py-1.5 font-medium truncate">
                    Nome salvo: <strong>{previewFullRoadName}</strong>
                  </div>
                )}
              </div>

              {/* Visual da via (Realista ou Clássica) */}
              <div className="space-y-1.5">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  3. Aparência no mapa
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onChangeDraftRoadRealistic(true)}
                    className={`min-h-[38px] px-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-all ${
                      draftRoadRealistic
                        ? 'bg-slate-900 border-amber-400 text-white shadow-sm'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-500'
                    }`}
                  >
                    <span>Asfalto Realista</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeDraftRoadRealistic(false)}
                    className={`min-h-[38px] px-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-all ${
                      !draftRoadRealistic
                        ? 'bg-sky-600 border-sky-500 text-white shadow-sm'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-sky-400'
                    }`}
                  >
                    <span>Cor GPS</span>
                  </button>
                </div>
              </div>

              {/* Sentido da via (1 mão ou 2 mãos) */}
              <div className="space-y-1.5">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  4. Sentido da via
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onChangeDraftRoadOneWay(false)}
                    className={`min-h-[38px] px-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                      !draftRoadOneWay
                        ? 'bg-sky-600 border-sky-500 text-white shadow-sm'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-sky-400'
                    }`}
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
                    <span>2 mãos</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeDraftRoadOneWay(true)}
                    className={`min-h-[38px] px-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                      draftRoadOneWay
                        ? 'bg-amber-600 border-amber-500 text-white shadow-sm'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-amber-400'
                    }`}
                  >
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                    <span>1 mão</span>
                  </button>
                </div>
                {draftRoadOneWay && draftRoadPoints.length >= 2 && (
                  <button
                    type="button"
                    onClick={onReverseDraftRoadPoints}
                    className="w-full min-h-[34px] px-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-[11px] font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50 flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <ArrowUpDown className="w-3.5 h-3.5 shrink-0" />
                    <span>Inverter sentido da mão única (→)</span>
                  </button>
                )}
              </div>

              {/* Drawing Toolbar */}
              <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 rounded-xl px-3 py-2 border border-slate-200/80 dark:border-slate-700/80">
                <span>
                  <strong>{draftRoadPoints.length}</strong> ponto(s) marcados
                </span>
                <span className="tabular-nums font-semibold">
                  {formatDistance(draftLengthMeters)}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onAddDraftPointAtCurrentGps}
                  title="Marcar ponto na posição atual do GPS"
                  className="flex-1 min-h-[38px] px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Ponto GPS</span>
                </button>
                <button
                  type="button"
                  onClick={onUndoDraftPoint}
                  disabled={draftRoadPoints.length === 0}
                  title="Desfazer último ponto"
                  className="min-h-[38px] px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 flex items-center justify-center gap-1"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  <span>Desfazer</span>
                </button>
                <button
                  type="button"
                  onClick={onClearDraftRoad}
                  disabled={draftRoadPoints.length === 0}
                  title="Limpar pontos"
                  className="min-h-[38px] px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-40 flex items-center justify-center"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={onSaveCustomRoad}
                disabled={!canSaveDraft}
                className="w-full min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <Check className="w-4 h-4" />
                <span>
                  {draftRoadPoints.length < 2
                    ? 'Marque 2+ pontos no mapa'
                    : !previewFullRoadName
                      ? `Digite o nome da ${draftMeta.label}`
                      : editingRoadId
                        ? `Salvar alterações (${previewFullRoadName})`
                        : `Salvar ${previewFullRoadName}`}
                </span>
              </button>
            </div>

            {/* Saved Custom Roads List */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Vias criadas ({customRoads.length})
              </div>

              {customRoads.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Nenhuma via criada ainda. Escolha <strong>Rua (45)</strong>,{' '}
                  <strong>Avenida (60)</strong>, <strong>Rodovia (115)</strong>,{' '}
                  <strong>Rodoanel (155)</strong> ou{' '}
                  <strong>Travessa (25)</strong>, digite o nome, toque em 2 ou
                  mais pontos no mapa e salve.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  {customRoads.map((road) => {
                    const meta =
                      CUSTOM_ROAD_META[road.roadType] ?? CUSTOM_ROAD_META.rua;
                    const canDelete =
                      !road.ownerId ||
                      (Boolean(currentUserId) && road.ownerId === currentUserId);
                    const creatorTag =
                      !road.ownerId ||
                      (Boolean(currentUserId) && road.ownerId === currentUserId)
                        ? 'Sua via'
                        : `Por ${road.creatorName || 'outro motorista'}`;
                    return (
                      <div
                        key={road.id}
                        className="p-3 space-y-2 bg-white dark:bg-slate-900"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap text-[11px] text-slate-500 dark:text-slate-400">
                              <span className="font-bold text-slate-700 dark:text-slate-200">
                                {meta.label}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold">
                                {road.oneWay ? '1 mão →' : '2 mãos ⇄'}
                              </span>
                              {road.isRealistic && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                                    Asfalto realista
                                  </span>
                                </>
                              )}
                              <span aria-hidden="true">·</span>
                              <span className="font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                                {road.speedLimitKmh} km/h
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">
                                {formatDistance(road.lengthMeters)}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{creatorTag}</span>
                            </div>
                            <div className="text-sm font-semibold text-slate-900 dark:text-white truncate mt-1">
                              {road.name}
                            </div>
                          </div>

                          {canDelete && (
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => onStartEditCustomRoad(road)}
                                aria-label={`Editar ${road.name}`}
                                title="Editar traçado e nome no mapa"
                                className="min-w-[34px] min-h-[34px] rounded-lg text-slate-500 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/50 flex items-center justify-center"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteCustomRoad(road.id)}
                                aria-label={`Excluir ${road.name}`}
                                title="Excluir via"
                                className="min-w-[34px] min-h-[34px] rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center justify-center"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => onFocusCustomRoad(road)}
                            className="flex-1 min-h-[34px] px-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5 shrink-0" />
                            <span>Ver</span>
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => onToggleRoadRealistic(road)}
                              title={
                                road.isRealistic
                                  ? 'Mudar para estilo colorido clássico'
                                  : 'Mudar para estilo realista (asfalto, calçada e faixas)'
                              }
                              className={`flex-1 min-h-[34px] px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 whitespace-nowrap transition-colors ${
                                road.isRealistic
                                  ? 'bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white'
                                  : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
                              }`}
                            >
                              <span>
                                {road.isRealistic ? 'Clássica' : 'Realista'}
                              </span>
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => onToggleRoadOneWay(road)}
                              title={
                                road.oneWay
                                  ? 'Mudar esta rua para 2 mãos (mão dupla)'
                                  : 'Mudar esta rua para 1 mão (mão única)'
                              }
                              className={`flex-1 min-h-[34px] px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-colors ${
                                road.oneWay
                                  ? 'bg-amber-100 dark:bg-amber-950/70 hover:bg-amber-200 dark:hover:bg-amber-900 text-amber-800 dark:text-amber-200'
                                  : 'bg-slate-100 dark:bg-slate-800 hover:bg-amber-50 dark:hover:bg-amber-950/50 text-slate-700 dark:text-slate-200'
                              }`}
                            >
                              {road.oneWay ? (
                                <>
                                  <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
                                  <span>2 mãos</span>
                                </>
                              ) : (
                                <>
                                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                                  <span>1 mão</span>
                                </>
                              )}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onStartBranchFromRoad(road)}
                            title="Criar uma nova via conectada a esta via"
                            className="flex-1 min-h-[34px] px-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center justify-center gap-1"
                          >
                            <GitBranch className="w-3.5 h-3.5 shrink-0" />
                            <span>Via na via</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onRouteToCustomRoad(road);
                              setActiveTab('routes');
                            }}
                            className="flex-1 min-h-[34px] px-2 rounded-lg bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 dark:hover:bg-sky-900 text-xs font-semibold text-sky-700 dark:text-sky-300 flex items-center justify-center gap-1"
                          >
                            <Navigation className="w-3.5 h-3.5 shrink-0" />
                            <span>Ir</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Saved Pedestrian Crosswalks List */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Faixas de pedestres ({mapCrosswalks.length})
                </div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400">
                  Ruas realistas têm faixas automáticas
                </span>
              </div>

              {mapCrosswalks.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Nenhuma faixa manual adicionada ainda. Toque em{' '}
                  <strong>Faixa</strong> para colocar uma faixa de pedestres em qualquer rua.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  {mapCrosswalks.map((cw) => {
                    const canDelete =
                      !cw.ownerId ||
                      (Boolean(currentUserId) && cw.ownerId === currentUserId);
                    return (
                      <div
                        key={cw.id}
                        className="p-2.5 space-y-1.5 bg-white dark:bg-slate-900"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              🚸 {cw.name}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                              {Math.round(cw.widthMeters)} m · {Math.round(cw.bearingDeg)}°
                            </div>
                          </div>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => onDeleteMapCrosswalk(cw.id)}
                              aria-label={`Excluir ${cw.name}`}
                              title="Excluir faixa"
                              className="min-w-[32px] min-h-[32px] rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center justify-center shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onFocusMapCrosswalk(cw)}
                            className="flex-1 min-h-[32px] px-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Ver</span>
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => onRotateMapCrosswalk(cw)}
                              className="flex-1 min-h-[32px] px-2 rounded-lg bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900 text-xs font-semibold text-amber-800 dark:text-amber-200 flex items-center justify-center gap-1"
                            >
                              <RotateCw className="w-3.5 h-3.5" />
                              <span>Girar +15°</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              onRouteToMapCrosswalk(cw);
                              setActiveTab('routes');
                            }}
                            className="flex-1 min-h-[32px] px-2 rounded-lg bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 dark:hover:bg-sky-900 text-xs font-semibold text-sky-700 dark:text-sky-300 flex items-center justify-center gap-1"
                          >
                            <Navigation className="w-3.5 h-3.5" />
                            <span>Ir</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Saved Toll Plazas List */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Praças de pedágio ({mapTolls.length})
                </div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400">
                  Integra com Evitar pedágios
                </span>
              </div>

              {mapTolls.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Nenhum pedágio adicionado ainda. Toque em{' '}
                  <strong>Pedágio</strong> para colocar uma praça 3D com cabines e cancelas.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  {mapTolls.map((toll) => {
                    const canDelete =
                      !toll.ownerId ||
                      (Boolean(currentUserId) && toll.ownerId === currentUserId);
                    return (
                      <div
                        key={toll.id}
                        className="p-2.5 space-y-1.5 bg-white dark:bg-slate-900"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              🛂 {toll.name}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                              {formatTollFeeBrl(toll.feeAmount)} · {toll.lanesCount} cabines · {Math.round(toll.widthMeters)} m · {Math.round(toll.bearingDeg)}°
                            </div>
                          </div>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => onDeleteMapToll(toll.id)}
                              aria-label={`Excluir ${toll.name}`}
                              title="Excluir pedágio"
                              className="min-w-[32px] min-h-[32px] rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center justify-center shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onFocusMapToll(toll)}
                            className="flex-1 min-h-[32px] px-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Ver</span>
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => onRotateMapToll(toll)}
                              className="flex-1 min-h-[32px] px-2 rounded-lg bg-sky-50 dark:bg-sky-950/50 hover:bg-sky-100 dark:hover:bg-sky-900 text-xs font-semibold text-sky-800 dark:text-sky-200 flex items-center justify-center gap-1"
                            >
                              <RotateCw className="w-3.5 h-3.5" />
                              <span>Girar +15°</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              onRouteToMapToll(toll);
                              setActiveTab('routes');
                            }}
                            className="flex-1 min-h-[32px] px-2 rounded-lg bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 dark:hover:bg-sky-900 text-xs font-semibold text-sky-700 dark:text-sky-300 flex items-center justify-center gap-1"
                          >
                            <Navigation className="w-3.5 h-3.5" />
                            <span>Ir</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Saved Roundabouts List */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Rotatórias 3D ({mapRoundabouts.length})
                </div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400">
                  Pista circular e ilha central
                </span>
              </div>

              {mapRoundabouts.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Nenhuma rotatória adicionada ainda. Toque em{' '}
                  <strong>Rotatória</strong> para colocar uma rotatória 3D em qualquer cruzamento.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  {mapRoundabouts.map((rb) => {
                    const canDelete =
                      !rb.ownerId ||
                      (Boolean(currentUserId) && rb.ownerId === currentUserId);
                    return (
                      <div
                        key={rb.id}
                        className="p-2.5 space-y-1.5 bg-white dark:bg-slate-900"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              🔄 {rb.name}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                              Ø {Math.round(rb.outerRadiusMeters * 2)} m · Ilha {Math.round(rb.innerRadiusMeters)} m · {rb.lanesCount} faixa{rb.lanesCount === 1 ? '' : 's'}
                            </div>
                          </div>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => onDeleteMapRoundabout(rb.id)}
                              aria-label={`Excluir ${rb.name}`}
                              title="Excluir rotatória"
                              className="min-w-[32px] min-h-[32px] rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center justify-center shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onFocusMapRoundabout(rb)}
                            className="flex-1 min-h-[32px] px-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Ver</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onRouteToMapRoundabout(rb);
                              setActiveTab('routes');
                            }}
                            className="flex-1 min-h-[32px] px-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center justify-center gap-1"
                          >
                            <Navigation className="w-3.5 h-3.5" />
                            <span>Ir</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Saved 3D Bridges List */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Pontes em 3D ({mapBridges.length})
                </div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400">
                  Estaiada, Arco e Viaduto
                </span>
              </div>

              {mapBridges.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Nenhuma ponte adicionada ainda. Toque em{' '}
                  <strong>Ponte 3D</strong> para construir uma ponte sobre rios, lagos ou avenidas.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  {mapBridges.map((bridge) => {
                    const brMeta =
                      BRIDGE_STYLE_META[bridge.bridgeType] ??
                      BRIDGE_STYLE_META.cable_stayed;
                    const canDelete =
                      !bridge.ownerId ||
                      (Boolean(currentUserId) &&
                        bridge.ownerId === currentUserId);
                    return (
                      <div
                        key={bridge.id}
                        className="p-2.5 space-y-1.5 bg-white dark:bg-slate-900"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {brMeta.emoji} {bridge.name}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                              {brMeta.label} · {Math.round(bridge.lengthMeters)}m × {Math.round(bridge.widthMeters)}m · alt {Math.round(bridge.clearanceMeters)}m · {Math.round(bridge.bearingDeg)}°
                            </div>
                          </div>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => onDeleteMapBridge(bridge.id)}
                              aria-label={`Excluir ${bridge.name}`}
                              title="Excluir ponte"
                              className="min-w-[32px] min-h-[32px] rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center justify-center shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onFocusMapBridge(bridge)}
                            className="flex-1 min-h-[32px] px-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Ver 3D</span>
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => onRotateMapBridge(bridge)}
                              className="flex-1 min-h-[32px] px-2 rounded-lg bg-sky-50 dark:bg-sky-950/50 hover:bg-sky-100 dark:hover:bg-sky-900 text-xs font-semibold text-sky-800 dark:text-sky-200 flex items-center justify-center gap-1"
                            >
                              <RotateCw className="w-3.5 h-3.5" />
                              <span>Girar +15°</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              onRouteToMapBridge(bridge);
                              setActiveTab('routes');
                            }}
                            className="flex-1 min-h-[32px] px-2 rounded-lg bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 dark:hover:bg-sky-900 text-xs font-semibold text-sky-700 dark:text-sky-300 flex items-center justify-center gap-1"
                          >
                            <Navigation className="w-3.5 h-3.5" />
                            <span>Ir</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Saved Street Lights List */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Postes de luz ({mapStreetLights.length})
                </div>
                <button
                  type="button"
                  onClick={onToggleDarkMode}
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                    isDarkMode
                      ? 'bg-amber-400/20 text-amber-300'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {isDarkMode ? '🌙 Acesos agora' : '☀️ Acende à noite'}
                </button>
              </div>

              {mapStreetLights.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Nenhum poste instalado ainda. Toque em{' '}
                  <strong>Poste Luz</strong> para iluminar as ruas automaticamente durante a noite.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  {mapStreetLights.map((light) => {
                    const slMeta =
                      STREET_LIGHT_STYLE_META[light.lightStyle] ??
                      STREET_LIGHT_STYLE_META.single;
                    const canDelete =
                      !light.ownerId ||
                      (Boolean(currentUserId) &&
                        light.ownerId === currentUserId);
                    return (
                      <div
                        key={light.id}
                        className="p-2.5 space-y-1.5 bg-white dark:bg-slate-900"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {slMeta.emoji} {light.name}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                              {slMeta.label} · {Math.round(light.heightMeters)}m · {Math.round(light.bearingDeg)}° · {isDarkMode ? 'Aceso 🌙' : 'Modo dia ☀️'}
                            </div>
                          </div>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => onDeleteMapStreetLight(light.id)}
                              aria-label={`Excluir ${light.name}`}
                              title="Excluir poste"
                              className="min-w-[32px] min-h-[32px] rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center justify-center shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onFocusMapStreetLight(light)}
                            className="flex-1 min-h-[32px] px-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Ver</span>
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => onRotateMapStreetLight(light)}
                              className="flex-1 min-h-[32px] px-2 rounded-lg bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900 text-xs font-semibold text-amber-800 dark:text-amber-200 flex items-center justify-center gap-1"
                            >
                              <RotateCw className="w-3.5 h-3.5" />
                              <span>Girar +45°</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'saved' && (
          <div className="space-y-4">
            {!isAddingPlace ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onQuickStartPlaza}
                  className="min-h-[42px] px-3.5 rounded-xl bg-green-700 hover:bg-green-800 text-white font-semibold text-sm flex items-center justify-center gap-1.5 shadow-sm transition-colors shrink-0"
                >
                  <span aria-hidden="true">🌳</span>
                  <span>Add Praça</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleAddingPlace}
                  className="flex-1 min-h-[42px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors"
                >
                  <MapPin className="w-4 h-4 shrink-0" />
                  <span>Adicionar lugar</span>
                </button>
                {publicPlaces.length > 0 && (
                  <button
                    type="button"
                    onClick={onFocusAllPublicPlaces}
                    title="Mostrar todos os lugares no mapa"
                    className="min-h-[42px] px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-colors shrink-0"
                  >
                    <Eye className="w-4 h-4 shrink-0" />
                    <span>Ver todos</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {draftPlaceCategory === 'plaza' ? (
                      <span className="text-base leading-none shrink-0" aria-hidden="true">
                        🌳
                      </span>
                    ) : (
                      <MapPin className="w-4 h-4 text-rose-500 shrink-0" />
                    )}
                    <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {draftPlaceCategory === 'plaza'
                        ? 'Adicionar Praça no Mapa'
                        : 'Adicionar Lugar no Mapa'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={onCancelAddPlace}
                    className="min-h-[32px] px-2.5 rounded-lg text-xs font-semibold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-600 flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Cancelar</span>
                  </button>
                </div>

                <p className="text-[11px] text-slate-600 dark:text-slate-300 bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-800/50 rounded-xl px-2.5 py-2 leading-relaxed">
                  Clique no mapa para marcar o pino (ou arraste) e escolha a
                  categoria. Lugares públicos aparecem para{' '}
                  <strong>todo mundo ver e dar rota</strong>.
                </p>

                <input
                  type="text"
                  value={draftPlaceLabel}
                  onChange={(e) => onChangeDraftPlaceLabel(e.target.value)}
                  placeholder={
                    (
                      PLACE_CATEGORY_META[draftPlaceCategory] ??
                      PLACE_CATEGORY_META.other
                    ).placeholder
                  }
                  maxLength={120}
                  className="w-full h-10 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                />

                {/* Public POI Categories (visible to everyone) */}
                <div className="space-y-1.5">
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    Categorias públicas (todos veem no mapa)
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {PUBLIC_PLACE_CATEGORIES.map((catId) => {
                      const meta = PLACE_CATEGORY_META[catId];
                      const active = draftPlaceCategory === catId;
                      return (
                        <button
                          key={catId}
                          type="button"
                          onClick={() => onChangeDraftPlaceCategory(catId)}
                          className={`min-h-[36px] px-2.5 py-1.5 rounded-xl border text-left text-xs font-semibold flex items-center gap-1.5 transition-all ${
                            active
                              ? 'text-white shadow-sm'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-400'
                          }`}
                          style={
                            active
                              ? {
                                  backgroundColor: meta.color,
                                  borderColor: meta.color,
                                }
                              : undefined
                          }
                        >
                          <span className="text-sm leading-none shrink-0">
                            {meta.emoji}
                          </span>
                          <span className="truncate">{meta.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Private Categories */}
                <div className="space-y-1.5">
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Pessoal (só você vê)
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {PRIVATE_PLACE_CATEGORIES.map((catId) => {
                      const meta = PLACE_CATEGORY_META[catId];
                      const active = draftPlaceCategory === catId;
                      return (
                        <button
                          key={catId}
                          type="button"
                          onClick={() => onChangeDraftPlaceCategory(catId)}
                          className={`min-h-[36px] px-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                            active
                              ? 'bg-slate-900 dark:bg-sky-600 border-slate-900 dark:border-sky-500 text-white shadow-sm'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-400'
                          }`}
                        >
                          <span className="text-sm leading-none shrink-0">
                            {meta.emoji}
                          </span>
                          <span className="truncate">{meta.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 rounded-xl px-3 py-2 border border-slate-200/80 dark:border-slate-700/80">
                  <span className="font-mono-tabular truncate">
                    {draftPlaceCoords
                      ? formatCoordinates(
                          draftPlaceCoords.lat,
                          draftPlaceCoords.lng
                        )
                      : 'Clique no mapa para marcar'}
                  </span>
                  <button
                    type="button"
                    onClick={onUseGpsForPlace}
                    className="px-2.5 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-semibold whitespace-nowrap hover:bg-sky-100 dark:hover:bg-sky-900"
                  >
                    Usar GPS
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onSaveNewPlace}
                  disabled={!draftPlaceCoords}
                  className="w-full min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <Check className="w-4 h-4" />
                  <span>
                    {!draftPlaceCoords
                      ? 'Marque um ponto no mapa'
                      : isPublicPlaceCategory(draftPlaceCategory)
                        ? 'Publicar lugar para todos'
                        : 'Salvar lugar privado'}
                  </span>
                </button>
              </div>
            )}

            {/* Category Filter Strip */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Filtrar lugares públicos por categoria
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 gps-scroll">
                <button
                  type="button"
                  onClick={() => onChangePlaceCategoryFilter('all')}
                  className={`h-8 px-2.5 rounded-xl text-xs font-semibold whitespace-nowrap border transition-colors shrink-0 ${
                    placeCategoryFilter === 'all'
                      ? 'bg-slate-900 text-white border-slate-800 dark:bg-sky-600 dark:border-sky-500'
                      : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-transparent hover:border-slate-300'
                  }`}
                >
                  Todos ({publicPlaces.length})
                </button>
                {PUBLIC_PLACE_CATEGORIES.map((catId) => {
                  const meta = PLACE_CATEGORY_META[catId];
                  const count = publicPlaces.filter(
                    (p) => p.category === catId
                  ).length;
                  const active = placeCategoryFilter === catId;
                  return (
                    <button
                      key={catId}
                      type="button"
                      onClick={() => onChangePlaceCategoryFilter(catId)}
                      className={`h-8 px-2.5 rounded-xl text-xs font-semibold whitespace-nowrap border flex items-center gap-1 transition-colors shrink-0 ${
                        active
                          ? 'text-white shadow-sm'
                          : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border-transparent hover:border-slate-300'
                      }`}
                      style={
                        active
                          ? {
                              backgroundColor: meta.color,
                              borderColor: meta.color,
                            }
                          : undefined
                      }
                    >
                      <span>{meta.emoji}</span>
                      <span>{meta.label}</span>
                      {count > 0 && (
                        <span className="text-[10px] opacity-80 tabular-nums">
                          ({count})
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Public Community Places List */}
            {(() => {
              const filteredPublic =
                placeCategoryFilter === 'all'
                  ? publicPlaces
                  : publicPlaces.filter(
                      (p) => p.category === placeCategoryFilter
                    );
              if (filteredPublic.length === 0) {
                return (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-1 leading-relaxed">
                    {publicPlaces.length === 0
                      ? 'Nenhum lugar público adicionado ainda. Toque em Adicionar lugar e marque Restaurantes, Hospitais, Concessionárias, Fast Food, Farmácias e mais para todo mundo ver.'
                      : 'Nenhum lugar encontrado nessa categoria ainda.'}
                  </p>
                );
              }
              return (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Lugares públicos no mapa ({filteredPublic.length})
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                    {filteredPublic.map((place) => {
                      const meta =
                        PLACE_CATEGORY_META[place.category] ??
                        PLACE_CATEGORY_META.other;
                      const canDelete =
                        !place.ownerId ||
                        (Boolean(currentUserId) &&
                          place.ownerId === currentUserId);
                      const creatorTag =
                        !place.ownerId ||
                        (Boolean(currentUserId) &&
                          place.ownerId === currentUserId)
                          ? 'Seu lugar'
                          : `Por ${place.creatorName || 'Motorista'}`;
                      return (
                        <div
                          key={place.id}
                          className="p-3 space-y-2 bg-white dark:bg-slate-900"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2.5 min-w-0 flex-1">
                              <span
                                className="w-9 h-9 rounded-xl flex items-center justify-center text-base text-white shrink-0 shadow-sm"
                                style={{backgroundColor: meta.color}}
                              >
                                {meta.emoji}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span
                                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${meta.badgeClass}`}
                                  >
                                    {meta.label}
                                  </span>
                                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                                    · {creatorTag}
                                  </span>
                                </div>
                                <div className="text-sm font-semibold text-slate-900 dark:text-white truncate mt-1">
                                  {place.label}
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                  {place.address}
                                </div>
                              </div>
                            </div>

                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => onDeletePublicPlace(place.id)}
                                aria-label={`Excluir ${place.label}`}
                                title="Excluir lugar"
                                className="min-w-[34px] min-h-[34px] rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center justify-center shrink-0"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onFocusPublicPlace(place)}
                              className="flex-1 min-h-[34px] px-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1"
                            >
                              <Eye className="w-3.5 h-3.5 shrink-0" />
                              <span>Ver</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onRouteToPublicPlace(place);
                                setActiveTab('routes');
                              }}
                              className="flex-1 min-h-[34px] px-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-xs font-semibold text-white flex items-center justify-center gap-1"
                            >
                              <Navigation className="w-3.5 h-3.5 shrink-0" />
                              <span>Dar rota</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* Private Saved Places List */}
            {savedPlaces.length > 0 && (
              <div className="space-y-2 pt-1">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Seus locais privados ({savedPlaces.length})
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  {savedPlaces.map((item) => {
                    const Icon =
                      item.category === 'home'
                        ? Home
                        : item.category === 'work'
                          ? Briefcase
                          : MapPin;
                    return (
                      <div
                        key={item.id}
                        className="p-3 flex items-center justify-between gap-2 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onSelectSavedPlace(item);
                            setActiveTab('routes');
                          }}
                          className="flex items-center gap-3 min-w-0 flex-1 text-left min-h-[44px]"
                        >
                          <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                              {item.label}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              {item.address}
                            </div>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => onRemoveSavedPlace(item.id)}
                          aria-label={`Remover ${item.label}`}
                          className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'regions' && (
          <div className="space-y-4">
            {/* Quick buttons: Bairro, Cidade, Estado, País */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Escolha o que marcar no mapa
              </div>
              <div className="grid grid-cols-2 gap-2">
                {MAP_REGION_TYPES.map((type) => {
                  const meta = MAP_REGION_META[type];
                  const active = isAddingRegion && draftRegionType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => onStartAddRegion(type)}
                      className={`min-h-[44px] px-3 py-2 rounded-xl border text-left text-xs font-bold flex items-center gap-2 transition-all shadow-xs ${
                        active
                          ? 'text-white shadow-sm'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-violet-400'
                      }`}
                      style={
                        active
                          ? {
                              backgroundColor: meta.color,
                              borderColor: meta.color,
                            }
                          : undefined
                      }
                    >
                      <span className="text-base leading-none shrink-0">
                        {meta.emoji}
                      </span>
                      <span className="truncate">+ {meta.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {isAddingRegion && (() => {
              const activeMeta =
                MAP_REGION_META[draftRegionType] ?? MAP_REGION_META.neighborhood;
              return (
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Globe
                        className="w-4 h-4 shrink-0"
                        style={{color: activeMeta.color}}
                      />
                      <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        Novo(a) {activeMeta.label} no Mapa
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={onCancelAddRegion}
                      className="min-h-[32px] px-2.5 rounded-lg text-xs font-semibold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-600 flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Cancelar</span>
                    </button>
                  </div>

                  <p className="text-[11px] text-slate-600 dark:text-slate-300 bg-violet-50/80 dark:bg-violet-950/30 border border-violet-200/70 dark:border-violet-800/50 rounded-xl px-2.5 py-2 leading-relaxed">
                    Clique no mapa para posicionar o nome de{' '}
                    <strong>{activeMeta.label}</strong> (ou arraste o marcador).
                    Todos podem ver e traçar rota até aqui.
                  </p>

                  <div className="grid grid-cols-4 gap-1">
                    {MAP_REGION_TYPES.map((type) => {
                      const meta = MAP_REGION_META[type];
                      const selected = draftRegionType === type;
                      return (
                        <button
                          key={type}
                          type="button"
                          onClick={() => onChangeDraftRegionType(type)}
                          className={`min-h-[34px] px-1 rounded-lg border text-[11px] font-bold transition-colors ${
                            selected
                              ? 'text-white shadow-sm'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                          }`}
                          style={
                            selected
                              ? {
                                  backgroundColor: meta.color,
                                  borderColor: meta.color,
                                }
                              : undefined
                          }
                        >
                          {meta.label}
                        </button>
                      );
                    })}
                  </div>

                  <input
                    type="text"
                    value={draftRegionName}
                    onChange={(e) => onChangeDraftRegionName(e.target.value)}
                    placeholder={activeMeta.placeholder}
                    maxLength={120}
                    className="w-full h-10 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                  />

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
                      <span className="font-medium">Tamanho da área no mapa</span>
                      <span className="font-bold tabular-nums">
                        {formatDistance(draftRegionRadiusMeters)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={activeMeta.minRadiusMeters}
                      max={activeMeta.maxRadiusMeters}
                      step={Math.max(
                        50,
                        Math.round(
                          (activeMeta.maxRadiusMeters -
                            activeMeta.minRadiusMeters) /
                            40
                        )
                      )}
                      value={draftRegionRadiusMeters}
                      onChange={(e) =>
                        onChangeDraftRegionRadiusMeters(Number(e.target.value))
                      }
                      className="w-full accent-violet-600"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 rounded-xl px-3 py-2 border border-slate-200/80 dark:border-slate-700/80">
                    <span className="font-mono-tabular truncate">
                      {draftRegionCoords
                        ? formatCoordinates(
                            draftRegionCoords.lat,
                            draftRegionCoords.lng
                          )
                        : 'Clique no mapa para marcar'}
                    </span>
                    <button
                      type="button"
                      onClick={onUseGpsForRegion}
                      className="px-2.5 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-semibold whitespace-nowrap hover:bg-sky-100 dark:hover:bg-sky-900"
                    >
                      Usar GPS
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={onSaveNewRegion}
                    disabled={!draftRegionCoords || !draftRegionName.trim()}
                    className="w-full min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    <Check className="w-4 h-4" />
                    <span>
                      {!draftRegionCoords
                        ? 'Clique no mapa para posicionar'
                        : !draftRegionName.trim()
                          ? `Digite o nome do(a) ${activeMeta.label}`
                          : `Salvar ${activeMeta.label} no mapa`}
                    </span>
                  </button>
                </div>
              );
            })()}

            {/* Region Type Filter Strip */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Filtrar por tipo
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 gps-scroll">
                <button
                  type="button"
                  onClick={() => onChangeRegionTypeFilter('all')}
                  className={`h-8 px-2.5 rounded-xl text-xs font-semibold whitespace-nowrap border transition-colors shrink-0 ${
                    regionTypeFilter === 'all'
                      ? 'bg-slate-900 text-white border-slate-800 dark:bg-violet-600 dark:border-violet-500'
                      : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-transparent hover:border-slate-300'
                  }`}
                >
                  Todos ({mapRegions.length})
                </button>
                {MAP_REGION_TYPES.map((type) => {
                  const meta = MAP_REGION_META[type];
                  const count = mapRegions.filter(
                    (r) => r.regionType === type
                  ).length;
                  const active = regionTypeFilter === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => onChangeRegionTypeFilter(type)}
                      className={`h-8 px-2.5 rounded-xl text-xs font-semibold whitespace-nowrap border flex items-center gap-1 transition-colors shrink-0 ${
                        active
                          ? 'text-white shadow-sm'
                          : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border-transparent hover:border-slate-300'
                      }`}
                      style={
                        active
                          ? {
                              backgroundColor: meta.color,
                              borderColor: meta.color,
                            }
                          : undefined
                      }
                    >
                      <span>{meta.emoji}</span>
                      <span>{meta.pluralLabel}</span>
                      {count > 0 && (
                        <span className="text-[10px] opacity-80 tabular-nums">
                          ({count})
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Regions List */}
            {(() => {
              const filteredRegions =
                regionTypeFilter === 'all'
                  ? mapRegions
                  : mapRegions.filter((r) => r.regionType === regionTypeFilter);
              if (filteredRegions.length === 0) {
                return (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-1 leading-relaxed">
                    Nenhum bairro, cidade, estado ou país marcado ainda. Toque
                    em <strong>+ Bairro</strong>, <strong>+ Cidade</strong>,{' '}
                    <strong>+ Estado</strong> ou <strong>+ País</strong> acima
                    para escrever no mapa.
                  </p>
                );
              }
              return (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Bairros, cidades, estados e países ({filteredRegions.length})
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                    {filteredRegions.map((region) => {
                      const meta =
                        MAP_REGION_META[region.regionType] ??
                        MAP_REGION_META.neighborhood;
                      const canDelete =
                        !region.ownerId ||
                        (Boolean(currentUserId) &&
                          region.ownerId === currentUserId);
                      const creatorTag =
                        !region.ownerId ||
                        (Boolean(currentUserId) &&
                          region.ownerId === currentUserId)
                          ? 'Criado por você'
                          : `Por ${region.creatorName || 'Motorista'}`;
                      return (
                        <div
                          key={region.id}
                          className="p-3 space-y-2 bg-white dark:bg-slate-900"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2.5 min-w-0 flex-1">
                              <span
                                className="w-9 h-9 rounded-xl flex items-center justify-center text-base text-white shrink-0 shadow-sm"
                                style={{backgroundColor: meta.color}}
                              >
                                {meta.emoji}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span
                                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${meta.badgeClass}`}
                                  >
                                    {meta.label}
                                  </span>
                                  <span className="text-[10px] text-slate-400 tabular-nums">
                                    · Raio {formatDistance(region.radiusMeters)}
                                  </span>
                                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                                    · {creatorTag}
                                  </span>
                                </div>
                                <div className="text-sm font-semibold text-slate-900 dark:text-white truncate mt-1">
                                  {region.name}
                                </div>
                              </div>
                            </div>

                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => onDeleteMapRegion(region.id)}
                                aria-label={`Excluir ${region.name}`}
                                title="Excluir região"
                                className="min-w-[34px] min-h-[34px] rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center justify-center shrink-0"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onFocusMapRegion(region)}
                              className="flex-1 min-h-[34px] px-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1"
                            >
                              <Eye className="w-3.5 h-3.5 shrink-0" />
                              <span>Ver</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onRouteToMapRegion(region);
                                setActiveTab('routes');
                              }}
                              className="flex-1 min-h-[34px] px-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-xs font-semibold text-white flex items-center justify-center gap-1"
                            >
                              <Navigation className="w-3.5 h-3.5 shrink-0" />
                              <span>Dar rota</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {activeTab === 'buildings' && (
          <div className="space-y-4">
            {!isAddingBuilding ? (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={onToggleAddingBuilding}
                  className="w-full min-h-[46px] px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors"
                >
                  <Building2 className="w-4 h-4" />
                  <span>Add Edifício 3D</span>
                </button>

                {copiedBuilding && (
                  <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                          Edifício 3D copiado
                        </div>
                        <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {copiedBuilding.name} ({copiedBuilding.heightMeters}m ·{' '}
                          {copiedBuilding.widthMeters}×{copiedBuilding.depthMeters}m)
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={onClearCopiedBuilding}
                        aria-label="Limpar edifício copiado"
                        title="Limpar cópia"
                        className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-white/70 dark:hover:bg-slate-800 flex items-center justify-center shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={onStartPasteBuilding}
                      className="w-full min-h-[40px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors"
                    >
                      <ClipboardPaste className="w-4 h-4" />
                      <span>Colar Edifício 3D no mapa</span>
                    </button>
                  </div>
                )}

                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Construa casas, farmácias, fábricas, hospitais, postos,
                  escolas, mercados, igrejas, restaurantes e estádios em 3D
                  realistas no mapa ou clique em <strong>Copiar</strong> para
                  colar em outros pontos.
                </p>
              </div>
            ) : (
              (() => {
                const draftBuildingMeta =
                  BUILDING_STYLE_META[draftBuildingType] ??
                  BUILDING_STYLE_META.commercial;
                const floorsApprox = Math.max(
                  1,
                  Math.round(draftBuildingHeightMeters / 3.2)
                );

                return (
                  <div className="p-3.5 rounded-xl bg-indigo-50/90 dark:bg-indigo-950/35 border border-indigo-200 dark:border-indigo-900 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                        {isPastingBuilding
                          ? 'Colar Edifício 3D'
                          : 'Novo Edifício 3D'}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={onCopyCurrentDraftBuilding}
                          title="Copiar estas medidas e estilo"
                          className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-300 hover:underline flex items-center gap-1"
                        >
                          <Copy className="w-3 h-3" />
                          <span>Copiar</span>
                        </button>
                        <button
                          type="button"
                          onClick={onCancelAddBuilding}
                          className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        Tipo do edifício
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {BUILDING_STYLE_TYPES.map((bType) => {
                          const meta = BUILDING_STYLE_META[bType];
                          const active = draftBuildingType === bType;
                          return (
                            <button
                              key={bType}
                              type="button"
                              onClick={() => onChangeDraftBuildingType(bType)}
                              className={`min-h-[36px] px-1.5 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 border transition-colors ${
                                active
                                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                              }`}
                            >
                              <span>{meta.emoji}</span>
                              <span className="truncate">{meta.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        Nome do edifício 3D
                      </label>
                      <input
                        type="text"
                        value={draftBuildingName}
                        onChange={(e) =>
                          onChangeDraftBuildingName(e.target.value)
                        }
                        placeholder={draftBuildingMeta.placeholder}
                        className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-slate-600 dark:text-slate-300">
                            Altura
                          </span>
                          <span className="font-bold text-indigo-700 dark:text-indigo-300 tabular-nums">
                            {draftBuildingHeightMeters}m (~{floorsApprox} and.)
                          </span>
                        </div>
                        <input
                          type="range"
                          min={4}
                          max={400}
                          step={2}
                          value={draftBuildingHeightMeters}
                          onChange={(e) =>
                            onChangeDraftBuildingHeightMeters(
                              Number(e.target.value)
                            )
                          }
                          className="w-full accent-indigo-600"
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-slate-600 dark:text-slate-300">
                            Rotação
                          </span>
                          <span className="font-bold text-indigo-700 dark:text-indigo-300 tabular-nums">
                            {draftBuildingRotationDeg}°
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={355}
                          step={5}
                          value={draftBuildingRotationDeg}
                          onChange={(e) =>
                            onChangeDraftBuildingRotationDeg(
                              Number(e.target.value)
                            )
                          }
                          className="w-full accent-indigo-600"
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-slate-600 dark:text-slate-300">
                            Largura
                          </span>
                          <span className="font-bold text-indigo-700 dark:text-indigo-300 tabular-nums">
                            {draftBuildingWidthMeters}m
                          </span>
                        </div>
                        <input
                          type="range"
                          min={8}
                          max={300}
                          step={2}
                          value={draftBuildingWidthMeters}
                          onChange={(e) =>
                            onChangeDraftBuildingWidthMeters(
                              Number(e.target.value)
                            )
                          }
                          className="w-full accent-indigo-600"
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-slate-600 dark:text-slate-300">
                            Profundidade
                          </span>
                          <span className="font-bold text-indigo-700 dark:text-indigo-300 tabular-nums">
                            {draftBuildingDepthMeters}m
                          </span>
                        </div>
                        <input
                          type="range"
                          min={8}
                          max={300}
                          step={2}
                          value={draftBuildingDepthMeters}
                          onChange={(e) =>
                            onChangeDraftBuildingDepthMeters(
                              Number(e.target.value)
                            )
                          }
                          className="w-full accent-indigo-600"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        Cor da fachada 3D
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {BUILDING_COLOR_PRESETS.map((hex) => {
                          const selected =
                            draftBuildingColor.toLowerCase() ===
                            hex.toLowerCase();
                          return (
                            <button
                              key={hex}
                              type="button"
                              onClick={() => onChangeDraftBuildingColor(hex)}
                              title={`Cor ${hex}`}
                              aria-label={`Cor ${hex}`}
                              className={`w-7 h-7 rounded-lg border-2 transition-transform ${
                                selected
                                  ? 'border-slate-900 dark:border-white scale-110 shadow-sm'
                                  : 'border-white dark:border-slate-700'
                              }`}
                              style={{backgroundColor: hex}}
                            />
                          );
                        })}
                      </div>
                    </div>

                    <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2">
                      <div className="text-[11px] text-slate-600 dark:text-slate-300">
                        {draftBuildingCoords
                          ? `Posição: ${formatCoordinates(
                              draftBuildingCoords.lat,
                              draftBuildingCoords.lng
                            )}`
                          : 'Clique no mapa para posicionar o edifício 3D'}
                      </div>
                      <button
                        type="button"
                        onClick={onUseGpsForBuilding}
                        className="w-full min-h-[34px] px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1.5"
                      >
                        <Compass className="w-3.5 h-3.5 text-indigo-500" />
                        <span>Colocar no meu GPS atual</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={!draftBuildingCoords}
                      onClick={onSaveNewBuilding}
                      className={`w-full min-h-[42px] px-3 rounded-xl disabled:opacity-40 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                        isPastingBuilding
                          ? 'bg-emerald-600 hover:bg-emerald-700'
                          : 'bg-indigo-600 hover:bg-indigo-700'
                      }`}
                    >
                      {isPastingBuilding ? (
                        <ClipboardPaste className="w-4 h-4" />
                      ) : (
                        <Check className="w-4 h-4" />
                      )}
                      <span>
                        {isPastingBuilding
                          ? 'Colar Edifício 3D no mapa'
                          : 'Salvar Edifício 3D no mapa'}
                      </span>
                    </button>
                  </div>
                );
              })()
            )}

            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Edifícios 3D no mapa ({mapBuildings.length})
              </div>

              {mapBuildings.length === 0 ? (
                <div className="text-xs text-slate-500 dark:text-slate-400 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 text-center">
                  Nenhum edifício 3D construído ainda. Clique em{' '}
                  <strong>Add Edifício 3D</strong> para levantar um prédio no
                  mapa.
                </div>
              ) : (
                <div className="space-y-2">
                  {mapBuildings.map((building) => {
                    const meta =
                      BUILDING_STYLE_META[building.buildingType] ??
                      BUILDING_STYLE_META.commercial;
                    const canDelete =
                      !building.ownerId || building.ownerId === currentUserId;
                    return (
                      <div
                        key={building.id}
                        className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2 min-w-0">
                            <span
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-base shrink-0 border border-black/10"
                              style={{backgroundColor: `${building.color}22`}}
                            >
                              {meta.emoji}
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950/60 text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                                  <span>{meta.label}</span>
                                </span>
                                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                  {building.heightMeters}m · {building.widthMeters}×
                                  {building.depthMeters}m
                                </span>
                              </div>
                              <div className="text-sm font-semibold text-slate-900 dark:text-white truncate mt-1">
                                {building.name}
                              </div>
                              {building.creatorName && (
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                  Por {building.creatorName}
                                </div>
                              )}
                            </div>
                          </div>

                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => onDeleteMapBuilding(building.id)}
                              aria-label={`Excluir ${building.name}`}
                              title="Excluir edifício 3D"
                              className="min-w-[34px] min-h-[34px] rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center justify-center shrink-0"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onFocusMapBuilding(building)}
                            className="flex-1 min-h-[34px] px-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5 shrink-0" />
                            <span>Ver 3D</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onCopyMapBuilding(building)}
                            title="Copiar este edifício 3D para colar em outro lugar"
                            className="min-h-[34px] px-2.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/70 text-xs font-semibold text-indigo-700 dark:text-indigo-300 flex items-center justify-center gap-1"
                          >
                            <Copy className="w-3.5 h-3.5 shrink-0" />
                            <span>Copiar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onRouteToMapBuilding(building);
                              setActiveTab('routes');
                            }}
                            className="flex-1 min-h-[34px] px-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-xs font-semibold text-white flex items-center justify-center gap-1"
                          >
                            <Navigation className="w-3.5 h-3.5 shrink-0" />
                            <span>Dar rota</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'waterways' && (
          <div className="space-y-4">
            {/* Quick buttons: Rio, Lago, Córrego */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Adicionar água no mapa
              </div>
              <div className="grid grid-cols-3 gap-2">
                {WATERWAY_TYPES.map((type) => {
                  const meta = WATERWAY_META[type];
                  const active = isDrawingWaterway && draftWaterType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => onStartAddWaterway(type)}
                      className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-xs ${
                        active
                          ? 'text-white shadow-sm'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-cyan-400'
                      }`}
                      style={
                        active
                          ? {
                              backgroundColor: meta.color,
                              borderColor: meta.color,
                            }
                          : undefined
                      }
                    >
                      <span className="text-base leading-none shrink-0">
                        {meta.emoji}
                      </span>
                      <span className="truncate">+ {meta.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {isDrawingWaterway && (() => {
              const wMeta =
                WATERWAY_META[draftWaterType] ?? WATERWAY_META.river;
              const draftWaterLenMeters =
                computePolylineLengthMeters(draftWaterPoints);
              const canSaveWaterway =
                draftWaterPoints.length >= wMeta.minPointsRequired;

              return (
                <div className="p-3.5 rounded-2xl bg-cyan-50/80 dark:bg-cyan-950/35 border border-cyan-200 dark:border-cyan-800/80 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Waves
                        className="w-4 h-4 shrink-0"
                        style={{color: wMeta.color}}
                      />
                      <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        Desenhar {wMeta.label} no Mapa
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={onCancelAddWaterway}
                      className="min-h-[32px] px-2.5 rounded-lg text-xs font-semibold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-600 flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Cancelar</span>
                    </button>
                  </div>

                  <p className="text-[11px] text-slate-600 dark:text-slate-300 bg-white/85 dark:bg-slate-900/70 border border-cyan-200/70 dark:border-cyan-800/50 rounded-xl px-2.5 py-2 leading-relaxed">
                    {wMeta.hint} Arraste os pontos azuis para ajustar.
                  </p>

                  <div className="grid grid-cols-3 gap-1.5">
                    {WATERWAY_TYPES.map((type) => {
                      const meta = WATERWAY_META[type];
                      const selected = draftWaterType === type;
                      return (
                        <button
                          key={type}
                          type="button"
                          onClick={() => onChangeDraftWaterType(type)}
                          className={`min-h-[36px] px-1.5 rounded-lg border text-xs font-bold flex items-center justify-center gap-1 transition-colors ${
                            selected
                              ? 'text-white shadow-sm'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                          }`}
                          style={
                            selected
                              ? {
                                  backgroundColor: meta.color,
                                  borderColor: meta.color,
                                }
                              : undefined
                          }
                        >
                          <span>{meta.emoji}</span>
                          <span>{meta.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <input
                    type="text"
                    value={draftWaterName}
                    onChange={(e) => onChangeDraftWaterName(e.target.value)}
                    placeholder={wMeta.placeholder}
                    maxLength={140}
                    className="w-full h-10 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
                  />

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
                      <span className="font-medium">
                        {draftWaterType === 'lake'
                          ? 'Diâmetro do lago (com 1 ponto)'
                          : `Largura do ${wMeta.label.toLowerCase()}`}
                      </span>
                      <span className="font-bold text-cyan-700 dark:text-cyan-300 tabular-nums">
                        {formatDistance(draftWaterWidthMeters)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={wMeta.minWidthMeters}
                      max={wMeta.maxWidthMeters}
                      step={draftWaterType === 'lake' ? 10 : 2}
                      value={draftWaterWidthMeters}
                      onChange={(e) =>
                        onChangeDraftWaterWidthMeters(Number(e.target.value))
                      }
                      className="w-full accent-cyan-600"
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 rounded-xl px-3 py-2 border border-slate-200/80 dark:border-slate-700/80">
                    <span>
                      <strong>{draftWaterPoints.length}</strong> ponto(s)
                      marcados
                    </span>
                    <span className="tabular-nums font-semibold">
                      {draftWaterType !== 'lake'
                        ? formatDistance(draftWaterLenMeters)
                        : draftWaterPoints.length >= 3
                          ? 'Área fechada'
                          : formatDistance(draftWaterWidthMeters)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={onAddWaterwayPointAtGps}
                      title="Marcar ponto na posição atual do GPS"
                      className="flex-1 min-h-[38px] px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Ponto GPS</span>
                    </button>
                    <button
                      type="button"
                      onClick={onUndoWaterwayPoint}
                      disabled={draftWaterPoints.length === 0}
                      title="Desfazer último ponto"
                      className="min-h-[38px] px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 flex items-center justify-center gap-1"
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                      <span>Desfazer</span>
                    </button>
                    <button
                      type="button"
                      onClick={onClearDraftWaterway}
                      disabled={draftWaterPoints.length === 0}
                      title="Limpar pontos"
                      className="min-h-[38px] px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-40 flex items-center justify-center"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={onSaveNewWaterway}
                    disabled={!canSaveWaterway}
                    className="w-full min-h-[42px] px-4 rounded-xl bg-cyan-600 hover:bg-cyan-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    <Check className="w-4 h-4" />
                    <span>
                      {!canSaveWaterway
                        ? `Marque ${wMeta.minPointsRequired}+ ponto(s) no mapa`
                        : `Salvar ${wMeta.label} no mapa`}
                    </span>
                  </button>
                </div>
              );
            })()}

            {/* Waterway Type Filter Strip */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Filtrar por tipo
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 gps-scroll">
                <button
                  type="button"
                  onClick={() => setWaterwayFilter('all')}
                  className={`h-8 px-2.5 rounded-xl text-xs font-semibold whitespace-nowrap border transition-colors shrink-0 ${
                    waterwayFilter === 'all'
                      ? 'bg-slate-900 text-white border-slate-800 dark:bg-cyan-600 dark:border-cyan-500'
                      : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-transparent hover:border-slate-300'
                  }`}
                >
                  Todos ({mapWaterways.length})
                </button>
                {WATERWAY_TYPES.map((type) => {
                  const meta = WATERWAY_META[type];
                  const count = mapWaterways.filter(
                    (w) => w.waterType === type
                  ).length;
                  const active = waterwayFilter === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setWaterwayFilter(type)}
                      className={`h-8 px-2.5 rounded-xl text-xs font-semibold whitespace-nowrap border flex items-center gap-1 transition-colors shrink-0 ${
                        active
                          ? 'text-white shadow-sm'
                          : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border-transparent hover:border-slate-300'
                      }`}
                      style={
                        active
                          ? {
                              backgroundColor: meta.color,
                              borderColor: meta.color,
                            }
                          : undefined
                      }
                    >
                      <span>{meta.emoji}</span>
                      <span>{meta.pluralLabel}</span>
                      {count > 0 && (
                        <span className="text-[10px] opacity-80 tabular-nums">
                          ({count})
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Saved Waterways List */}
            {(() => {
              const filteredWaterways =
                waterwayFilter === 'all'
                  ? mapWaterways
                  : mapWaterways.filter((w) => w.waterType === waterwayFilter);

              if (filteredWaterways.length === 0) {
                return (
                  <div className="text-xs text-slate-500 dark:text-slate-400 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 text-center">
                    Nenhum rio, lago ou córrego adicionado ainda. Toque em{' '}
                    <strong>+ Rio</strong>, <strong>+ Lago</strong> ou{' '}
                    <strong>+ Córrego</strong> acima para desenhar no mapa.
                  </div>
                );
              }

              return (
                <div className="space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Rios, lagos e córregos ({filteredWaterways.length})
                  </div>
                  <div className="space-y-2">
                    {filteredWaterways.map((w) => {
                      const meta = WATERWAY_META[w.waterType] ?? WATERWAY_META.river;
                      const canDelete =
                        !w.ownerId || w.ownerId === currentUserId;
                      return (
                        <div
                          key={w.id}
                          className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2.5 min-w-0">
                              <span
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-base shrink-0 text-white shadow-xs"
                                style={{backgroundColor: meta.color}}
                              >
                                {meta.emoji}
                              </span>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span
                                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${meta.badgeClass}`}
                                  >
                                    {meta.label}
                                  </span>
                                  <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                                    {w.waterType === 'lake'
                                      ? w.points.length >= 3
                                        ? `${w.points.length} vértices`
                                        : `Diâm. ${formatDistance(w.widthMeters)}`
                                      : `Larg. ${formatDistance(w.widthMeters)} · ${formatDistance(computePolylineLengthMeters(w.points))}`}
                                  </span>
                                </div>
                                <div className="text-sm font-semibold text-slate-900 dark:text-white truncate mt-1">
                                  {w.name}
                                </div>
                                {w.creatorName && (
                                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                    Por {w.creatorName}
                                  </div>
                                )}
                              </div>
                            </div>

                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => onDeleteMapWaterway(w.id)}
                                aria-label={`Excluir ${w.name}`}
                                title="Excluir do mapa"
                                className="min-w-[34px] min-h-[34px] rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center justify-center shrink-0"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onFocusMapWaterway(w)}
                              className="flex-1 min-h-[34px] px-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1"
                            >
                              <Eye className="w-3.5 h-3.5 shrink-0" />
                              <span>Ver</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onRouteToMapWaterway(w);
                                setActiveTab('routes');
                              }}
                              className="flex-1 min-h-[34px] px-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-xs font-semibold text-white flex items-center justify-center gap-1"
                            >
                              <Navigation className="w-3.5 h-3.5 shrink-0" />
                              <span>Dar rota</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </div>
    </aside>
  );
}
