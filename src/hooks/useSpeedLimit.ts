import {Coordinates, CustomRoad} from '../types/gps';
import {findNearestCustomRoad} from '../utils/customRoads';

export function getCustomRoadSpeedLimit(
  streetName: string | null | undefined
): number | null {
  if (!streetName) return null;
  const s = streetName.trim().toLowerCase();
  if (!s) return null;

  if (/\brodoanel\b/i.test(s)) {
    return 155;
  }
  if (
    /^(?:rod\.?|rodovia|br-\d+|sp-\d+|mg-\d+|rj-\d+|pr-\d+|rs-\d+)/i.test(
      s
    ) ||
    /\brodovia\b/i.test(s)
  ) {
    return 115;
  }
  if (/^(?:trav\.?|travessa|tv\.?|viela|beco)\b/i.test(s)) {
    return 25;
  }
  if (/^(?:r\.|rua)\b|^r\s+/i.test(s)) {
    return 45;
  }
  if (/^(?:av\.?|avenida)\b/i.test(s)) {
    return 60;
  }

  return null;
}

export function inferSpeedLimitFromStreetName(
  streetName: string | null | undefined
): number | null {
  return getCustomRoadSpeedLimit(streetName);
}

export function useSpeedLimit({
  activePosition,
  currentStreetName,
  customRoads = [],
}: {
  activePosition: Coordinates | null;
  currentStreetName: string | null;
  customRoads?: CustomRoad[];
}): number | null {
  const nearestCustomRoad = findNearestCustomRoad(
    activePosition,
    customRoads,
    55
  );

  if (nearestCustomRoad) {
    return nearestCustomRoad.speedLimitKmh;
  }

  return getCustomRoadSpeedLimit(currentStreetName);
}
