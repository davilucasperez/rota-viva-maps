import {
  ComputedRouteInfo,
  Coordinates,
  CustomRoad,
  MapTollItem,
  RouteOptions,
  TravelModeOption,
} from '../types/gps';
import {
  computeBoundsFromPoints,
  computeCustomRoadRoute,
  pointToPolylineDistanceMeters,
} from './customRoads';
import {
  computeHaversineMeters,
  formatDistance,
  formatDuration,
} from './formatters';
import {formatTollFeeBrl} from './mapTolls';

function buildDirectFallbackRoute(
  origin: Coordinates,
  destination: Coordinates,
  travelMode: TravelModeOption
): ComputedRouteInfo {
  const distanceMeters = Math.max(
    1,
    Math.round(computeHaversineMeters(origin, destination))
  );
  const speedKmh =
    travelMode === 'WALKING' ? 5 : travelMode === 'BICYCLING' ? 18 : 45;
  const durationMillis = Math.max(
    60000,
    Math.round((distanceMeters / ((speedKmh * 1000) / 3600)) * 1000)
  );
  const fullPath = [origin, destination];

  return {
    id: `direct-route-${Date.now()}`,
    description: 'Trajeto direto entre os pontos',
    distanceMeters,
    durationMillis,
    staticDurationMillis: durationMillis,
    distanceText: formatDistance(distanceMeters),
    durationText: formatDuration(durationMillis),
    labels: ['Trajeto direto'],
    steps: [
      {
        index: 0,
        instruction: 'Siga em direção ao destino marcado',
        maneuver: 'DEPART',
        distanceMeters,
        distanceText: formatDistance(distanceMeters),
        durationText: formatDuration(durationMillis),
        startLocation: origin,
        endLocation: destination,
        path: fullPath,
      },
      {
        index: 1,
        instruction: 'Você chegou ao destino',
        maneuver: 'ARRIVE',
        distanceMeters: 0,
        distanceText: '0 m',
        durationText: '',
        startLocation: destination,
        endLocation: destination,
        path: [destination],
      },
    ],
    fullPath,
    bounds: computeBoundsFromPoints(fullPath),
  };
}

export async function computeOpenRoutes({
  origin,
  destination,
  travelMode,
  routeOptions,
  customRoads,
  mapTolls = [],
}: {
  origin: Coordinates;
  destination: Coordinates;
  travelMode: TravelModeOption;
  routeOptions: RouteOptions;
  customRoads: CustomRoad[];
  mapTolls?: MapTollItem[];
  signal?: AbortSignal;
}): Promise<ComputedRouteInfo[]> {
  const highwayFiltered = routeOptions.avoidHighways
    ? customRoads.filter(
        (r) => r.roadType !== 'rodovia' && r.roadType !== 'rodoanel'
      )
    : customRoads;

  let customRoute: ComputedRouteInfo | null = null;
  if (routeOptions.avoidTolls && mapTolls.length > 0) {
    const tollFreeRoads = highwayFiltered.filter(
      (road) =>
        !mapTolls.some((toll) => {
          const hit = pointToPolylineDistanceMeters(
            toll.coordinates,
            road.points
          );
          return hit !== null && hit.distanceMeters <= 28;
        })
    );
    if (tollFreeRoads.length > 0) {
      customRoute = computeCustomRoadRoute(
        origin,
        destination,
        tollFreeRoads,
        travelMode
      );
    }
  }

  if (!customRoute) {
    customRoute = computeCustomRoadRoute(
      origin,
      destination,
      highwayFiltered,
      travelMode
    );
  }

  if (customRoute) {
    const tollsOnRoute = mapTolls.filter((toll) => {
      const hit = pointToPolylineDistanceMeters(
        toll.coordinates,
        customRoute!.fullPath
      );
      return hit !== null && hit.distanceMeters <= 28;
    });
    if (tollsOnRoute.length > 0) {
      const totalFee = tollsOnRoute.reduce(
        (sum, t) => sum + (Number.isFinite(t.feeAmount) ? t.feeAmount : 0),
        0
      );
      const tollLabel =
        tollsOnRoute.length === 1
          ? `🛂 1 pedágio (${formatTollFeeBrl(totalFee)})`
          : `🛂 ${tollsOnRoute.length} pedágios (${formatTollFeeBrl(totalFee)})`;
      customRoute = {
        ...customRoute,
        labels: [...customRoute.labels, tollLabel],
      };
    }
    return [customRoute];
  }

  return [buildDirectFallbackRoute(origin, destination, travelMode)];
}
