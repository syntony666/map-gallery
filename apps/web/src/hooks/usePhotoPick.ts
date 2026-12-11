import { useEffect, useRef, useState } from "react";

export type PickedPhoto = { file: File; url: string };

export function usePhotoPick() {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [photo, setPhoto] = useState<PickedPhoto | null>(null);
    const photoRef = useRef<{ url: string } | null>(null);

    // Object URLs are released eagerly on the next pick and on unmount.
    useEffect(
        () => () => {
            if (photoRef.current) URL.revokeObjectURL(photoRef.current.url);
        },
        [],
    );

    function pickFile(next: File | null) {
        const stale = photoRef.current;
        if (stale) URL.revokeObjectURL(stale.url);
        const value = next ? { file: next, url: URL.createObjectURL(next) } : null;
        photoRef.current = value;
        setPhoto(value);
    }

    return { fileInputRef, photo, pickFile };
}
