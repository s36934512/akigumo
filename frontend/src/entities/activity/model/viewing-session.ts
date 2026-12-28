import { v4 as createUuid } from "uuid";
import type { ActivitySource, ProgressInput } from "../api/activity.api";

export type ViewingPosition = Pick<
    ProgressInput,
    "fileId" | "pageIndex" | "positionMs" | "completed"
>;
export type ViewingTarget = { archiveId: string; fileId: string; source?: ActivitySource };
export type MediaChange = {
    pageIndex?: number;
    positionMs?: number;
    completed?: boolean;
    immediate?: boolean;
};

export function restorePosition(fileId: string, saved?: ViewingPosition) {
    return saved?.fileId === fileId ? saved : undefined;
}

// Owned by a displayed viewer. Moving between files in the same archive keeps its session.
export class ViewingSession {
    private current?: ProgressInput;
    private timer?: ReturnType<typeof setTimeout>;
    private lastWrite = 0;
    private latestStart = 0;
    private dirty = false;

    constructor(private readonly save: (input: ProgressInput) => Promise<unknown>) {}

    update(target: ViewingTarget, change: MediaChange) {
        if (target.archiveId !== this.current?.archiveId) this.close();
        const now = Date.now();
        if (!this.current) this.latestStart = Math.max(now, this.latestStart + 1);
        const started = this.current?.startedAt ?? new Date(this.latestStart).toISOString();
        const first = !this.current;
        this.current = {
            ...target,
            sessionId: this.current?.sessionId ?? createUuid(),
            startedAt: started,
            lastActiveAt: new Date(Math.max(now, this.latestStart)).toISOString(),
            sequence: (this.current?.sequence ?? 0) + 1,
            ended: false,
            completed: change.completed ?? false,
            pageIndex: change.pageIndex ?? null,
            positionMs: change.positionMs ?? null,
        };
        this.dirty = true;
        if (
            first ||
            change.immediate ||
            (change.completed && change.positionMs != null) ||
            (change.positionMs != null && now - this.lastWrite >= 10000)
        ) {
            this.flush();
        } else if (change.positionMs == null) {
            clearTimeout(this.timer);
            this.timer = setTimeout(() => this.flush(), 400);
        }
    }

    flush() {
        clearTimeout(this.timer);
        if (!this.current || !this.dirty) return;
        const snapshot = this.current;
        this.lastWrite = Date.now();
        this.dirty = false;
        void this.save(snapshot).catch(() => {
            if (snapshot === this.current) this.dirty = true;
        });
    }

    close() {
        if (!this.current) return;
        this.current = { ...this.current, sequence: this.current.sequence + 1, ended: true };
        this.dirty = true;
        this.flush();
        this.current = undefined;
    }
}
