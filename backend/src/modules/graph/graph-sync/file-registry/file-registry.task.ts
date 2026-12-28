import { isCoverImage } from "../shared/cover-image.predicate.js";
import { z } from "zod";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { NonRetryableError } from "#app/kernel/index.js";
import { validateUploadTarget } from "#app/modules/archive/archive-upload/plan/plan.target.js";
import { ArchiveParentSchema } from "#app/modules/archive/schema/index.js";
import { UploadTargetSchema } from "#app/modules/archive/schema/upload.js";
import { uniqueArray } from "#app/utils/array.js";
import { buildGraphOperation } from "../graph-sync.operation.js";
import { defineGraphSyncTask } from "../graph-sync.task.js";
import { ArchiveProjectionSchema } from "../shared/archive-projection.schema.js";
import { buildFileRegistryTask } from "./file-registry.factory.js";
import { archiveTranscodeTask } from "../archive-transcode/archive-transcode.task.js";
import { buildUploadLayout } from "./file-registry.upload-layout.js";
import { ensureUploadWork } from "../shared/upload-work.service.js";

const PayloadSchema = z.object({
    planId: z.uuid().optional(),
    target: UploadTargetSchema.optional(),
    derivedFileId: z.uuid().optional(),
    parent: ArchiveParentSchema,
    fileList: z
        .object({
            fileId: z.uuid(),
            archiveId: z.uuid(),
        })
        .array()
        .min(1),
});

type Payload = z.infer<typeof PayloadSchema>;

async function fileRegistryHandler(payload: Payload) {
    const { parent, fileList: payloadFileList } = payload;

    const uniquePayload = Array.from(
        new Map(
            payloadFileList.map((item) => [
                `${item.fileId}:${item.archiveId}`,
                item,
            ]),
        ).values(),
    );

    const fileIdList = uniqueArray(uniquePayload.map((item) => item.fileId));

    const archiveIdList = uniqueArray(
        uniquePayload.map((item) => item.archiveId),
    );

    const [fileList, archiveList] = await Promise.all([
        prisma.file.findMany({
            where: {
                id: {
                    in: fileIdList,
                },
            },
        }),

        prisma.archive.findMany({
            where: {
                id: {
                    in: archiveIdList,
                },
            },
        }),
    ]);

    if (fileList.length === 0)
        throw new NonRetryableError("File not found", fileIdList);

    if (archiveList.length === 0)
        throw new NonRetryableError("Archive not found", archiveIdList);

    const fileMap = new Map(fileList.map((item) => [item.id, item]));
    const archiveMap = new Map(archiveList.map((item) => [item.id, item]));

    const validPairList = [];
    const missingPairList = [];

    for (const pair of uniquePayload) {
        const file = fileMap.get(pair.fileId);
        const archive = archiveMap.get(pair.archiveId);

        if (!file || !archive) {
            missingPairList.push(pair);
            continue;
        }

        validPairList.push({
            file,
            archive,
        });
    }

    if (missingPairList.length > 0) {
        throw new NonRetryableError(
            "File or Archive not found",
            missingPairList,
        );
    }

    const task = validPairList.map(({ file, archive }) => ({
        isCoverImage: isCoverImage(file),
        ...buildFileRegistryTask({
            fileId: file.id,
            archiveId: archive.id,
            archive,
            fileExtensionCode: file.extensionCode,
            originalName: file.originalName,
        }),
    }));

    if (payload.planId) {
        const layout = await buildUploadLayout(payload.planId, fileIdList);
        return buildGraphOperation("FILE_REGISTRY", {
            parent,
            itemList: task,
            layout,
        });
    }
    const { target, derivedFileId } = payload;
    if (target) {
        const [pair] = validPairList;
        if (
            validPairList.length !== 1 ||
            !pair ||
            pair.archive.type !== "FILE_CONTAINER" ||
            pair.archive.id !==
                (target.operation === "NEW_VERSION"
                    ? target.archiveId
                    : pair.file.id)
        )
            throw new NonRetryableError("Invalid registration target");
        await validateUploadTarget(target);
        const work =
            target.operation === "IMPORT_WORK"
                ? await prisma.$transaction((tx) =>
                      ensureUploadWork(tx, pair.file),
                  )
                : null;
        const derived = derivedFileId
            ? (
                  await archiveTranscodeTask.execute({
                      fileId: pair.file.id,
                      derivedFileId,
                  })
              ).payload
            : null;
        return buildGraphOperation("FILE_REGISTRY", {
            parent,
            target,
            itemList: task,
            derived,
            work: work
                ? {
                      archiveId: work.id,
                      archiveProps: ArchiveProjectionSchema.parse(work),
                  }
                : null,
        });
    }
    return buildGraphOperation("FILE_REGISTRY", {
        parent,
        itemList: task,
    });
}

export const fileRegistryTask = defineGraphSyncTask({
    name: "file-registry",
    schema: PayloadSchema,
    execute: fileRegistryHandler,
});
