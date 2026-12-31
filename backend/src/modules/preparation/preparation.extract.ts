import { lstat, readdir, rename, rm } from "node:fs/promises";
import { join } from "node:path";
import { v5 } from "uuid";

import { extractArchiveWithPython } from "#app/infrastructure/storage/archive/extract.js";

import {
    analyzeStagedFile,
    type FileAnalysis,
    type StagedFile,
} from "./preparation.analysis.js";

export async function prepareZipTree(
    archivePath: string,
    directory: string,
    derivationId: string,
    signal: AbortSignal,
) {
    signal.throwIfAborted();

    const outputDir = join(directory, "tree");

    await extractArchiveWithPython({
        archivePath,
        outputDir,
        uploadZip: true,
        signal,
    });

    type Entry = { id: string; parentId: string | null; name: string };
    type FileEntry = StagedFile & FileAnalysis;
    const itemList: (Entry &
        ({ type: "DIRECTORY" } | ({ type: "FILE" } & FileEntry)))[] = [];
    const fileIdList: string[] = [];

    async function visitDirectory(path: string, parentId: string | null) {
        for (const entry of await readdir(path, { withFileTypes: true })) {
            signal.throwIfAborted();

            const id = v5(entry.name, parentId ?? derivationId);
            const input = join(path, entry.name);
            const base = { id, name: entry.name, parentId };

            if (entry.isDirectory()) {
                itemList.push({ ...base, type: "DIRECTORY" });

                await visitDirectory(input, id);

                continue;
            }

            if (!entry.isFile()) {
                throw new Error("解壓結果含非一般檔案");
            }

            const physicalPath = join(directory, id);

            await rename(input, physicalPath);

            const size = (await lstat(physicalPath, { bigint: true })).size;
            const analysis = await analyzeStagedFile(
                { physicalPath, name: entry.name, size },
                signal,
            );

            itemList.push({
                ...base,
                type: "FILE",
                physicalPath,
                size,
                ...analysis,
            });
            fileIdList.push(id);
        }
    }

    await visitDirectory(outputDir, null);
    await rm(outputDir, { recursive: true });

    return { itemList, fileIdList };
}

export type PreparedTree = Awaited<ReturnType<typeof prepareZipTree>>;
