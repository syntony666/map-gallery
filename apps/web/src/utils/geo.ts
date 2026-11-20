import type { CheckInGpsFix } from "@map-gallery/shared";

const EARTH_RADIUS_METERS = 6_371_000;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/** Client-side mirror of the API distance check, for display only. */
export function haversineMeters(
  aLat: number,
  aLng: number,
  bLat: number,
  bLng: number,
): number {
  const dLat = toRadians(bLat - aLat);
  const dLng = toRadians(bLng - aLng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(aLat)) *
      Math.cos(toRadians(bLat)) *
      Math.sin(dLng / 2) ** 2;

  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(a));
}

export class GeolocationError extends Error {
  readonly code: number;

  constructor(error: GeolocationPositionError) {
    super(error.message);
    this.name = "GeolocationError";
    this.code = error.code;
  }
}

/**
 * Acquires one fresh high-accuracy fix. observedAt is stamped at delivery —
 * position.timestamp is unreliable on WebKit (non-epoch values) and the
 * fix is fresh anyway thanks to maximumAge: 0.
 */
export function getCurrentFix(): Promise<CheckInGpsFix> {
  return new Promise((resolve, reject) => {
    if (!window.isSecureContext) {
      reject(new Error("定位功能需要安全連線（HTTPS 或 localhost）"));
      return;
    }

    if (!navigator.geolocation) {
      reject(new Error("此裝置不支援定位"));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracyMeters: position.coords.accuracy,
          observedAt: new Date().toISOString(),
        }),
      (error) => reject(new GeolocationError(error)),
      { enableHighAccuracy: true, timeout: 20_000, maximumAge: 0 },
    );
  });
}
