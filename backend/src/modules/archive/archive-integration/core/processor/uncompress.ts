import { v5 } from "uuid";
import { z } from "zod";

import { defineEventContract } from "#app/contracts/index.js";
import type { Prisma } from "#app/generated/prisma/client.js";
import { ArchiveStatus, ArchiveType } from "#app/generated/prisma/enums.js";
import { FileCreateInputObjectZodSchema } from "#app/generated/zod/schemas/index.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import * as Paths from "#app/infrastructure/storage/paths.js";
import { defineProcessor, NonRetryableError } from "#app/kernel/index.js";

import {
    ArchiveCreateInputSchema,
    createExtractedFiles,
    extractArchive,
    moveMassiveFiles,
} from "../uncompress.js";

export const ARCHIVE_UNCOMPRESS = "ARCHIVE_UNCOMPRESS";

export const UncompressInputSchema = z.object({
    fileId: z.uuid(),
});

export const archiveUncompressProcessor = defineProcessor(
    ARCHIVE_UNCOMPRESS,
    UncompressInputSchema,
    async (input) => {
        // File and container rows are committed together. Reuse the batch after a lost result.
        const createdByWorkflowId = input.context.workflowId;
        const previousList = await prisma.file.findMany({
            where: { createdByWorkflowId, isOriginal: false, systemName: null },
            select: { id: true },
        });
        if (previousList.length)
            return { extractedFileIdList: previousList.map((file) => file.id) };
        const { processDir, extractedFileList } = await extractArchive(
            input.payload.fileId,
        );

        if (!extractedFileList.length)
            throw new NonRetryableError("壓縮檔內無檔案");
        const fileListWithPaths = extractedFileList.map((absolutePath) => {
            const id = v5(
                absolutePath.slice(processDir.length),
                input.payload.fileId,
            );

            const physicalPath = Paths.concat(
                processDir,
                "extracted-storage",
                id,
                "original",
            );

            const result = FileCreateInputObjectZodSchema.safeParse({
                id,
                originalName: Paths.basename(absolutePath),
                physicalPath: physicalPath,
                isOriginal: false,
                createdByWorkflowId,
                metadata: {
                    path: absolutePath,
                },
            });

            if (!result.success) {
                throw new NonRetryableError(result.error.message);
            }

            return {
                result: result.data as Prisma.FileCreateInput,
                absolutePath,
                physicalPath,
            };
        });

        const fileList = fileListWithPaths.map((f) => f.result);
        const archiveList = fileList.map((f) => {
            const result = ArchiveCreateInputSchema.safeParse({
                id: f.id,
                name: f.originalName,
                type: ArchiveType.FILE_CONTAINER,
                status: ArchiveStatus.PROCESSING,
            });

            if (!result.success) {
                throw new NonRetryableError(result.error.message);
            }

            return result.data;
        });

        await moveMassiveFiles(
            fileListWithPaths.map((f) => ({
                sourcePath: f.absolutePath,
                targetPath: f.physicalPath,
            })),
        );
        await createExtractedFiles({ fileList, archiveList });

        return {
            extractedFileIdList: archiveList.map((i) => i.id),
        };
    },
);

export const ArchiveUncompressEvent = defineEventContract(ARCHIVE_UNCOMPRESS, [
    {
        code: "SUCCEEDED",
        dataSchema: z.object({
            extractedFileIdList: z.uuid().array(),
        }),
    },
]);
