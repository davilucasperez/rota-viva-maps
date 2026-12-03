import {useState} from 'react';
import {
  AlertTriangle,
  Box,
  Building2,
  Camera,
  Car,
  ChevronDown,
  ChevronUp,
  ClipboardPaste,
  Compass,
  Construction,
  Crosshair,
  Globe,
  Layers,
  MapPin,
  Minus,
  Moon,
  Navigation2,
  Orbit,
  Plus,
  Route,
  Satellite,
  Sun,
  Waves,
} from 'lucide-react';
import {
  AnyPlaceCategory,
  ComputedRouteInfo,
  Coordinates,
  GpsPositionState,
  MapLayerSettings,
  MapRegionType,
  MapViewMode,
  ReportCategory,
  VehicleCursorStyle,
  WaterwayType,
} from '../types/gps';
import {formatCoordinates} from '../utils/formatters';
import {MAP_REGION_META, MAP_REGION_TYPES} from '../utils/mapRegions';
import {WATERWAY_META, WATERWAY_TYPES} from '../utils/mapWaterways';
import {MapLibreControllerHandle} from './MapLibreView';

interface MapControlsOverlayProps {
  viewMode: MapViewMode;
  onChangeViewMode: (mode: MapViewMode) => void;
  webglSupported: boolean;
  mapControllerRef: React.MutableRefObject<MapLibreControllerHandle | null>;
  selectedRoute: ComputedRouteInfo | null;
  activePosition: Coordinates | null;
  destinationCoords: Coordinates | null;
  gps: GpsPositionState;
  followGps: boolean;
  onRecenterGps: () => void;
  layers: MapLayerSettings;
  onUpdateLayers: (next: Partial<MapLayerSettings>) => void;
  isNavigating: boolean;
  onReportIncident: (category: ReportCategory) => void;
  isDrawingRoad: boolean;
  isDrawingRealisticRoad?: boolean;
  onToggleDrawingRoad: () => void;
  onQuickStartRealisticRoad: () => void;
  isAddingPlace: boolean;
  draftPlaceCategory: AnyPlaceCategory;
  onToggleAddingPlace: () => void;
  onQuickStartPlaza: () => void;
  isAddingRegion: boolean;
  draftRegionType: MapRegionType;
  onQuickStartRegion: (type: MapRegionType) => void;
  onCancelAddRegion: () => void;
  isAddingBuilding: boolean;
  isPastingBuilding?: boolean;
  copiedBuildingName?: string | null;
  onToggleAddingBuilding: () => void;
  onStartPasteBuilding: () => void;
  isDrawingWaterway: boolean;
  draftWaterType: WaterwayType;
  onQuickStartWaterway: (type: WaterwayType) => void;
  onCancelAddWaterway: () => void;
  isAddingCrosswalk?: boolean;
  onToggleAddingCrosswalk: () => void;
  isAddingToll?: boolean;
  onToggleAddingToll: () => void;
  isAddingRoundabout?: boolean;
  onToggleAddingRoundabout: () => void;
  isAddingBridge?: boolean;
  onToggleAddingBridge: () => void;
  isAddingStreetLight?: boolean;
  onToggleAddingStreetLight: () => void;
  vehicleCursor: VehicleCursorStyle;
  onToggleVehicleCursor: () => void;
}

export function MapControlsOverlay({
  viewMode,
  onChangeViewMode,
  webglSupported,
  mapControllerRef,
  selectedRoute,
  activePosition,
  destinationCoords,
  gps,
  followGps,
  onRecenterGps,
  layers,
  onUpdateLayers,
  isNavigating,
  onReportIncident,
  isDrawingRoad,
  isDrawingRealisticRoad = false,
  onToggleDrawingRoad,
  onQuickStartRealisticRoad,
  isAddingPlace,
  draftPlaceCategory,
  onToggleAddingPlace,
  onQuickStartPlaza,
  isAddingRegion,
  draftRegionType,
  onQuickStartRegion,
  onCancelAddRegion,
  isAddingBuilding,
  isPastingBuilding = false,
  copiedBuildingName = null,
  onToggleAddingBuilding,
  onStartPasteBuilding,
  isDrawingWaterway,
  draftWaterType,
  onQuickStartWaterway,
  onCancelAddWaterway,
  isAddingCrosswalk = false,
  onToggleAddingCrosswalk,
  isAddingToll = false,
  onToggleAddingToll,
  isAddingRoundabout = false,
  onToggleAddingRoundabout,
  isAddingBridge = false,
  onToggleAddingBridge,
  isAddingStreetLight = false,
  onToggleAddingStreetLight,
  vehicleCursor,
  onToggleVehicleCursor,
}: MapControlsOverlayProps) {
  const [reportOpen, setReportOpen] = useState(false);
  const [regionsOpen, setRegionsOpen] = useState(false);
  const [waterwaysOpen, setWaterwaysOpen] = useState(false);
  const [studioOpen, setStudioOpen] = useState(true);

  const handleZoom = (direction: 'in' | 'out') => {
    mapControllerRef.current?.zoomBy(direction === 'in' ? 1.2 : -1.2);
  };

  const handleResetNorth = () => {
    mapControllerRef.current?.resetNorth();
  };

  const handleFlyOrOrbit = () => {
    if (viewMode !== '3d') return;
    if (selectedRoute) {
      mapControllerRef.current?.flyOverRoute(selectedRoute);
      return;
    }
    const target = destinationCoords ?? activePosition;
    if (target) {
      mapControllerRef.current?.orbitAround(target);
    }
  };

  return (
    <div
      className={`fixed right-4 z-30 flex flex-col items-end gap-2 transition-all ${
        isNavigating ? 'bottom-32 md:bottom-8' : 'bottom-24 md:bottom-5'
      }`}
    >
      {/* Unified Camera & View Control Rail */}
      <div className="flex flex-col items-end gap-2">
        {/* 3D / 2D Mode Switcher */}
        <div className="cartographic-glass rounded-2xl p-1 flex flex-col gap-1">
          <button
            type="button"
            onClick={() => onChangeViewMode('3d')}
            disabled={!webglSupported}
            title={
              webglSupported
                ? 'Mapa 3D com perspectiva'
                : 'WebGL indisponível neste dispositivo'
            }
            className={`w-9 h-9 rounded-xl text-xs font-bold flex items-center justify-center transition-all disabled:opacity-40 ${
              viewMode === '3d'
                ? 'bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-sm shadow-sky-500/30'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            3D
          </button>
          <button
            type="button"
            onClick={() => onChangeViewMode('2d')}
            title="Mapa 2D Plano"
            className={`w-9 h-9 rounded-xl text-xs font-bold flex items-center justify-center transition-all ${
              viewMode === '2d'
                ? 'bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-sm shadow-sky-500/30'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            2D
          </button>
        </div>

        {/* Tilt, Orbit, North, Zoom Rail */}
        <div className="flex flex-col cartographic-glass rounded-2xl overflow-hidden">
          {viewMode === '3d' && (
            <>
              <button
                type="button"
                onClick={() => mapControllerRef.current?.toggleTilt()}
                aria-label="Alternar inclinação 3D"
                title="Alternar inclinação 3D"
                className="w-10 h-10 flex items-center justify-center border-b border-slate-200/75 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-slate-800/80 transition-colors"
              >
                <Box className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleFlyOrOrbit}
                aria-label={selectedRoute ? 'Sobrevoar rota 3D' : 'Orbitar local'}
                title={selectedRoute ? 'Sobrevoar rota 3D' : 'Orbitar local'}
                className="w-10 h-10 flex items-center justify-center border-b border-slate-200/75 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-slate-800/80 transition-colors"
              >
                <Orbit className="w-4 h-4" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={handleResetNorth}
            aria-label="Alinhar ao norte"
            title="Alinhar ao norte"
            className="w-10 h-10 flex items-center justify-center md:border-b md:border-slate-200/75 md:dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-slate-800/80 transition-colors"
          >
            <Compass className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => handleZoom('in')}
            aria-label="Aproximar zoom"
            title="Aproximar"
            className="hidden md:flex w-10 h-10 items-center justify-center border-b border-slate-200/75 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-slate-800/80 transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => handleZoom('out')}
            aria-label="Afastar zoom"
            title="Afastar"
            className="hidden md:flex w-10 h-10 items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-slate-800/80 transition-colors"
          >
            <Minus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Unified Light/Dark Mode + Satellite Bar */}
      <div className="cartographic-glass rounded-2xl p-1 flex items-center gap-1">
        <button
          type="button"
          onClick={() => onUpdateLayers({darkMode: !layers.darkMode})}
          aria-label={layers.darkMode ? 'Modo claro' : 'Modo escuro'}
          title={
            layers.darkMode
              ? 'Modo claro (Automático: dia 06h–19h, noite 19h–06h)'
              : 'Modo escuro (Automático: dia 06h–19h, noite 19h–06h)'
          }
          className={`h-9 px-3 rounded-xl flex items-center gap-1.5 font-semibold text-xs transition-all ${
            !layers.darkMode
              ? 'bg-amber-50/90 text-amber-800 hover:bg-amber-100'
              : 'text-slate-200 hover:bg-slate-800'
          }`}
        >
          {layers.darkMode ? (
            <Sun className="w-3.5 h-3.5 shrink-0 text-amber-400" />
          ) : (
            <Moon className="w-3.5 h-3.5 shrink-0 text-indigo-600" />
          )}
          <span className="whitespace-nowrap">
            {layers.darkMode ? 'Modo claro' : 'Modo escuro'}
          </span>
        </button>

        <div className="w-px h-5 bg-slate-200 dark:bg-slate-700" />

        <button
          type="button"
          onClick={() =>
            onUpdateLayers({
              mapType: layers.mapType === 'satellite' ? 'roadmap' : 'satellite',
            })
          }
          aria-label={
            layers.mapType === 'satellite'
              ? 'Desativar vista satélite'
              : 'Ativar vista satélite'
          }
          title="Satélite"
          className={`h-9 px-3 rounded-xl flex items-center gap-1.5 font-semibold text-xs transition-all ${
            layers.mapType === 'satellite'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Satellite className="w-3.5 h-3.5 shrink-0" />
          <span className="whitespace-nowrap">Satélite</span>
        </button>
      </div>

      {/* Compact Estúdio do Mapa Creation Dock */}
      {!isNavigating && (
        <>
          {(waterwaysOpen || isDrawingWaterway) && (
            <div className="cartographic-glass rounded-2xl p-1.5 grid grid-cols-3 gap-1.5 w-[268px]">
              {WATERWAY_TYPES.map((type) => {
                const meta = WATERWAY_META[type];
                const active = isDrawingWaterway && draftWaterType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => {
                      setReportOpen(false);
                      setRegionsOpen(false);
                      onQuickStartWaterway(type);
                      setWaterwaysOpen(false);
                    }}
                    className={`h-9 px-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1 transition-all ${
                      active
                        ? 'text-white shadow-sm'
                        : 'bg-slate-50/90 dark:bg-slate-800/80 border-slate-200/80 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-cyan-400'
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
                    <span className="truncate">{meta.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {(regionsOpen || isAddingRegion) && (
            <div className="cartographic-glass rounded-2xl p-1.5 grid grid-cols-2 gap-1.5 w-[268px]">
              {MAP_REGION_TYPES.map((type) => {
                const meta = MAP_REGION_META[type];
                const active = isAddingRegion && draftRegionType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => {
                      setReportOpen(false);
                      setWaterwaysOpen(false);
                      onQuickStartRegion(type);
                      setRegionsOpen(false);
                    }}
                    className={`h-9 px-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all ${
                      active
                        ? 'text-white shadow-sm'
                        : 'bg-slate-50/90 dark:bg-slate-800/80 border-slate-200/80 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-violet-400'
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
                    <span className="truncate">{meta.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="cartographic-glass rounded-[20px] w-[268px] overflow-hidden">
            <button
              type="button"
              onClick={() => setStudioOpen((o) => !o)}
              className="w-full px-3 py-2 flex items-center justify-between gap-2 border-b border-slate-200/70 dark:border-slate-800/80 text-left hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
            >
              <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                <Layers className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                <span>Estúdio do Mapa</span>
              </span>
              {studioOpen ? (
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              ) : (
                <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
              )}
            </button>

            {studioOpen && (
              <div className="p-1.5 grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setReportOpen(false);
                    setRegionsOpen(false);
                    if (isDrawingWaterway) {
                      onCancelAddWaterway();
                      setWaterwaysOpen(false);
                    } else {
                      setWaterwaysOpen((o) => !o);
                    }
                  }}
                  aria-label="Adicionar rios, lagos e córregos no mapa"
                  title="Adicionar Rios, Lagos e Córregos"
                  className={`h-9 px-2.5 rounded-xl border flex items-center gap-1.5 font-semibold text-[11px] transition-all ${
                    isDrawingWaterway
                      ? 'bg-cyan-600 border-cyan-400 text-white shadow-sm'
                      : 'bg-slate-50/80 dark:bg-slate-800/70 border-slate-200/75 dark:border-slate-700/75 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800'
                  }`}
                >
                  <Waves
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isDrawingWaterway
                        ? 'text-white'
                        : 'text-cyan-600 dark:text-cyan-400'
                    }`}
                  />
                  <span className="truncate">
                    {isDrawingWaterway
                      ? WATERWAY_META[draftWaterType].label
                      : 'Rios / Lagos'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setReportOpen(false);
                    setWaterwaysOpen(false);
                    if (isAddingRegion) {
                      onCancelAddRegion();
                      setRegionsOpen(false);
                    } else {
                      setRegionsOpen((o) => !o);
                    }
                  }}
                  aria-label="Adicionar Bairro, Cidade, Estado ou País no mapa"
                  title="Bairro, Cidade, Estado e País"
                  className={`h-9 px-2.5 rounded-xl border flex items-center gap-1.5 font-semibold text-[11px] transition-all ${
                    isAddingRegion
                      ? 'bg-violet-600 border-violet-400 text-white shadow-sm'
                      : 'bg-slate-50/80 dark:bg-slate-800/70 border-slate-200/75 dark:border-slate-700/75 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800'
                  }`}
                >
                  <Globe
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isAddingRegion
                        ? 'text-white'
                        : 'text-violet-600 dark:text-violet-400'
                    }`}
                  />
                  <span className="truncate">
                    {isAddingRegion
                      ? MAP_REGION_META[draftRegionType].label
                      : 'Bairro / País'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setReportOpen(false);
                    setRegionsOpen(false);
                    setWaterwaysOpen(false);
                    onToggleAddingBuilding();
                  }}
                  aria-label="Adicionar um edifício em 3D no mapa"
                  title="Adicionar Edifício 3D"
                  className={`h-9 px-2.5 rounded-xl border flex items-center gap-1.5 font-semibold text-[11px] transition-all ${
                    isAddingBuilding && !isPastingBuilding
                      ? 'bg-indigo-600 border-indigo-400 text-white shadow-sm'
                      : 'bg-slate-50/80 dark:bg-slate-800/70 border-slate-200/75 dark:border-slate-700/75 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800'
                  }`}
                >
                  <Building2
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isAddingBuilding && !isPastingBuilding
                        ? 'text-white'
                        : 'text-indigo-600 dark:text-indigo-400'
                    }`}
                  />
                  <span className="truncate">
                    {isAddingBuilding && !isPastingBuilding
                      ? 'Marcando 3D'
                      : 'Add Edifício 3D'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setReportOpen(false);
                    setRegionsOpen(false);
                    setWaterwaysOpen(false);
                    onQuickStartPlaza();
                  }}
                  aria-label="Adicionar uma praça no mapa"
                  title="Adicionar Praça"
                  className={`h-9 px-2.5 rounded-xl border flex items-center gap-1.5 font-semibold text-[11px] transition-all ${
                    isAddingPlace && draftPlaceCategory === 'plaza'
                      ? 'bg-green-700 border-green-400 text-white shadow-sm'
                      : 'bg-slate-50/80 dark:bg-slate-800/70 border-slate-200/75 dark:border-slate-700/75 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="text-xs leading-none shrink-0" aria-hidden="true">
                    🌳
                  </span>
                  <span className="truncate">
                    {isAddingPlace && draftPlaceCategory === 'plaza'
                      ? 'Marcando praça'
                      : 'Add Praça'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setReportOpen(false);
                    setRegionsOpen(false);
                    setWaterwaysOpen(false);
                    onToggleAddingPlace();
                  }}
                  aria-label="Adicionar um lugar no mapa"
                  title="Adicionar Lugar"
                  className={`h-9 px-2.5 rounded-xl border flex items-center gap-1.5 font-semibold text-[11px] transition-all ${
                    isAddingPlace && draftPlaceCategory !== 'plaza'
                      ? 'bg-rose-600 border-rose-400 text-white shadow-sm'
                      : 'bg-slate-50/80 dark:bg-slate-800/70 border-slate-200/75 dark:border-slate-700/75 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800'
                  }`}
                >
                  <MapPin
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isAddingPlace && draftPlaceCategory !== 'plaza'
                        ? 'text-white'
                        : 'text-rose-500'
                    }`}
                  />
                  <span className="truncate">
                    {isAddingPlace && draftPlaceCategory !== 'plaza'
                      ? 'Marcando lugar'
                      : 'Add Lugar'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setReportOpen(false);
                    setRegionsOpen(false);
                    setWaterwaysOpen(false);
                    onToggleAddingCrosswalk();
                  }}
                  aria-label="Adicionar faixa de pedestres em uma rua no mapa"
                  title="Adicionar Faixa de Pedestres"
                  className={`h-9 px-2.5 rounded-xl border flex items-center gap-1.5 font-semibold text-[11px] transition-all ${
                    isAddingCrosswalk
                      ? 'bg-amber-400 border-amber-300 text-slate-950 shadow-sm'
                      : 'bg-slate-50/80 dark:bg-slate-800/70 border-slate-200/75 dark:border-slate-700/75 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800'
                  }`}
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 18 18"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="shrink-0"
                    aria-hidden="true"
                  >
                    <rect
                      x="1.5"
                      y="3"
                      width="15"
                      height="12"
                      rx="2.5"
                      fill={isAddingCrosswalk ? '#0f172a' : '#334155'}
                    />
                    <rect x="3.2" y="5" width="2" height="8" rx="0.5" fill="#f8fafc" />
                    <rect x="6.5" y="5" width="2" height="8" rx="0.5" fill="#f8fafc" />
                    <rect x="9.8" y="5" width="2" height="8" rx="0.5" fill="#f8fafc" />
                    <rect x="13.1" y="5" width="2" height="8" rx="0.5" fill="#f8fafc" />
                  </svg>
                  <span className="truncate">
                    {isAddingCrosswalk ? 'Marcando Faixa' : 'Faixa Pedestre'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setReportOpen(false);
                    setRegionsOpen(false);
                    setWaterwaysOpen(false);
                    onToggleAddingToll();
                  }}
                  aria-label="Adicionar uma praça de pedágio 3D no mapa"
                  title="Adicionar Pedágio 3D (Cabines, Cancelas e Tarifa)"
                  className={`h-9 px-2.5 rounded-xl border flex items-center gap-1.5 font-semibold text-[11px] transition-all ${
                    isAddingToll
                      ? 'bg-sky-500 border-amber-300 text-slate-950 shadow-sm'
                      : 'bg-slate-900 dark:bg-slate-800 border-slate-700 text-white hover:bg-slate-800 dark:hover:bg-slate-700'
                  }`}
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 18 18"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="shrink-0"
                    aria-hidden="true"
                  >
                    <rect
                      x="1.8"
                      y="3.2"
                      width="14.4"
                      height="3.2"
                      rx="1.2"
                      fill={isAddingToll ? '#0f172a' : '#38bdf8'}
                    />
                    <rect x="3" y="6.4" width="2.4" height="8" rx="0.6" fill={isAddingToll ? '#1e293b' : '#e2e8f0'} />
                    <rect x="12.6" y="6.4" width="2.4" height="8" rx="0.6" fill={isAddingToll ? '#1e293b' : '#e2e8f0'} />
                    <path
                      d="M5.4 11.2L12.6 9.2"
                      stroke="#ef4444"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                    <path
                      d="M7.6 10.6L10.4 9.8"
                      stroke="#ffffff"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="truncate">
                    {isAddingToll ? 'Marcando Pedágio' : 'Add Pedágio'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setReportOpen(false);
                    setRegionsOpen(false);
                    setWaterwaysOpen(false);
                    onToggleAddingRoundabout();
                  }}
                  aria-label="Adicionar uma rotatória 3D no mapa"
                  title="Adicionar Rotatória 3D (Pista circular, faixas e ilha ajardinada)"
                  className={`h-9 px-2.5 rounded-xl border flex items-center gap-1.5 font-semibold text-[11px] transition-all ${
                    isAddingRoundabout
                      ? 'bg-emerald-500 border-amber-300 text-slate-950 shadow-sm'
                      : 'bg-slate-900 dark:bg-slate-800 border-slate-700 text-white hover:bg-slate-800 dark:hover:bg-slate-700'
                  }`}
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 18 18"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="shrink-0"
                    aria-hidden="true"
                  >
                    <circle
                      cx="9"
                      cy="9"
                      r="6.2"
                      stroke={isAddingRoundabout ? '#0f172a' : '#e2e8f0'}
                      strokeWidth="2.8"
                    />
                    <circle
                      cx="9"
                      cy="9"
                      r="6.2"
                      stroke={isAddingRoundabout ? '#059669' : '#10b981'}
                      strokeWidth="1.2"
                      strokeDasharray="2.2 2"
                    />
                    <circle
                      cx="9"
                      cy="9"
                      r="2.7"
                      fill={isAddingRoundabout ? '#064e3b' : '#22c55e'}
                    />
                  </svg>
                  <span className="truncate">
                    {isAddingRoundabout ? 'Marcando Rotatória' : 'Add Rotatória'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setReportOpen(false);
                    setRegionsOpen(false);
                    setWaterwaysOpen(false);
                    onToggleAddingBridge();
                  }}
                  aria-label="Adicionar uma ponte 3D no mapa"
                  title="Adicionar Ponte em 3D (Estaiada, Arco ou Viaduto)"
                  className={`h-9 px-2.5 rounded-xl border flex items-center gap-1.5 font-semibold text-[11px] transition-all ${
                    isAddingBridge
                      ? 'bg-sky-500 border-amber-300 text-slate-950 shadow-sm'
                      : 'bg-slate-900 dark:bg-slate-800 border-slate-700 text-white hover:bg-slate-800 dark:hover:bg-slate-700'
                  }`}
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 18 18"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="shrink-0"
                    aria-hidden="true"
                  >
                    <path
                      d="M1.8 12.5H16.2"
                      stroke={isAddingBridge ? '#0f172a' : '#e2e8f0'}
                      strokeWidth="2.1"
                      strokeLinecap="round"
                    />
                    <path
                      d="M5.2 4.2V14.5M12.8 4.2V14.5"
                      stroke={isAddingBridge ? '#0f172a' : '#38bdf8'}
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M5.2 5L2.2 12M5.2 5L8.6 12M12.8 5L9.4 12M12.8 5L15.8 12"
                      stroke={isAddingBridge ? '#1e293b' : '#bae6fd'}
                      strokeWidth="1.2"
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="truncate">
                    {isAddingBridge ? 'Marcando Ponte' : 'Add Ponte 3D'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setReportOpen(false);
                    setRegionsOpen(false);
                    setWaterwaysOpen(false);
                    onToggleAddingStreetLight();
                  }}
                  aria-label="Adicionar poste de luz de rua que acende de noite"
                  title="Adicionar Poste de Luz (acende automaticamente à noite)"
                  className={`h-9 px-2.5 rounded-xl border flex items-center gap-1.5 font-semibold text-[11px] transition-all ${
                    isAddingStreetLight
                      ? 'bg-amber-400 border-amber-200 text-slate-950 shadow-sm'
                      : 'bg-slate-900 dark:bg-slate-800 border-slate-700 text-white hover:bg-slate-800 dark:hover:bg-slate-700'
                  }`}
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 18 18"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="shrink-0"
                    aria-hidden="true"
                  >
                    <path
                      d="M6.2 15.5V4.8C6.2 3.7 7 3 8.1 3H12.2"
                      stroke={isAddingStreetLight ? '#0f172a' : '#cbd5e1'}
                      strokeWidth="1.9"
                      strokeLinecap="round"
                    />
                    <path
                      d="M4.6 15.5H7.8"
                      stroke={isAddingStreetLight ? '#0f172a' : '#cbd5e1'}
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                    <ellipse
                      cx="12.6"
                      cy="4.6"
                      rx="2.3"
                      ry="1.3"
                      fill={isAddingStreetLight ? '#0f172a' : '#fde047'}
                    />
                    <path
                      d="M10.4 6.6L9.4 10.5M12.6 6.8V11.2M14.8 6.6L15.8 10.5"
                      stroke={isAddingStreetLight ? '#92400e' : '#fef08a'}
                      strokeWidth="1.2"
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="truncate">
                    {isAddingStreetLight ? 'Marcando Poste' : 'Add Poste Luz'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setReportOpen(false);
                    setRegionsOpen(false);
                    setWaterwaysOpen(false);
                    onQuickStartRealisticRoad();
                  }}
                  aria-label="Adicionar uma rua realista com asfalto, calçada e faixas no mapa"
                  title="Adicionar Rua Realista (Asfalto e Faixas)"
                  className={`h-9 px-2.5 rounded-xl border flex items-center gap-1.5 font-semibold text-[11px] transition-all ${
                    isDrawingRoad && isDrawingRealisticRoad
                      ? 'bg-emerald-600 border-amber-300 text-white shadow-sm'
                      : 'bg-slate-900 dark:bg-slate-800 border-slate-700 text-white hover:bg-slate-800 dark:hover:bg-slate-700'
                  }`}
                >
                  <svg
                    width="14"
                    height="14"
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
                  <span className="truncate">
                    {isDrawingRoad && isDrawingRealisticRoad
                      ? 'Desenhando'
                      : 'Rua Realista'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setReportOpen(false);
                    setRegionsOpen(false);
                    setWaterwaysOpen(false);
                    onToggleDrawingRoad();
                  }}
                  aria-label="Criar rua, avenida, rodovia ou travessa no mapa"
                  title="Criar Rua"
                  className={`h-9 px-2.5 rounded-xl border flex items-center justify-center gap-1.5 font-semibold text-[11px] transition-all ${
                    isDrawingRoad && !isDrawingRealisticRoad
                      ? 'bg-emerald-600 border-emerald-400 text-white shadow-sm'
                      : 'bg-gradient-to-r from-sky-600 to-blue-600 border-sky-500 text-white hover:from-sky-500 hover:to-blue-600 shadow-sm'
                  }`}
                >
                  <Route className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {isDrawingRoad && !isDrawingRealisticRoad
                      ? 'Desenhando'
                      : 'Criar Rua'}
                  </span>
                </button>

                {copiedBuildingName && (
                  <button
                    type="button"
                    onClick={() => {
                      setReportOpen(false);
                      setRegionsOpen(false);
                      setWaterwaysOpen(false);
                      onStartPasteBuilding();
                    }}
                    aria-label={`Colar edifício 3D copiado: ${copiedBuildingName}`}
                    title={`Colar Edifício 3D: ${copiedBuildingName}`}
                    className={`col-span-2 h-9 px-2.5 rounded-xl border flex items-center justify-center gap-1.5 font-semibold text-[11px] transition-all ${
                      isAddingBuilding && isPastingBuilding
                        ? 'bg-emerald-600 border-emerald-400 text-white shadow-sm'
                        : 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60'
                    }`}
                  >
                    <ClipboardPaste className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">
                      {isAddingBuilding && isPastingBuilding
                        ? 'Colando 3D'
                        : `Colar: ${copiedBuildingName}`}
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>
        </>
      )}

      {/* Incident Report Popover */}
      {reportOpen && (
        <div className="w-60 cartographic-glass rounded-2xl p-2.5 text-slate-900 dark:text-slate-100 space-y-1">
          <div className="px-1.5 pt-0.5 pb-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
            Reportar na via
          </div>
          <button
            type="button"
            onClick={() => {
              onReportIncident('radar');
              setReportOpen(false);
            }}
            className="w-full min-h-[42px] px-2.5 rounded-xl flex items-center gap-3 text-left hover:bg-blue-50/80 dark:hover:bg-blue-950/50 transition-colors"
          >
            <span className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Camera className="w-4 h-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold leading-tight">
                Radar
              </span>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                Fiscalização de velocidade
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onReportIncident('traffic');
              setReportOpen(false);
            }}
            className="w-full min-h-[42px] px-2.5 rounded-xl flex items-center gap-3 text-left hover:bg-rose-50/80 dark:hover:bg-rose-950/50 transition-colors"
          >
            <span className="w-8 h-8 rounded-lg bg-rose-600 text-white flex items-center justify-center shrink-0">
              <Car className="w-4 h-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold leading-tight">
                Trânsito
              </span>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                Tráfego lento ou parado
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onReportIncident('construction');
              setReportOpen(false);
            }}
            className="w-full min-h-[42px] px-2.5 rounded-xl flex items-center gap-3 text-left hover:bg-amber-50/80 dark:hover:bg-amber-950/50 transition-colors"
          >
            <span className="w-8 h-8 rounded-lg bg-amber-600 text-white flex items-center justify-center shrink-0">
              <Construction className="w-4 h-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold leading-tight">
                Construção
              </span>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                Obras ou pista interditada
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onReportIncident('traffic_light');
              setReportOpen(false);
            }}
            className="w-full min-h-[42px] px-2.5 rounded-xl flex items-center gap-3 text-left hover:bg-slate-100/80 dark:hover:bg-slate-800/80 transition-colors"
          >
            <span className="w-8 h-8 rounded-lg bg-slate-800 text-white flex items-center justify-center shrink-0">
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <rect
                  x="4.5"
                  y="1.2"
                  width="7"
                  height="13.6"
                  rx="2"
                  fill="#0f172a"
                  stroke="#e2e8f0"
                  strokeWidth="1.1"
                />
                <circle cx="8" cy="4.2" r="1.4" fill="#ef4444" />
                <circle cx="8" cy="8" r="1.4" fill="#f59e0b" />
                <circle cx="8" cy="11.8" r="1.4" fill="#22c55e" />
              </svg>
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold leading-tight">
                Semáforo
              </span>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                Aviso sonoro à frente
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onReportIncident('stop_sign');
              setReportOpen(false);
            }}
            className="w-full min-h-[42px] px-2.5 rounded-xl flex items-center gap-3 text-left hover:bg-red-50/80 dark:hover:bg-red-950/50 transition-colors"
          >
            <span className="w-8 h-8 rounded-lg bg-red-600 text-white flex items-center justify-center shrink-0">
              <svg
                width="18"
                height="18"
                viewBox="0 0 20 20"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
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
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold leading-tight">
                Pare
              </span>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                Parada obrigatória à frente
              </span>
            </span>
          </button>
        </div>
      )}

      {/* Primary Bottom Cockpit Action Bar: Report + Flecha/Carrinho + Recenter GPS */}
      <div className="cartographic-glass rounded-2xl p-1 flex items-center gap-1">
        <button
          type="button"
          onClick={() => {
            setRegionsOpen(false);
            setWaterwaysOpen(false);
            setReportOpen((o) => !o);
          }}
          aria-label="Reportar radar, trânsito ou construção"
          title="Reportar ocorrência"
          className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
            reportOpen
              ? 'bg-amber-600 text-white shadow-sm'
              : 'bg-amber-500 text-white hover:bg-amber-600 shadow-sm'
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onToggleVehicleCursor}
          aria-label={
            vehicleCursor === 'car'
              ? 'Mudar ícone do GPS para flecha'
              : 'Mudar ícone do GPS para carrinho'
          }
          title={
            vehicleCursor === 'car'
              ? 'Ícone atual: Carrinho (clique para mudar para Flecha)'
              : 'Ícone atual: Flecha (clique para mudar para Carrinho)'
          }
          className={`h-10 px-3 rounded-xl flex items-center gap-1.5 font-semibold text-xs transition-all ${
            vehicleCursor === 'car'
              ? 'bg-gradient-to-r from-sky-600 to-blue-600 text-white shadow-sm'
              : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          {vehicleCursor === 'car' ? (
            <Car className="w-4 h-4 shrink-0" />
          ) : (
            <Navigation2 className="w-4 h-4 shrink-0 text-sky-600 dark:text-sky-400" />
          )}
          <span className="whitespace-nowrap">
            {vehicleCursor === 'car' ? 'Carrinho' : 'Flecha'}
          </span>
        </button>

        <button
          type="button"
          onClick={onRecenterGps}
          aria-label="Centralizar na minha localização GPS"
          title="Centralizar GPS"
          className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
            followGps
              ? 'bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-sm shadow-sky-500/30'
              : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Crosshair className="w-4 h-4" />
        </button>
      </div>

      {/* Live GPS Coordinates Readout (Desktop) */}
      {gps.coordinates && (
        <div className="hidden md:flex items-center gap-2 cartographic-glass rounded-xl px-3 py-1 text-[11px] text-slate-600 dark:text-slate-300">
          <span className="font-mono-tabular">
            {formatCoordinates(gps.coordinates.lat, gps.coordinates.lng)}
          </span>
          {gps.accuracyMeters !== null && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                ±{Math.round(gps.accuracyMeters)} m
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
