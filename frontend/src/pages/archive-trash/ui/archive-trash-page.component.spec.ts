import { TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { provideRouter, Router } from "@angular/router";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";

import { DefaultService } from "#app/shared/api";
import { ArchiveDetailPanelComponent } from "#app/widgets/archive-detail";
import {
    ArchiveDeletionDetailPanelComponent,
    ArchiveTrashComponent,
} from "#app/widgets/archive-trash";
import { ArchiveTrashPageComponent } from "./archive-trash-page.component";

function renderTrashPage() {
    TestBed.configureTestingModule({
        providers: [
            provideRouter([]),
            provideTanStackQuery(
                () =>
                    new QueryClient({
                        defaultOptions: { queries: { retry: false } },
                    }),
            ),
            {
                provide: DefaultService,
                useValue: {
                    postApiV1ArchiveTrashQuery: async () => ({
                        type: "TRASH",
                        deletionList: [],
                        pagination: {
                            page: 1,
                            pageSize: 30,
                            total: 0,
                            totalPage: 0,
                            hasNextPage: false,
                        },
                    }),
                    postApiV1ArchiveId: async () => [],
                },
            },
        ],
    });
    const fixture = TestBed.createComponent(ArchiveTrashPageComponent);
    fixture.detectChanges();
    const trash = fixture.debugElement
        .query(By.directive(ArchiveTrashComponent))
        .injector.get(ArchiveTrashComponent);
    const host: HTMLElement = fixture.nativeElement;
    return { fixture, trash, host };
}

it("shows one detail at a time, closes a restored deletion and opens the archive route", () => {
    const { fixture, trash, host } = renderTrashPage();
    const navigate = vi
        .spyOn(TestBed.inject(Router), "navigate")
        .mockResolvedValue(true);
    trash.archiveOpen.emit({ deletionId: "d", archiveId: "a" });
    fixture.detectChanges();
    const archive = fixture.debugElement
        .query(By.directive(ArchiveDetailPanelComponent))
        .injector.get(ArchiveDetailPanelComponent);
    expect(archive.archiveId()).toBe("a");
    expect(archive.allowDeleted()).toBe(true);
    trash.deletionOpen.emit("d");
    fixture.detectChanges();
    expect(host.querySelector("widget-archive-detail-panel")).toBeNull();
    const deletion = fixture.debugElement
        .query(By.directive(ArchiveDeletionDetailPanelComponent))
        .injector.get(ArchiveDeletionDetailPanelComponent);
    expect(deletion.deletionId()).toBe("d");
    deletion.restored.emit();
    fixture.detectChanges();
    expect(host.querySelector("shared-detail-panel")).toBeNull();
    trash.archiveDoubleClick.emit("a");
    expect(navigate).toHaveBeenCalledWith(["/archive", "a"]);
});

it("keeps the projected deletion visible when switching panel modes", async () => {
    const { fixture, trash, host } = renderTrashPage();
    trash.deletionOpen.emit("selected-record");
    fixture.detectChanges();
    const toggle = (label: string) => {
        const button = Array.from(document.querySelectorAll("button")).find(
            (item) => item.textContent?.trim() === label,
        );
        expect(button).toBeTruthy();
        button?.click();
        fixture.detectChanges();
    };
    toggle("覆蓋模式");
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(
            document.querySelector("widget-archive-deletion-detail-panel")
                ?.textContent,
        ).toContain("selected-record");
        expect(host.querySelector("shared-detail-panel aside")).toBeNull();
    });
    toggle("固定面板");
    expect(
        host.querySelector("shared-detail-panel aside")?.textContent,
    ).toContain("selected-record");
    expect(
        document.querySelectorAll("widget-archive-deletion-detail-panel"),
    ).toHaveLength(1);
});
