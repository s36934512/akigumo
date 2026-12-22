import { TestBed } from "@angular/core/testing";
import { DynamicDialogRef } from "@openng/optimus-ui/dynamicdialog";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";

import { DefaultService } from "#app/shared/api";

import { AttachArchiveDialogComponent } from "./attach-archive-dialog.component";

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

it.each(["parents", "children"])(
    "selects multiple %s and waits for completion",
    async (direction) => {
        const parents = direction === "parents";
        const a = parentIdMap["COLLECTION"];
        const b = parentIdMap["SERIES"];
        const x = parentIdMap["WORK"];
        const y = "11111111-1111-4111-8111-111111111111";
        const parent = { type: "ARCHIVE", archiveId: y };
        const target = parents ? { childArchiveIdList: [x, y] } : { parent };
        const close = vi.fn();
        const attach = vi.fn().mockResolvedValue({ workflowId: "attach" });
        const status = vi
            .fn()
            .mockResolvedValueOnce({ status: "PENDING" })
            .mockResolvedValue({ status: "SUCCESS" });
        const client = new QueryClient();
        const key = ["archive", "parents", x];
        client.setQueryData(key, []);
        TestBed.configureTestingModule({
            providers: [
                provideTanStackQuery(() => client),
                { provide: DynamicDialogRef, useValue: { close } },
                {
                    provide: DefaultService,
                    useValue: {
                        postApiV1ArchiveQuery: vi
                            .fn()
                            .mockResolvedValue(createParentPage(["COLLECTION", "SERIES", "WORK"])),
                        postApiV1ArchiveAttachCandidates: vi.fn().mockResolvedValue({
                            targetNameList: parents ? ["X", "Y"] : ["Parent"],
                            candidateList: parents
                                ? [
                                      { id: "ROOT", existingCount: 2 },
                                      { id: a, existingCount: 1 },
                                      { id: b, existingCount: 0 },
                                  ]
                                : [
                                      { id: a, existingCount: 0 },
                                      { id: b, existingCount: 0 },
                                      { id: x, existingCount: 1 },
                                  ],
                        }),
                        postApiV1ArchiveAttach: attach,
                        getApiV1ArchiveAttachWorkflowId: status,
                    },
                },
            ],
        });
        const fixture = TestBed.createComponent(AttachArchiveDialogComponent);
        fixture.componentRef.setInput("target", target);
        const host: HTMLElement = fixture.nativeElement;
        await vi.waitFor(() => {
            fixture.detectChanges();
            expect(host.querySelectorAll('input[type="checkbox"]:enabled')).toHaveLength(2);
        });
        expect(host.querySelectorAll('input[type="checkbox"]:disabled')).toHaveLength(1);
        expect(host.textContent).toContain(parents ? "選擇上層位置" : "選擇既有子項目");
        for (const box of host.querySelectorAll<HTMLInputElement>("input:enabled")) box.click();
        fixture.detectChanges();
        expect(host.textContent).toContain("預計新增 " + (parents ? 3 : 2) + " 筆關係");
        Array.from(host.querySelectorAll("button"))
            .find((button) => button.textContent?.includes("確認加入"))!
            .click();
        await vi.waitFor(() => expect(status).toHaveBeenCalledWith("attach"));
        expect(close).not.toHaveBeenCalled();
        expect(client.getQueryState(key)?.isInvalidated).toBe(false);
        expect(attach).toHaveBeenCalledWith(
            parents
                ? {
                      parentList: [
                          { type: "ARCHIVE", archiveId: a },
                          { type: "ARCHIVE", archiveId: b },
                      ],
                      childArchiveIdList: [x, y],
                  }
                : { parentList: [parent], childArchiveIdList: [a, b] },
        );
        await vi.waitFor(() => expect(close).toHaveBeenCalled());
        expect(client.getQueryState(key)?.isInvalidated).toBe(true);
    },
);
