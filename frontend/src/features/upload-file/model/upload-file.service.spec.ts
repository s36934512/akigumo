import { TestBed } from "@angular/core/testing";
import Uppy from "@uppy/core";
import { vi } from "vitest";
import { ZodError } from "zod";

import { DefaultService } from "#app/shared/api";
import type { PostApiV1ArchiveIntentBody } from "#app/shared/api/model";
import { UploadFileService } from "./upload-file.service";

function createUploader() {
    const createIntent = vi
        .fn<
            (input: PostApiV1ArchiveIntentBody) => Promise<{ planId: string }>
        >()
        .mockResolvedValue({ planId: crypto.randomUUID() });
    const enqueue = vi
        .spyOn(Uppy.prototype, "addFile")
        .mockReturnValue("queued");
    TestBed.configureTestingModule({
        providers: [
            UploadFileService,
            {
                provide: DefaultService,
                useValue: { postApiV1ArchiveIntent: createIntent },
            },
        ],
    });
    return {
        service: TestBed.inject(UploadFileService),
        createIntent,
        enqueue,
    };
}

function createFileList(...fileList: File[]): FileList {
    return Object.assign(fileList, {
        item: (index: number) => fileList[index] ?? null,
    });
}

afterEach(() => vi.restoreAllMocks());

describe("UploadFileService", () => {
    it("reads all directory batches and nested paths before submitting one intent", async () => {
        const { service, createIntent, enqueue } = createUploader();
        const file = new File(["cover"], "cover.png");
        const entry = (fullPath: string) => ({
            fullPath,
            isFile: true,
            file: (resolve: FileCallback) => resolve(file),
        });
        // 瀏覽器可能分批回傳同一目錄，必須讀到空陣列才算結束。
        const directory = (...batchList: unknown[][]) => ({
            isDirectory: true,
            createReader: () => ({
                readEntries: (resolve: (batch: unknown[]) => void) =>
                    resolve(batchList.shift() ?? []),
            }),
        });
        const root = directory(
            [entry("/book/cover.png")],
            [directory([entry("/book/sub/cover.png")])],
        );
        const itemList = [
            { webkitGetAsEntry: () => null },
            { webkitGetAsEntry: () => root },
        ] as unknown as DataTransferItemList;

        await service.addFilesFromDataTransfer(itemList);

        expect(createIntent).toHaveBeenCalledOnce();
        const { fileList } = createIntent.mock.calls[0][0];
        expect(fileList.map((item) => item.metadata)).toEqual([
            { path: "book/cover.png" },
            { path: "book/sub/cover.png" },
        ]);
        expect(fileList[0].id).not.toBe(fileList[1].id);
        fileList.forEach((item, index) => {
            expect(enqueue).toHaveBeenNthCalledWith(
                index + 1,
                expect.objectContaining({
                    meta: { planId: expect.any(String), fileId: item.id },
                }),
            );
        });
    });

    it("skips empty input and rejects a batch containing a zero-byte file before creating an intent", async () => {
        const { service, createIntent, enqueue } = createUploader();
        await service.addFilesFromFolderInput(createFileList());
        const input = createFileList(
            new File(["a"], "a"),
            new File([], "empty"),
        );
        await expect(
            service.addFilesFromFolderInput(input),
        ).rejects.toBeInstanceOf(ZodError);
        expect(createIntent).not.toHaveBeenCalled();
        expect(enqueue).not.toHaveBeenCalled();
    });

    it("queues nothing on intent failure and can retry using the plain filename", async () => {
        const { service, createIntent, enqueue } = createUploader();
        const failure = new Error("offline");
        const errorLog = vi
            .spyOn(console, "error")
            .mockImplementation(() => {});
        createIntent.mockRejectedValueOnce(failure);
        const input = createFileList(new File(["a"], "a.txt"));

        await service.addFilesFromFolderInput(input);
        expect(errorLog).toHaveBeenCalledWith(expect.any(String), failure);
        expect(enqueue).not.toHaveBeenCalled();

        await service.addFilesFromFolderInput(input);
        expect(createIntent.mock.calls[1][0].fileList[0].metadata).toEqual({
            path: "a.txt",
        });
        expect(enqueue).toHaveBeenCalledOnce();
    });
});

it.each(["KEEP", "EXTRACT"] as const)(
    "waits for %s before submitting a mixed work batch",
    async (compression) => {
        const { service, createIntent } = createUploader();
        const target = { id: crypto.randomUUID(), type: "WORK" } as const;
        await service.addFilesFromFolderInput(
            createFileList(
                new File(["data"], "Book.ZIP"),
                new File(["a"], "a.txt"),
            ),
            target,
        );
        expect(createIntent).not.toHaveBeenCalled();
        expect(service.pending()?.canExtract).toBe(true);
        await service.confirmCompression(compression);
        expect(service.pending()).toBeNull();
        expect(createIntent.mock.calls[0][0]).toMatchObject({
            operation: "APPEND_FILES",
            compression,
            parent: { archiveId: target.id },
            fileList: [{ name: "Book.ZIP" }, { name: "a.txt" }],
        });
    },
);
it("rejects multiple versions and sends one archive without extraction", async () => {
    const { service, createIntent } = createUploader();
    const target = { id: crypto.randomUUID(), type: "FILE_CONTAINER" } as const;
    const file = new File(["zip"], "book.zip");
    await service.addFilesFromFolderInput(createFileList(file, file), target);
    expect(createIntent).not.toHaveBeenCalled();
    await service.addFilesFromFolderInput(createFileList(file), target);
    expect(service.pending()).toBeNull();
    expect(createIntent.mock.calls[0][0]).toMatchObject({
        parent: { archiveId: target.id },
        operation: "NEW_VERSION",
    });
    expect(createIntent.mock.calls[0][0].compression).toBeUndefined();
});
it.each(["COLLECTION", "SERIES"] as const)(
    "uses the selected %s for direct imports",
    async (type) => {
        const { service, createIntent } = createUploader();
        const id = crypto.randomUUID();
        await service.addFilesFromFolderInput(
            createFileList(new File(["zip"], "a.zip")),
            { id, type },
        );
        expect(createIntent.mock.calls[0][0]).toMatchObject({
            operation: "IMPORT_WORK",
            parent: { archiveId: id },
        });
    },
);
