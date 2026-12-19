import { TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";

import {
    OverlayCoordinatorService,
    OverlayPanelDirective,
} from "#app/shared/ui/overlay-panel";
import { ArchiveApi } from "../../api/archive.api";
import { ArchiveCardComponent } from "../archive-card/archive-card.component";
import { ArchiveListItemComponent } from "../archive-list-item/archive-list-item.component";

function createItem(id: string, currentFileId: string | null) {
    return {
        archive: {
            id,
            name: id,
            type: currentFileId ? "FILE_CONTAINER" : "COLLECTION",
            createdAt: "2026-01-01",
            updatedAt: "2026-01-01",
        },
        currentFileId,
    };
}

function createPage(id: string, nextCursor: string | null = null) {
    return {
        archiveList: [createItem(id, id)],
        pagination: {
            hasNextPage: !!nextCursor,
            nextCursor,
            hasPreviousPage: false,
        },
    };
}

for (const component of [ArchiveCardComponent, ArchiveListItemComponent]) {
    describe(component.name, () => {
        function renderItem(currentFileId: string | null) {
            const getCover = vi
                .fn()
                .mockResolvedValue({ coverList: [{ fileId: "cover" }] });
            const query = vi
                .fn()
                .mockResolvedValueOnce(createPage("first", "next"))
                .mockResolvedValueOnce(createPage("second"));
            TestBed.configureTestingModule({
                providers: [
                    provideTanStackQuery(() => new QueryClient()),
                    OverlayCoordinatorService,
                    { provide: ArchiveApi, useValue: { query, getCover } },
                ],
            });
            const fixture = TestBed.createComponent(component);
            fixture.componentRef.setInput(
                "item",
                createItem("archive", currentFileId),
            );
            fixture.detectChanges();
            const overlay = fixture.debugElement
                .query(By.directive(OverlayPanelDirective))
                .injector.get(OverlayPanelDirective);
            const article: HTMLElement =
                fixture.nativeElement.querySelector("article");
            return { fixture, query, getCover, overlay, article };
        }

        it("forwards the archive id for clicks, double-clicks and middle clicks only", () => {
            const { fixture, article } = renderItem("file");
            const click = vi.fn();
            const doubleClick = vi.fn();
            const middleClick = vi.fn();
            fixture.componentInstance.archiveClick.subscribe(click);
            fixture.componentInstance.archiveDoubleClick.subscribe(doubleClick);
            fixture.componentInstance.archiveMiddleClick.subscribe(middleClick);

            article.click();
            article.dispatchEvent(
                new MouseEvent("dblclick", { bubbles: true }),
            );
            article.dispatchEvent(
                new MouseEvent("auxclick", { bubbles: true, button: 2 }),
            );
            expect(middleClick).not.toHaveBeenCalled();
            article.dispatchEvent(
                new MouseEvent("auxclick", { bubbles: true, button: 1 }),
            );

            expect(click).toHaveBeenCalledExactlyOnceWith("archive");
            expect(doubleClick).toHaveBeenCalledExactlyOnceWith("archive");
            expect(middleClick).toHaveBeenCalledExactlyOnceWith("archive");
        });

        it("uses the current file directly", () => {
            const { fixture, overlay, query, getCover, article } =
                renderItem("file");
            overlay.opened.emit();
            fixture.detectChanges();
            expect(article.querySelector("img")?.getAttribute("src")).toBe(
                "/api/v1/raw/file",
            );
            expect(query).not.toHaveBeenCalled();
            expect(getCover).not.toHaveBeenCalled();
        });

        it("prefetches only after opening and wraps upward without another request", async () => {
            const { fixture, overlay, query, getCover, article } =
                renderItem(null);
            await vi.waitFor(() => {
                fixture.detectChanges();
                expect(article.querySelector("img")?.getAttribute("src")).toBe(
                    "/api/v1/raw/cover",
                );
            });
            expect(getCover).toHaveBeenCalledExactlyOnceWith("archive", false);
            expect(query).not.toHaveBeenCalled();

            overlay.opened.emit();
            const view = overlay.contentTemplate().createEmbeddedView({});
            try {
                const getPreviewUrl = () => {
                    fixture.detectChanges();
                    view.detectChanges();
                    const host = view.rootNodes.find(
                        (node) => node instanceof HTMLElement,
                    );
                    return host?.querySelector("img")?.getAttribute("src");
                };
                await vi.waitFor(() =>
                    expect(getPreviewUrl()).toBe("/api/v1/raw/first"),
                );
                await vi.waitFor(() => expect(query).toHaveBeenCalledTimes(2));
                article.dispatchEvent(new WheelEvent("wheel", { deltaY: -1 }));
                await vi.waitFor(() =>
                    expect(getPreviewUrl()).toBe("/api/v1/raw/second"),
                );
                article.dispatchEvent(new WheelEvent("wheel", { deltaY: 1 }));
                expect(getPreviewUrl()).toBe("/api/v1/raw/first");
                expect(query).toHaveBeenCalledTimes(2);
                article.dispatchEvent(new WheelEvent("wheel", { deltaY: 1 }));
                await vi.waitFor(() =>
                    expect(getPreviewUrl()).toBe("/api/v1/raw/second"),
                );
                expect(query).toHaveBeenLastCalledWith(
                    expect.objectContaining({
                        pageSize: 30,
                        scope: { type: "PARENT", parentId: "archive" },
                    }),
                    "next",
                );
                expect(
                    query.mock.calls.every(
                        ([filter]) => filter.sort === undefined,
                    ),
                ).toBe(true);
                article.dispatchEvent(new WheelEvent("wheel", { deltaY: -1 }));
                expect(getPreviewUrl()).toBe("/api/v1/raw/first");
            } finally {
                view.destroy();
                overlay.closed.emit();
            }
        });
    });
}
