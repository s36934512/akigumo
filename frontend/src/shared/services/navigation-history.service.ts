import { Location } from "@angular/common";
import { computed, inject, Service, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { NavigationEnd, NavigationStart, Router } from "@angular/router";

@Service()
export class NavigationHistoryService {
    private readonly router = inject(Router);
    private readonly location = inject(Location);
    private readonly entryList: { id: number; url: string }[] = [];
    private readonly currentIndex = signal(0);

    readonly hasPreviousPage = computed(() => this.currentIndex() > 0);

    constructor() {
        let restoredId: number | undefined;
        this.router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
            if (event instanceof NavigationStart) {
                restoredId = event.restoredState?.navigationId;
            } else if (event instanceof NavigationEnd) {
                this.recordNavigation(event, restoredId);
            }
        });
    }

    navigateHistory(direction: -1 | 1): boolean {
        const target = this.currentIndex() + direction;
        if (!this.entryList[target] || this.router.currentNavigation()) return false;
        if (direction < 0) this.location.back();
        else this.location.forward();
        return true;
    }

    goBack(fallbackRoute: string): void {
        if (this.hasPreviousPage()) {
            this.location.back();
        } else {
            void this.router.navigateByUrl(fallbackRoute);
        }
    }

    private recordNavigation(event: NavigationEnd, restoredId?: number): void {
        const navigation = this.router.lastSuccessfulNavigation();
        if (!navigation || navigation.extras.skipLocationChange) return;

        const entry = { id: event.id, url: event.urlAfterRedirects };
        let index = this.currentIndex();
        const currentEntry = this.entryList[index];

        if (navigation.trigger !== "imperative") {
            // 瀏覽器前進或後退時，Angular 會為同一筆紀錄指派新的導航 ID。
            index = this.entryList.findIndex(
                (item) => item.id === restoredId && item.url === entry.url,
            );
            if (index === -1) {
                this.entryList.length = 0;
                index = 0;
            }
        } else if (
            currentEntry &&
            !navigation.extras.replaceUrl &&
            currentEntry.url !== entry.url
        ) {
            // 從歷史中途開啟新頁面後，原本的前進紀錄即失效。
            index++;
            this.entryList.length = index;
        }

        this.entryList[index] = entry;
        this.currentIndex.set(index);
    }
}
