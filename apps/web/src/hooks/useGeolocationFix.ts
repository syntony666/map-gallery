import type { CheckInGpsFix } from "@map-gallery/shared";
import { FRESH_FIX_WINDOW_MS } from "@map-gallery/shared";
import { useRef, useState } from "react";
import { GeolocationError, getCurrentFix } from "../utils/geo";

// Headroom inside the server's fresh-fix window for the pick-photo/admin
// round trip before the fix is refreshed.
const FIX_REFRESH_MARGIN_MS = 15_000;

export function locateErrorMessage(reason: unknown): string {
    if (reason instanceof GeolocationError) {
        if (reason.code === GeolocationPositionError.PERMISSION_DENIED) {
            return "無法取得定位：請允許瀏覽器的定位權限";
        }

        return "無法取得定位，請再試一次";
    }

    return reason instanceof Error ? reason.message : "無法取得定位，請再試一次";
}

export function useGeolocationFix() {
    const [fix, setFix] = useState<CheckInGpsFix | null>(null);
    const fixReceivedAtRef = useRef(0);
    const [locating, setLocating] = useState(false);
    const [locateError, setLocateError] = useState<string | null>(null);

    async function locate() {
        setLocating(true);
        setLocateError(null);

        try {
            const next = await getCurrentFix();
            fixReceivedAtRef.current = Date.now();
            setFix(next);
        } catch (reason) {
            setFix(null);
            setLocateError(locateErrorMessage(reason));
        } finally {
            setLocating(false);
        }
    }

    // The server rejects stale fixes; picking the photo and the admin
    // prompt can burn through the fresh-fix window, so refresh quietly
    // once the fix ages past the window minus a safety margin.
    async function freshFix(): Promise<CheckInGpsFix> {
        if (
            fix &&
            Date.now() - fixReceivedAtRef.current <=
                FRESH_FIX_WINDOW_MS - FIX_REFRESH_MARGIN_MS
        ) {
            return fix;
        }
        const next = await getCurrentFix();
        fixReceivedAtRef.current = Date.now();
        setFix(next);
        return next;
    }

    return { fix, locating, locateError, locate, freshFix };
}
