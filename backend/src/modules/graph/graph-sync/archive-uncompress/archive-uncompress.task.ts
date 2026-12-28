import { z } from "zod";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { generatePositions } from "#app/infrastructure/ordering/fractional-index.js";
import { NonRetryableError } from "#app/kernel/index.js";
import { validateUploadTarget } from "#app/modules/archive/archive-upload/plan/plan.target.js";
import { UploadTargetSchema } from "#app/modules/archive/schema/upload.js";
import { buildGraphOperation } from "../graph-sync.operation.js";
import { defineGraphSyncTask } from "../graph-sync.task.js";
import { buildArchiveUncompressTask } from "./archive-uncompress.factory.js";
import { ensureUploadWork } from "../shared/upload-work.service.js";

const InputSchema = z.object({
    target: UploadTargetSchema.optional(),
    fileId: z.uuid(),
    derivedFileIdList: z.uuid().array(),
});

export const archiveUncompressTask = defineGraphSyncTask({
    name: "archive-uncompress",
    schema: InputSchema,
    execute: async (input) => {
        const { fileId, derivedFileIdList, target } = input;
        if (
            target?.operation === "NEW_VERSION" ||
            (target?.operation === "APPEND_FILES" &&
                target.compression !== "EXTRACT")
        )
            throw new NonRetryableError("Invalid extraction target");
        const existing = target ? await validateUploadTarget(target) : null;

        const { archive, file, derivedFileList, childArchiveList } =
            await prisma.$transaction(async (tx) => {
                const [childArchiveList, file, derivedFileList] =
                    await Promise.all([
                        tx.archive.findMany({
                            where: { id: { in: derivedFileIdList } },
                            select: {
                                id: true,
                                name: true,
                                createdAt: true,
                                updatedAt: true,
                            },
                        }),
                        tx.file.findUnique({
                            where: {
                                id: fileId,
                            },
                        }),
                        tx.file.findMany({
                            where: {
                                id: {
                                    in: derivedFileIdList,
                                },
                            },
                        }),
                    ]);

                if (!file || !derivedFileList.length) {
                    throw new NonRetryableError("file not found");
                }

                const archive =
                    target?.operation === "APPEND_FILES" && existing
                        ? existing
                        : await ensureUploadWork(tx, file);
                return { archive, file, derivedFileList, childArchiveList };
            });

        const sortedFileList = [...derivedFileList].sort((a, b) =>
            (a.originalName ?? "").localeCompare(
                b.originalName ?? "",
                undefined,
                {
                    numeric: true,
                    sensitivity: "base",
                },
            ),
        );

        const positions = generatePositions(sortedFileList.length);

        const childArchiveMap = new Map(
            childArchiveList.map((item) => [item.id, item]),
        );
        const childrenArchiveList = sortedFileList.map((file, index) => {
            const childArchive = childArchiveMap.get(file.id);
            if (!childArchive)
                throw new NonRetryableError("Child Archive not found", file.id);
            return {
                ...file,
                archive: childArchive,
                position: positions[index],
            };
        });

        const task = buildArchiveUncompressTask({
            fileId: file.id,
            fileName: file.originalName,
            archiveId: archive.id,
            archive,
            childrenArchiveList,
            fileExtensionCode: file.extensionCode,
        });

        return buildGraphOperation(
            "ARCHIVE_UNCOMPRESS",
            target ? { ...task, target } : task,
        );
    },
});
