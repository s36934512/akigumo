import { HttpErrorResponse } from "@angular/common/http";
import { TestBed } from "@angular/core/testing";
import { vi } from "vitest";
import { ZodError } from "zod";

import { DefaultService } from "#app/shared/api";
import { ArchiveApi, ArchiveCursorError } from "./archive.api";

function createArchiveApi() {
    const request = vi.fn();
    const batch = vi.fn();
    const detail = vi.fn();
    TestBed.configureTestingModule({
        providers: [
            {
                provide: DefaultService,
                useValue: {
                    postApiV1ArchiveQuery: request,
                    postApiV1ArchiveIdBatch: batch,
                    postApiV1ArchiveId: detail,
                },
            },
        ],
    });
    return { api: TestBed.inject(ArchiveApi), request, batch, detail };
}

describe("ArchiveApi", () => {
    const filter = { scope: { type: "ROOT" } } as const;

    it.each([
        [409, "CURSOR_STALE"],
        [400, "INVALID_CURSOR"],
    ] as const)(
        "classifies %i only on a cursor request and preserves the HTTP cause",
        async (status, error) => {
            const { api, request } = createArchiveApi();
            const failure = new HttpErrorResponse({ status, error });
            request.mockRejectedValue(failure);

            await expect(api.query(filter)).rejects.toBe(failure);
            const nextPage = api.query(filter, "next");
            await expect(nextPage).rejects.toBeInstanceOf(ArchiveCursorError);
            await expect(nextPage).rejects.toMatchObject({
                cause: failure,
                message: error,
            });
        },
    );

    it.each([
        [409, "CONFLICT"],
        [500, "CURSOR_STALE"],
        [400, "CURSOR_STALE"],
    ] as const)(
        "passes through unrelated %i errors (%s) without resetting the window",
        async (status, error) => {
            const { api, request } = createArchiveApi();
            const failure = new HttpErrorResponse({ status, error });
            request.mockRejectedValue(failure);
            await expect(api.query(filter, "next")).rejects.toBe(failure);
        },
    );

    it("rejects missing detail and broken page data before they reach the cache", async () => {
        const { api, detail, request } = createArchiveApi();
        detail.mockResolvedValue([]);
        request.mockResolvedValue({
            type: "LIST_ARCHIVE",
            data: { archiveList: [] },
        });
        await expect(api.getById("missing")).rejects.toBeInstanceOf(ZodError);
        await expect(api.query(filter)).rejects.toBeInstanceOf(ZodError);
    });

    it("maps batch ids in order and validates the whole response", async () => {
        const { api, batch } = createArchiveApi();
        batch
            .mockResolvedValueOnce([])
            .mockResolvedValueOnce([{ archive: null }]);
        await expect(api.getByIdBatch(["b", "a"])).resolves.toEqual([]);
        expect(batch).toHaveBeenCalledWith([
            { archiveId: "b" },
            { archiveId: "a" },
        ]);
        await expect(api.getByIdBatch(["a"])).rejects.toBeInstanceOf(ZodError);
    });
});
