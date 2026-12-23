import { DestroyRef, Injectable, inject, signal } from "@angular/core";
import { MessageService } from "@openng/optimus-ui/api";
import Uppy from "@uppy/core";
import Tus from "@uppy/tus";
import { v7 as uuidv7 } from "uuid";
import type { ArchiveType } from "#app/entities/archive";
import { DefaultService } from "#app/shared/api";

import {
    ScannedFileSchema,
    type UppyFileMeta,
    type UppyFileResponse,
} from "./upload-file.schema";

export interface UploadArchive {
    id: string;
    type: ArchiveType;
}
type UploadEntry = { file: File; path: string };
const operationMap = {
    WORK: "APPEND_FILES",
    SERIES: "IMPORT_WORK",
    COLLECTION: "IMPORT_WORK",
    FILE_CONTAINER: "NEW_VERSION",
} as const;
type Compression = "KEEP" | "EXTRACT";

@Injectable()
export class UploadFileService {
    private readonly messages = inject(MessageService, { optional: true });
    readonly progress = signal<number | null>(null);
    readonly pending = signal<{
        target: UploadArchive;
        fileList: UploadEntry[];
        canExtract: boolean;
    } | null>(null);
    private readonly destroyRef = inject(DestroyRef);
    private readonly api = inject(DefaultService);
    private readonly uppy = new Uppy<UppyFileMeta, UppyFileResponse>({
        restrictions: { maxFileSize: 10 * 1024 * 1024 * 1024 },
        autoProceed: true,
        onBeforeFileAdded: (file) => ({ ...file, id: file.meta.fileId }),
    }).use(Tus, {
        endpoint: "/api/v1/tus/files",
        uploadDataDuringCreation: true,
        chunkSize: 5 * 1024 * 1024,
        retryDelays: [0, 1000, 3000, 5000],
        removeFingerprintOnSuccess: true,
    });

    readonly active = signal<{ scope: string; planId: string } | null>(null);
    readonly transferError = signal(false);
    readonly starting = signal(false);
    restore(scope: string) {
        const planId = sessionStorage.getItem("uploadPlan:" + scope);
        this.active.set(planId ? { scope, planId } : null);
    }
    dismiss(cancel = false) {
        const active = this.active();
        if (!active) return;
        if (cancel) this.uppy.cancelAll();
        sessionStorage.removeItem("uploadPlan:" + active.scope);
        this.active.set(null);
        this.progress.set(null);
        this.transferError.set(false);
    }
    constructor() {
        this.uppy
            .on("upload-error", () => this.transferError.set(true))
            .on("progress", (value) => this.progress.set(value))
            .on("complete", (result) => {
                this.progress.set(null);
                if (result.failed?.length)
                    this.reportFailure("部分檔案傳輸失敗，請重試");
                else
                    this.messages?.add({
                        severity: "info",
                        summary: "檔案已暫存，請檢查上傳計畫",
                    });
            });
        this.destroyRef.onDestroy(() => this.uppy.destroy());
    }

    async addFilesFromDataTransfer(
        itemList: DataTransferItemList,
        target?: UploadArchive,
    ) {
        const entryList = Array.from(itemList)
            .map((item) => item.webkitGetAsEntry())
            .filter((entry): entry is FileSystemEntry => entry !== null);
        const fileList: { file: File; path: string }[] = [];
        await this.traverseFileTree(entryList, (file, entry) => {
            fileList.push({ file, path: entry.fullPath.replace(/^\//, "") });
        });
        await this.prepareUpload(fileList, target);
    }

    async addFilesFromFolderInput(fileList: FileList, target?: UploadArchive) {
        await this.prepareUpload(
            Array.from(fileList, (file) => ({
                file,
                path: file.webkitRelativePath || file.name,
            })),
            target,
        );
    }

    reportFailure(detail: string) {
        this.messages?.add({ severity: "error", summary: "無法上傳", detail });
    }

    private async prepareUpload(
        fileList: UploadEntry[],
        target?: UploadArchive,
    ) {
        if (
            target &&
            fileList.some(
                ({ file }) => !file.size || file.size > 10 * 1024 ** 3,
            )
        )
            return this.reportFailure("檔案不可為空且不得超過 10 GiB");
        if (target?.type === "FILE_CONTAINER" && fileList.length !== 1)
            return this.reportFailure("新版本一次只能上傳一個檔案");
        if (target?.type === "WORK") {
            const archiveList = fileList.filter(({ file }) =>
                /\.(zip|rar|7z|tar|gz|bz2|xz)$/i.test(file.name),
            );
            if (archiveList.length) {
                this.pending.set({
                    target,
                    fileList,
                    canExtract: archiveList.every(({ file }) =>
                        /\.(zip|rar)$/i.test(file.name),
                    ),
                });
                return;
            }
        }
        await this.uploadFileList(fileList, target);
    }

    async confirmCompression(compression: Compression) {
        const batch = this.pending();
        if (!batch || (!batch.canExtract && compression === "EXTRACT")) return;
        this.pending.set(null);
        await this.uploadFileList(batch.fileList, batch.target, compression);
    }

    private async uploadFileList(
        fileList: UploadEntry[],
        target?: UploadArchive,
        compression?: Compression,
    ) {
        if (!fileList.length || this.destroyRef.destroyed) return;

        const uploadList = fileList.map(({ file, path }) => ({
            file,
            intent: ScannedFileSchema.parse({
                id: uuidv7(),
                name: file.name,
                size: file.size,
                metadata: { path },
            }),
        }));

        try {
            if (this.starting() || this.active())
                return this.reportFailure("請先完成目前的上傳計畫");
            this.starting.set(true);
            const { planId } = await this.api.postApiV1ArchiveIntent({
                parent: target
                    ? { type: "ARCHIVE", archiveId: target.id }
                    : { type: "ROOT" },
                ...(target ? { operation: operationMap[target.type] } : {}),
                ...(compression ? { compression } : {}),
                fileList: uploadList.map(({ intent }) => intent),
            });
            const scope = target?.id ?? "ROOT";
            sessionStorage.setItem("uploadPlan:" + scope, planId);
            if (this.destroyRef.destroyed) return;
            this.active.set({ scope, planId });

            for (const { file, intent } of uploadList) {
                this.uppy.addFile({
                    source: "drag-n-drop",
                    name: file.name,
                    type: file.type,
                    data: file,
                    meta: { fileId: intent.id, planId },
                });
            }
        } catch (error) {
            this.reportFailure("無法建立上傳工作，請確認目標及檔案後重試");
            console.error("[upload service] 無法建立上傳工作", error);
        } finally {
            this.starting.set(false);
        }
    }

    private async traverseFileTree(
        entryList: FileSystemEntry[],
        onFile: (file: File, entry: FileSystemFileEntry) => void,
    ) {
        for (const entry of entryList) {
            if (entry.isFile) {
                const file = await this.getFileFromEntry(
                    entry as FileSystemFileEntry,
                );

                onFile(file, entry as FileSystemFileEntry);
            } else if (entry.isDirectory) {
                const directoryEntryList = await this.readAllDirectoryEntries(
                    entry as FileSystemDirectoryEntry,
                );

                await this.traverseFileTree(directoryEntryList, onFile);
            }
        }
    }

    private getFileFromEntry(fileEntry: FileSystemFileEntry): Promise<File> {
        return new Promise((resolve, reject) =>
            fileEntry.file(resolve, reject),
        );
    }

    private async readAllDirectoryEntries(
        dirEntry: FileSystemDirectoryEntry,
    ): Promise<FileSystemEntry[]> {
        const reader = dirEntry.createReader();

        const resultList: FileSystemEntry[] = [];

        const read = (): Promise<FileSystemEntry[]> => {
            return new Promise((resolve, reject) =>
                reader.readEntries(resolve, reject),
            );
        };

        let entryList = await read();

        while (entryList.length > 0) {
            resultList.push(...entryList);
            entryList = await read();
        }

        return resultList;
    }
}
