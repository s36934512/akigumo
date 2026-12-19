import { type ArchiveApi, ArchiveCursorError } from "../api/archive.api";

type ArchivePage = Awaited<ReturnType<ArchiveApi["query"]>>;
export type Direction = "forward" | "backward";

interface PageRequest {
    promise: Promise<ArchivePage>;
    expiresAt: number;
    pending: boolean;
}

export const archivePrefetchConfig = {
    pageCount: 2,
    maxPageCount: 5,
    cacheTimeMs: 60_000,
    // Conservative upper bound from the start of a fresh cursor chain.
    cursorLifetimeMs: 30 * 60_000,
};

export function getArchiveCursor(
    page: ArchivePage | undefined,
    direction: Direction,
) {
    const pagination = page?.pagination;
    if (direction === "forward") {
        return pagination?.hasNextPage ? pagination.nextCursor : null;
    }
    return pagination?.hasPreviousPage ? pagination.previousCursor : null;
}

// One worker per direction. Only the latest boundary can extend its chain.
class CursorChain {
    private readonly requestMap = new Map<string, PageRequest>();
    private boundary: string | null = null;
    private running = false;

    constructor(
        private readonly direction: Direction,
        private readonly pageCount: number,
        private readonly fetchPage: (cursor: string) => Promise<ArchivePage>,
        private readonly onCursorError: (error: ArchiveCursorError) => void,
    ) {}

    clear() {
        this.boundary = null;
        this.requestMap.clear();
    }

    updateBoundary(cursor: string | null) {
        this.boundary = cursor;
        if (!this.running) void this.fillChain();
    }

    loadPage(cursor: string): Promise<ArchivePage> {
        const cached = this.requestMap.get(cursor);
        if (cached && (cached.pending || Date.now() < cached.expiresAt)) {
            this.requestMap.delete(cursor);
            this.requestMap.set(cursor, cached);
            return cached.promise;
        }
        const request: PageRequest = {
            pending: true,
            expiresAt: Date.now() + archivePrefetchConfig.cacheTimeMs,
            promise: this.fetchPage(cursor),
        };
        this.requestMap.delete(cursor);
        this.requestMap.set(cursor, request);
        request.promise.then(
            () => {
                request.pending = false;
                // Keep recently consumed cursors for quick direction changes.
                for (const [key, entry] of this.requestMap) {
                    // A demand-only chain still holds the page used to fill a grid row.
                    if (this.requestMap.size <= Math.max(1, this.pageCount))
                        break;
                    if (!entry.pending) this.requestMap.delete(key);
                }
            },
            () => this.requestMap.delete(cursor),
        );
        return request.promise;
    }

    private async fillChain() {
        this.running = true;
        const start = this.boundary;
        const visitedCursorSet = new Set<string>();
        let cursor = start;
        try {
            while (
                cursor !== null &&
                visitedCursorSet.size < this.pageCount &&
                !visitedCursorSet.has(cursor) &&
                start === this.boundary
            ) {
                visitedCursorSet.add(cursor);
                const page = await this.loadPage(cursor);
                cursor = getArchiveCursor(page, this.direction);
            }
        } catch (error) {
            // Report cursor failures through the next foreground fetch only.
            if (error instanceof ArchiveCursorError) this.onCursorError(error);
        } finally {
            this.running = false;
            if (start !== this.boundary && this.boundary !== null)
                void this.fillChain();
        }
    }
}

export class ArchivePrefetch {
    private readonly forward: CursorChain;
    private readonly backward: CursorChain;
    private readonly expiresAt =
        Date.now() + archivePrefetchConfig.cursorLifetimeMs;
    private cursorError?: ArchiveCursorError;

    constructor(
        private readonly fetchPage: (cursor: string) => Promise<ArchivePage>,
        depth: Record<Direction, number>,
    ) {
        const rejectChain = (error: ArchiveCursorError) => {
            this.cursorError = error;
            this.clear();
        };
        this.forward = new CursorChain(
            "forward",
            depth.forward,
            fetchPage,
            rejectChain,
        );
        this.backward = new CursorChain(
            "backward",
            depth.backward,
            fetchPage,
            rejectChain,
        );
    }

    prefetch(pageList: ArchivePage[]) {
        if (this.cursorError || Date.now() >= this.expiresAt) return;
        this.forward.updateBoundary(
            getArchiveCursor(pageList.at(-1), "forward"),
        );
        this.backward.updateBoundary(getArchiveCursor(pageList[0], "backward"));
    }

    async loadPage(cursor: string, direction: Direction) {
        if (this.cursorError) throw this.cursorError;
        const pendingPage =
            Date.now() < this.expiresAt
                ? this[direction].loadPage(cursor)
                : undefined;
        const page = await (pendingPage ?? this.fetchPage(cursor));
        if (this.cursorError) throw this.cursorError;
        return page;
    }

    clear() {
        this.forward.clear();
        this.backward.clear();
    }
}
