import { TestBed } from "@angular/core/testing";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";
import { archiveQueryKey } from "#app/entities/archive";
import { DefaultService } from "#app/shared/api";
import type { PostApiV1ArchiveUploadPlanBody } from "#app/shared/api/model";
import { UploadFileService } from "../../model/upload-file.service";
import { UploadPlanComponent } from "./upload-plan.component";

it("restores the dialog, pages the preview and confirms only ordered leaves", async () => {
    const archiveId = crypto.randomUUID(),
        planId = crypto.randomUUID(),
        sourceId = crypto.randomUUID();
    const itemList = Array.from({ length: 50 }, (_, i) => ({
        id: crypto.randomUUID(),
        name: i + ".txt",
        path: "book.zip/" + i + ".txt",
        size: 10,
        mimeType: null,
        checksum: "abc",
        extension: "txt",
        sourceId,
        action: "CREATE_FILE_CONTAINER",
        sameName: true,
        sameContent: true,
    }));
    let status = "READY";
    const request = vi.fn(async (body: PostApiV1ArchiveUploadPlanBody) => {
        if (body.command === "CONFIRM") status = "EXECUTING";
        return {
            status,
            planId,
            target: {
                archiveId,
                operation: "APPEND_FILES",
                compression: "EXTRACT",
            },
            uploaded: 1,
            total: 1,
            parsed: 51,
            expiresAt: Date.now() + 100000,
            current: null,
            error: null,
            retryable: false,
            itemList: [
                {
                    ...itemList[0],
                    sourceId: null,
                    id: sourceId,
                    sourceOnly: true,
                },
                ...itemList,
            ],
        };
    });
    sessionStorage.setItem("uploadPlan:" + archiveId, planId);
    TestBed.configureTestingModule({
        providers: [
            provideTanStackQuery(() => new QueryClient()),
            UploadFileService,
            {
                provide: DefaultService,
                useValue: { postApiV1ArchiveUploadPlan: request },
            },
        ],
    });
    function open() {
        const fixture = TestBed.createComponent(UploadPlanComponent);
        fixture.componentRef.setInput("scope", archiveId);
        fixture.detectChanges();
        return fixture;
    }
    const fixture = open();
    const view = fixture.componentInstance;
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(view.available()).toHaveLength(50);
    });
    expect(view.visibleList()).toHaveLength(40);
    view.selectAll(false);
    view.toggle(itemList[0].id);
    view.toggle(itemList[1].id);
    view.move(itemList[1].id, -1);
    expect(view.stats()).toEqual({ works: 0, added: 2, versions: 0, skip: 48 });
    view.submit("CONFIRM");
    await vi.waitFor(() => expect(view.plan()?.status).toBe("EXECUTING"));
    expect(request).toHaveBeenCalledWith({
        command: "CONFIRM",
        planId,
        selectedIdList: [itemList[1].id, itemList[0].id],
    });
    fixture.destroy();
    const restored = open();
    await vi.waitFor(() => {
        restored.detectChanges();
        expect(restored.componentInstance.plan()?.status).toBe("EXECUTING");
    });
    const client = TestBed.inject(QueryClient);
    const detailKey = [...archiveQueryKey, "detail", archiveId];
    client.setQueryData(detailKey, { id: archiveId });
    client.setQueryData(["statistics"], { count: 3 });
    status = "COMPLETED";
    await restored.componentInstance.query.refetch();
    await vi.waitFor(() =>
        expect(restored.componentInstance.plan()?.status).toBe("COMPLETED"),
    );
    restored.detectChanges();
    expect(client.getQueryState(detailKey)?.isInvalidated).toBe(true);
    expect(client.getQueryState(["statistics"])?.isInvalidated).toBe(true);
    restored.componentInstance.close();
    expect(sessionStorage.getItem("uploadPlan:" + archiveId)).toBeNull();
});
