import fs from "fs-extra";
import { z } from "zod";
import { defineEventContract } from "#app/contracts/index.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import * as Paths from "#app/infrastructure/storage/paths.js";
import { defineProcessor, NonRetryableError } from "#app/kernel/index.js";

import { ArchiveUploadFinishedSchema } from "./finished.schema.js";
import { updateFileAndIntegrationRequest } from "./finished.service.js";

export const ARCHIVE_UPLOAD_FINISHED = "ARCHIVE_UPLOAD_FINISHED";

export const archiveUploadFinishedProcessor = defineProcessor(
    ARCHIVE_UPLOAD_FINISHED,
    ArchiveUploadFinishedSchema,
    async (input) => {
        const { fileId, uploadId } = input.payload;

        const file = await prisma.file.findUniqueOrThrow({
            where: { id: fileId },
            select: {
                physicalPath: true,
                createdByWorkflowId: true,
                size: true,
                isOriginal: true,
            },
        });
        if (
            !file.isOriginal ||
            file.createdByWorkflowId !== input.context.workflowId
        )
            throw new Error("Wrong upload workflow");
        if (file.physicalPath) return { fileId };
        const sourcePath = Paths.concat("TMP_TUS", uploadId);
        const sourceMetadataPath = `${sourcePath}.json`;
        const targetDir = Paths.concat("TMP_PROCESS", fileId);
        const originalFilePath = Paths.concat(targetDir, "original");

        if (!(await fs.pathExists(originalFilePath)))
            await fs.move(sourcePath, originalFilePath);
        if (file.size !== BigInt((await fs.stat(originalFilePath)).size))
            throw new NonRetryableError("上傳大小與檔案意圖不符");
        await fs.remove(sourceMetadataPath);

        await updateFileAndIntegrationRequest({
            fileId,
            originalFilePath,
        });

        return { fileId };
    },
);

export const ArchiveUploadFinishedEvent = defineEventContract(
    ARCHIVE_UPLOAD_FINISHED,
    [
        {
            code: "SUCCEEDED",
            dataSchema: z.object({
                fileId: z.uuid(),
            }),
        },
    ],
);
