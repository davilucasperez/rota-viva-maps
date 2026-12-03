export type TravelModeOption =
  | 'DRIVING'
  | 'TWO_WHEELER'
  | 'WALKING'
  | 'BICYCLING'
  | 'TRANSIT';

export type MapTypeOption = 'roadmap' | 'satellite' | 'terrain';

export type MapViewMode = '3d' | '2d';

export type Map3DVisualMode = 'ROADMAP' | 'HYBRID' | 'SATELLITE';

export type VehicleCursorStyle = 'arrow' | 'car';

export type CustomRoadType =
  | 'rua'
  | 'rodovia'
  | 'rodoanel'
  | 'travessa'
  | 'avenida';

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface BoundingBox {
  south: number;
  west: number;
  north: number;
  east: number;
}

export interface CustomRoad {
  id: string;
  name: string;
  roadType: CustomRoadType;
  speedLimitKmh: number;
  points: Coordinates[];
  lengthMeters: number;
  center: Coordinates;
  createdAt: number;
  oneWay?: boolean;
  isRealistic?: boolean;
  ownerId?: string;
  creatorName?: string;
  isShared?: boolean;
}

export interface LocationEndpoint {
  id: string;
  label: string;
  address?: string;
  coordinates?: Coordinates;
  isCurrentGps?: boolean;
  placeId?: string;
}

export interface NavigationStepInfo {
  index: number;
  instruction: string;
  maneuver: string;
  distanceMeters: number;
  distanceText: string;
  durationText: string;
  startLocation: Coordinates | null;
  endLocation: Coordinates | null;
  path: Coordinates[];
}

export interface ComputedRouteInfo {
  id: string;
  description: string;
  distanceMeters: number;
  durationMillis: number;
  staticDurationMillis: number;
  distanceText: string;
  durationText: string;
  labels: string[];
  steps: NavigationStepInfo[];
  fullPath: Coordinates[];
  bounds: BoundingBox | null;
  usesCustomRoads?: boolean;
}

export type PublicPlaceCategory =
  | 'restaurant'
  | 'hospital'
  | 'dealership'
  | 'fast_food'
  | 'pharmacy'
  | 'gas_station'
  | 'supermarket'
  | 'hotel'
  | 'school'
  | 'shopping'
  | 'parking'
  | 'plaza'
  | 'other';

export type PrivatePlaceCategory = 'home' | 'work' | 'favorite';

export type AnyPlaceCategory = PublicPlaceCategory | PrivatePlaceCategory;

export interface SavedPlaceItem {
  id: string;
  label: string;
  category: PrivatePlaceCategory;
  address: string;
  coordinates: Coordinates;
  placeId?: string;
}

export interface PublicPlaceItem {
  id: string;
  label: string;
  category: PublicPlaceCategory;
  address: string;
  coordinates: Coordinates;
  createdAt: number;
  ownerId?: string;
  creatorName?: string;
  isShared?: boolean;
}

export type MapRegionType = 'neighborhood' | 'city' | 'state' | 'country';

export interface MapRegionItem {
  id: string;
  name: string;
  regionType: MapRegionType;
  coordinates: Coordinates;
  radiusMeters: number;
  createdAt: number;
  ownerId?: string;
  creatorName?: string;
  isShared?: boolean;
}

export type BuildingStyleType =
  | 'house'
  | 'pharmacy'
  | 'industrial'
  | 'hospital'
  | 'gas_station'
  | 'school'
  | 'supermarket'
  | 'church'
  | 'restaurant'
  | 'stadium'
  | 'commercial'
  | 'residential'
  | 'tower'
  | 'mall';

export interface MapBuildingItem {
  id: string;
  name: string;
  buildingType: BuildingStyleType;
  coordinates: Coordinates;
  widthMeters: number;
  depthMeters: number;
  heightMeters: number;
  rotationDeg: number;
  color: string;
  createdAt: number;
  ownerId?: string;
  creatorName?: string;
  isShared?: boolean;
}

export interface CopiedBuildingTemplate {
  name: string;
  buildingType: BuildingStyleType;
  widthMeters: number;
  depthMeters: number;
  heightMeters: number;
  rotationDeg: number;
  color: string;
}

export type WaterwayType = 'river' | 'lake' | 'stream';

export interface MapWaterwayItem {
  id: string;
  name: string;
  waterType: WaterwayType;
  widthMeters: number;
  points: Coordinates[];
  center: Coordinates;
  createdAt: number;
  ownerId?: string;
  creatorName?: string;
  isShared?: boolean;
}

export interface MapCrosswalkItem {
  id: string;
  name: string;
  coordinates: Coordinates;
  bearingDeg: number;
  widthMeters: number;
  createdAt: number;
  ownerId?: string;
  creatorName?: string;
  isShared?: boolean;
}

export interface MapTollItem {
  id: string;
  name: string;
  coordinates: Coordinates;
  bearingDeg: number;
  widthMeters: number;
  lanesCount: number;
  feeAmount: number;
  createdAt: number;
  ownerId?: string;
  creatorName?: string;
  isShared?: boolean;
}

export interface MapRoundaboutItem {
  id: string;
  name: string;
  coordinates: Coordinates;
  outerRadiusMeters: number;
  innerRadiusMeters: number;
  lanesCount: number;
  createdAt: number;
  ownerId?: string;
  creatorName?: string;
  isShared?: boolean;
}

export type BridgeStyleType = 'cable_stayed' | 'arch' | 'girder';

export interface MapBridgeItem {
  id: string;
  name: string;
  bridgeType: BridgeStyleType;
  coordinates: Coordinates;
  bearingDeg: number;
  lengthMeters: number;
  widthMeters: number;
  clearanceMeters: number;
  createdAt: number;
  ownerId?: string;
  creatorName?: string;
  isShared?: boolean;
}

export type StreetLightStyleType = 'single' | 'double' | 'modern_led';

export interface MapStreetLightItem {
  id: string;
  name: string;
  lightStyle: StreetLightStyleType;
  coordinates: Coordinates;
  bearingDeg: number;
  heightMeters: number;
  createdAt: number;
  ownerId?: string;
  creatorName?: string;
  isShared?: boolean;
}

export interface NearbyPlaceItem {
  id: string;
  name: string;
  address: string;
  coordinates: Coordinates;
  rating?: number | null;
  userRatingCount?: number | null;
  isOpen?: boolean | null;
  category: string;
}

export interface MapLayerSettings {
  traffic: boolean;
  transit: boolean;
  bicycling: boolean;
  mapType: MapTypeOption;
  darkMode: boolean;
}

export interface RouteOptions {
  avoidTolls: boolean;
  avoidHighways: boolean;
}

export interface GpsPositionState {
  coordinates: Coordinates | null;
  accuracyMeters: number | null;
  headingDeg: number | null;
  speedMps: number | null;
  timestamp: number | null;
  status: 'idle' | 'requesting' | 'active' | 'denied' | 'unavailable' | 'error';
  errorMessage: string | null;
}

export type ReportCategory =
  | 'radar'
  | 'traffic'
  | 'construction'
  | 'traffic_light'
  | 'stop_sign';

export interface RoadReportItem {
  id: string;
  category: ReportCategory;
  coordinates: Coordinates;
  createdAt: number;
  confirmedCount: number;
}

export interface TrafficLightItem {
  id: string;
  coordinates: Coordinates;
  source: 'osm' | 'report';
}
