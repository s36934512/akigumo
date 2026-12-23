import { prisma } from "#app/infrastructure/database/prisma.js";
import { enqueueBatch } from "#app/infrastructure/search-sync/repository/search-sync-outbox-repository.js";
import { sseEventPublisher } from "#app/infrastructure/sse/index.js";
import type { UploadTarget } from "../../schema/upload.js";

export const ARCHIVE_CHILD_COMPLETION_REPORTED =
    "ARCHIVE_CHILD_COMPLETION_REPORTED";

export async function notify({
    fileId,
    succeeded,
    parentWorkflowId,
}: {
    fileId: string;
    succeeded: boolean;
    parentWorkflowId: string;
}) {
    await prisma.outbox.create({
        data: {
            workflowId: parentWorkflowId,
            operation: ARCHIVE_CHILD_COMPLETION_REPORTED,
            payload: {
                fileId,
                succeeded,
            },
        },
    });
}

export async function completeDetailUpload({
    fileId,
    target,
    succeeded,
    childResultMap,
}: {
    fileId: string;
    target: UploadTarget;
    succeeded: boolean;
    childResultMap: Record<string, "SUCCESS" | "FAILURE">;
}) {
    if (target.operation !== "NEW_VERSION") {
        const activeList = Object.keys(childResultMap).filter(
            (id) => childResultMap[id] === "SUCCESS",
        );
        const failedList = Object.keys(childResultMap).filter(
            (id) => childResultMap[id] === "FAILURE",
        );
        (succeeded ? activeList : failedList).push(fileId);
        await prisma.$transaction(async (tx) => {
            for (const [status, idList] of [
                ["ACTIVE", activeList],
                ["FAILED", failedList],
            ] as const) {
                if (!idList.length) continue;
                const updatedList = await tx.archive.updateManyAndReturn({
                    where: {
                        id: { in: idList },
                        type: "FILE_CONTAINER",
                        status: "PROCESSING",
                    },
                    data: { status },
                    select: { id: true },
                });
                await enqueueBatch(
                    tx,
                    updatedList.map(({ id }) => ({
                        entityType: "ARCHIVE",
                        entityId: id,
                        operation: "UPSERT",
                    })),
                );
            }
        });
    }
    await sseEventPublisher.publish({
        type: "ARCHIVE_CHANGED",
        timestamp: Date.now(),
        payload: { id: target.archiveId, upload: { fileId, succeeded } },
    });
    return {};
}
