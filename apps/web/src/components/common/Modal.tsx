import type { KeyboardEvent, KeyboardEventHandler, ReactNode, Ref } from "react";

type ModalProps = {
    /** True while the exit animation plays — swaps to overlay-exit. */
    exiting: boolean;
    /** Fired by the backdrop and by Escape (stopPropagation'd). */
    onClose: () => void;
    /** aria-label for the full-screen backdrop button. */
    closeLabel: string;
    /** Extra classes on the overlay root, e.g. per-modal padding. */
    className?: string;
    /** Backdrop tint class, defaults to the standard dim. */
    backdropClassName?: string;
    /** Extra key handling (e.g. a focus trap) after Escape is handled. */
    onKeyDown?: KeyboardEventHandler<HTMLDivElement>;
    ref?: Ref<HTMLDivElement>;
    children: ReactNode;
};

export function Modal({
    exiting,
    onClose,
    closeLabel,
    className = "",
    backdropClassName = "bg-ink/20",
    onKeyDown,
    ref,
    children,
}: ModalProps) {
    function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
        if (event.key === "Escape") {
            event.stopPropagation();
            onClose();
            return;
        }
        onKeyDown?.(event);
    }

    return (
        <div
            ref={ref}
            onKeyDown={handleKeyDown}
            className={`fixed inset-0 z-50 flex items-center justify-center ${className} ${
                exiting ? "overlay-exit" : "overlay-enter"
            }`}
        >
            <button
                type="button"
                aria-label={closeLabel}
                className={`absolute inset-0 cursor-default ${backdropClassName}`}
                onClick={onClose}
            />
            {children}
        </div>
    );
}
