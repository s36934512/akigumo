import { v4 as createUuid } from "uuid";
import { DestroyRef, DOCUMENT, inject, Injector, Service, signal } from "@angular/core";
import { ActivityApi, type ActivitySource, type ImpressionInput } from "../api/activity.api";

function getBrowsingSession() {
    const key = "akigumo.impressionSession";
    try {
        const id = sessionStorage.getItem(key) ?? createUuid();
        sessionStorage.setItem(key, id);
        return id;
    } catch {
        return createUuid();
    }
}

@Service()
export class ImpressionService {
    private readonly injector = inject(Injector);
    private readonly sessionId = getBrowsingSession();
    private readonly seenSet = new Set<string>();
    private readonly pendingList: ImpressionInput[] = [];
    private timer?: ReturnType<typeof setTimeout>;
    private readonly doc = inject(DOCUMENT);
    readonly visible = signal(!this.doc.hidden);

    constructor() {
        const change = () => {
            this.visible.set(!this.doc.hidden);
            if (this.doc.hidden) this.flush();
        };
        this.doc.addEventListener("visibilitychange", change);
        inject(DestroyRef).onDestroy(() => {
            this.doc.removeEventListener("visibilitychange", change);
            clearTimeout(this.timer);
        });
    }

    record(archiveId: string, source: ActivitySource, context: string) {
        const key = JSON.stringify([source, context, archiveId]);
        if (this.doc.hidden || this.seenSet.has(key)) return;
        this.seenSet.add(key);
        this.pendingList.push({
            archiveId,
            source,
            context,
            sessionId: this.sessionId,
            occurredAt: new Date().toISOString(),
        });
        if (this.pendingList.length >= 50) this.flush();
        else this.timer ??= setTimeout(() => this.flush(), 700);
    }

    private flush() {
        clearTimeout(this.timer);
        this.timer = undefined;
        if (!this.pendingList.length) return;
        const eventList = this.pendingList.splice(0);
        const api = this.injector.get(ActivityApi);
        void api
            .record(eventList)
            .catch(() => api.record(eventList))
            .catch(() => {
                for (const { archiveId, source, context } of eventList)
                    this.seenSet.delete(JSON.stringify([source, context, archiveId]));
            });
    }
}
