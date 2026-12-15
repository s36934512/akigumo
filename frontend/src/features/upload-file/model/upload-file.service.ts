import { DestroyRef, Injectable, inject } from "@angular/core";
import Uppy from "@uppy/core";
import Tus from "@uppy/tus";
import { v7 as uuidv7 } from "uuid";

import { DefaultService } from "#app/shared/api";
import {
    ScannedFileSchema,
    type UppyFileMeta,
    type UppyFileResponse,
} from "./upload-file.schema";

@Injectable()
export class UploadFileService {
    private readonly destroyRef = inject(DestroyRef);
    private readonly api = inject(DefaultService);
    private readonly uppy = new Uppy<UppyFileMeta, UppyFileResponse>({
        restrictions: { maxFileSize: 10 * 1024 * 1024 * 1024 },
        autoProceed: true,
    }).use(Tus, {
        endpoint: "/api/v1/tus/files",
        uploadDataDuringCreation: true,
        chunkSize: 5 * 1024 * 1024,
        retryDelays: [0, 1000, 3000, 5000],
        removeFingerprintOnSuccess: true,
    });

    constructor() {
        this.destroyRef.onDestroy(() => this.uppy.destroy());
    }

    async addFilesFromDataTransfer(itemList: DataTransferItemList) {
        const entryList = Array.from(itemList)
            .map((item) => item.webkitGetAsEntry())
            .filter((entry): entry is FileSystemEntry => entry !== null);
        const fileList: { file: File; path: string }[] = [];
        await this.traverseFileTree(entryList, (file, entry) => {
            fileList.push({ file, path: entry.fullPath.replace(/^\//, "") });
        });
        await this.uploadFileList(fileList);
    }

    async addFilesFromFolderInput(fileList: FileList) {
        await this.uploadFileList(
            Array.from(fileList, (file) => ({
                file,
                path: file.webkitRelativePath || file.name,
            })),
        );
    }

    private async uploadFileList(fileList: { file: File; path: string }[]) {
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
            await this.api.postApiV1ArchiveIntent({
                parent: { type: "ROOT" },
                fileList: uploadList.map(({ intent }) => intent),
            });
            if (this.destroyRef.destroyed) return;

            for (const { file, intent } of uploadList) {
                this.uppy.addFile({
                    source: "drag-n-drop",
                    name: file.name,
                    type: file.type,
                    data: file,
                    meta: { fileId: intent.id },
                });
            }
        } catch (error) {
            console.error("[upload service] 無法建立上傳工作", error);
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
