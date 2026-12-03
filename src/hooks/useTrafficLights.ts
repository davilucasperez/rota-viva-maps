import {ComputedRouteInfo, Coordinates, TrafficLightItem} from '../types/gps';

export function useTrafficLights(_params: {
  activePosition: Coordinates | null;
  selectedRoute: ComputedRouteInfo | null;
}): TrafficLightItem[] {
  return [];
}
