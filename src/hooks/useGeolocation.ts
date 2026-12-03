import {useCallback, useEffect, useRef, useState} from 'react';
import {GpsPositionState} from '../types/gps';

export function useGeolocation(enabled = true) {
  const [gps, setGps] = useState<GpsPositionState>({
    coordinates: null,
    accuracyMeters: null,
    headingDeg: null,
    speedMps: null,
    timestamp: null,
    status: enabled ? 'requesting' : 'idle',
    errorMessage: null,
  });

  const watchIdRef = useRef<number | null>(null);

  const stopWatching = useCallback(() => {
    if (watchIdRef.current !== null && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, []);

  const startWatching = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setGps((prev) => ({
        ...prev,
        status: 'unavailable',
        errorMessage: 'Geolocalização não é suportada neste navegador.',
      }));
      return;
    }

    stopWatching();
    setGps((prev) => ({
      ...prev,
      status: prev.coordinates ? 'active' : 'requesting',
      errorMessage: null,
    }));

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        setGps({
          coordinates: {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          },
          accuracyMeters: position.coords.accuracy ?? null,
          headingDeg:
            position.coords.heading !== null &&
            Number.isFinite(position.coords.heading)
              ? position.coords.heading
              : null,
          speedMps:
            position.coords.speed !== null &&
            Number.isFinite(position.coords.speed)
              ? position.coords.speed
              : null,
          timestamp: position.timestamp,
          status: 'active',
          errorMessage: null,
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setGps((prev) => ({
            ...prev,
            status: 'denied',
            errorMessage:
              'Permissão de localização negada. Ative o GPS no navegador ou escolha uma origem manualmente.',
          }));
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          setGps((prev) => ({
            ...prev,
            status: 'unavailable',
            errorMessage: 'Sinal de GPS indisponível no momento.',
          }));
        } else {
          setGps((prev) => ({
            ...prev,
            status: 'error',
            errorMessage: 'Tempo esgotado ao buscar localização GPS.',
          }));
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 3000,
        timeout: 15000,
      }
    );
  }, [stopWatching]);

  useEffect(() => {
    if (!enabled) {
      stopWatching();
      setGps((prev) => ({...prev, status: 'idle'}));
      return;
    }
    startWatching();
    return () => stopWatching();
  }, [enabled, startWatching, stopWatching]);

  return {gps, retryGps: startWatching};
}
