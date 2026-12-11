import { EmptyState } from "./EmptyState";
import { TitleBar } from "./TitleBar";

type PageStatusProps = {
    /** TitleBar heading for the loading/error page. */
    heading: string;
    /** Set to render the error state instead of the loading state. */
    error?: string | null;
    errorTitle: string;
};

/** Full-page loading/error block: TitleBar plus an EmptyState. */
export function PageStatus({ heading, error, errorTitle }: PageStatusProps) {
    return (
        <main className="grid content-start gap-4">
            <TitleBar areaName={heading} />
            {error ? (
                <EmptyState title={errorTitle} description={error} />
            ) : (
                <EmptyState title="載入中…" />
            )}
        </main>
    );
}
