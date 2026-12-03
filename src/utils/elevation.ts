import {computeHaversineMeters} from './formatters';

const DEFAULT_SP_COORDS = {lat: -23.55052, lng: -46.633308};
const DEFAULT_SP_ALTITUDE_METERS = 758;

const elevationCache: Record<string, number> = {
  '-23.55,-46.63': DEFAULT_SP_ALTITUDE_METERS,
};

const pendingRequests: Record<string, Promise<number> | undefined> = {};

function makeCacheKey(lat: number, lng: number): string {
  return `${lat.toFixed(2)},${lng.toFixed(2)}`;
}

export function hasEstimatedGroundAltitude(lat: number, lng: number): boolean {
  const key = makeCacheKey(lat, lng);
  if (key in elevationCache) {
    return true;
  }
  return computeHaversineMeters({lat, lng}, DEFAULT_SP_COORDS) < 35000;
}

export function getEstimatedGroundAltitude(
  lat: number,
  lng: number,
  fallbackAltitude = 0
): number {
  const key = makeCacheKey(lat, lng);
  if (key in elevationCache) {
    return elevationCache[key];
  }
  if (computeHaversineMeters({lat, lng}, DEFAULT_SP_COORDS) < 35000) {
    return DEFAULT_SP_ALTITUDE_METERS;
  }
  return fallbackAltitude;
}

export async function resolveGroundAltitude(
  lat: number,
  lng: number,
  fallbackAltitude = 0
): Promise<number> {
  const key = makeCacheKey(lat, lng);
  if (key in elevationCache) {
    return elevationCache[key];
  }

  const existing = pendingRequests[key];
  if (existing) {
    return existing;
  }

  const requestPromise = (async () => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 2500);
    try {
      const url = `https://api.open-meteo.com/v1/elevation?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}`;
      const res = await fetch(url, {signal: controller.signal});
      if (!res.ok) {
        return getEstimatedGroundAltitude(lat, lng, fallbackAltitude);
      }
      const data = (await res.json()) as {elevation?: number[]};
      const value = data?.elevation?.[0];
      if (typeof value === 'number' && Number.isFinite(value)) {
        const rounded = Math.round(value);
        elevationCache[key] = rounded;
        return rounded;
      }
    } catch {
      // Fallback gracefully on network/timeout errors
    } finally {
      window.clearTimeout(timer);
      delete pendingRequests[key];
    }
    return getEstimatedGroundAltitude(lat, lng, fallbackAltitude);
  })();

  pendingRequests[key] = requestPromise;
  return requestPromise;
}
