import { TestBed } from "@angular/core/testing";
import { DynamicDialogRef } from "@openng/optimus-ui/dynamicdialog";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";

import { DefaultService } from "#app/shared/api";
import type { PostApiV1ArchiveQueryBody } from "#app/shared/api/model";
import { CreateArchiveDialogComponent } from "./create-archive-dialog.component";

const parentIdMap: Record<string, string> = {
    COLLECTION: "00000000-0000-4000-8000-000000000001",
    SERIES: "00000000-0000-4000-8000-000000000002",
    WORK: "00000000-0000-4000-8000-000000000003",
};

function createParentPage(typeList: string[]) {
    return {
        type: "LIST_ARCHIVE",
        data: {
            archiveList: typeList.map((type, index) => ({
                archive: {
                    id: parentIdMap[type],
                    name: type,
                    type,
                    status: "ACTIVE",
                    description: null,
                    createdAt: "2026-01-01T00:00:00Z",
                    updatedAt: "2026-01-01T00:00:00Z",
                    publishedDate: null,
                    deletedAt: null,
                },
                placement: {
                    parent: { type: "ROOT" },
                    position: String(index),
                    deletionId: null,
                    deletedAt: null,
                },
            })),
            pagination: {
                total: typeList.length,
                pageSize: 100,
                hasNextPage: false,
                hasPreviousPage: false,
                nextCursor: null,
                previousCursor: null,
            },
        },
    };
}

async function renderCreateDialog() {
    const close = vi.fn();
    const saved = vi.fn();
    const create = vi.fn().mockResolvedValue({});
    const request = vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createParentPage(
            query.scope.type === "ROOT" ? ["COLLECTION", "SERIES", "WORK"] : [],
        ),
    );
    TestBed.configureTestingModule({
        providers: [
            provideTanStackQuery(() => new QueryClient()),
            { provide: DynamicDialogRef, useValue: { close } },
            {
                provide: DefaultService,
                useValue: {
                    postApiV1ArchiveQuery: request,
                    postApiV1ArchiveCreate: create,
                },
            },
        ],
    });
    const fixture = TestBed.createComponent(CreateArchiveDialogComponent);
    fixture.componentInstance.saved.subscribe(saved);
    const host: HTMLElement = fixture.nativeElement;
    const getOptions = () =>
        Array.from(
            host.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'),
        );
    const click = (label: string) => {
        const button = Array.from(host.querySelectorAll("button")).find(
            (item) => item.textContent?.trim() === label,
        );
        if (!button) throw new Error(`Missing button ${label}`);
        button.click();
        fixture.detectChanges();
    };
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(getOptions()).toHaveLength(3);
    });
    return { fixture, host, request, create, saved, close, getOptions, click };
}

it("clears obsolete parents on type change and submits only eligible parents with a trimmed name", async () => {
    const { fixture, host, getOptions, create, saved, close, click } =
        await renderCreateDialog();
    const [collection, series, work] = getOptions();
    expect(series.disabled).toBe(true);
    expect(work.disabled).toBe(true);
    collection.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.parentList()).toHaveLength(1);

    const type = host.querySelector("select");
    if (!type) throw new Error("Missing archive type");
    type.value = "WORK";
    type.dispatchEvent(new Event("change"));
    fixture.detectChanges();
    expect(collection.checked).toBe(false);
    expect(series.disabled).toBe(false);
    expect(work.disabled).toBe(true);
    series.click();
    collection.click();
    collection.click();
    fixture.componentInstance.archiveName.set("  ");
    fixture.componentInstance.submit();
    expect(create).not.toHaveBeenCalled();
    fixture.componentInstance.archiveName.set("  Book  ");
    fixture.detectChanges();
    click("建立");

    await vi.waitFor(() => expect(saved).toHaveBeenCalledOnce());
    expect(close).toHaveBeenCalledOnce();
    expect(create).toHaveBeenCalledExactlyOnceWith({
        name: "Book",
        type: "WORK",
        parentList: [{ type: "ARCHIVE", archiveId: parentIdMap["SERIES"] }],
    });
});

it("preserves a checked parent when browsing into an empty child list and back to root", async () => {
    const { fixture, host, request, getOptions, click } =
        await renderCreateDialog();
    getOptions()[0].click();
    click("瀏覽");
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(host.textContent).toContain("此處沒有 Archive");
    });
    expect(request.mock.calls.at(-1)?.[0].query.scope).toEqual({
        type: "PARENT",
        parentId: parentIdMap["COLLECTION"],
    });

    click("返回上一層");
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(getOptions()[0]?.checked).toBe(true);
    });
    expect(fixture.componentInstance.scope()).toEqual({ type: "ROOT" });
    expect(fixture.componentInstance.scopeStack()).toEqual([]);
});
