import { z } from "zod";

import { prisma } from "#app/infrastructure/database/prisma.js";
import { logger } from "#app/infrastructure/logger/index.js";
import { stagingProtection } from "#app/modules/staging/index.js";

import {
    analysisWorkflowType,
    extractionWorkflowType,
} from "./preparation.schema.js";

// The processor persists its outcome before acknowledging the dispatch.
// A retry reuses the workflow ID, so only the newest dispatch is authoritative.
export async function recoverPreparationTasks() {
    for (const owner of await stagingProtection.listOwners("PREPARATION")) {
        try {
            await prisma.$transaction(async (tx) => {
                await stagingProtection.lockOwner(tx, owner);

                const workflowId = owner.ownerId;
                const task = z.uuid().safeParse(workflowId).success
                    ? await tx.workflowState.findFirst({
                          where: {
                              id: workflowId,
                              correlationId: owner.sessionId,
                              workflowType: {
                                  in: [
                                      analysisWorkflowType,
                                      extractionWorkflowType,
                                  ],
                              },
                          },
                          select: {
                              status: true,
                              workflowType: true,
                          },
                      })
                    : null;

                if (
                    task &&
                    ["PENDING", "RUNNING", "CANCELLING"].includes(task.status)
                ) {
                    const dispatch = await tx.outbox.findFirst({
                        where: { workflowId },
                        orderBy: { id: "desc" },
                        select: {
                            id: true,
                            status: true,
                        },
                    });

                    if (
                        dispatch?.status === "PENDING" ||
                        dispatch?.status === "PROCESSING"
                    ) {
                        return;
                    }

                    if (dispatch) {
                        await tx.outbox.updateMany({
                            where: {
                                id: dispatch.id,
                                workflowResultProcessedAt: null,
                            },
                            data: { workflowResultProcessedAt: new Date() },
                        });
                    }

                    const cancelled = task.status === "CANCELLING";
                    const extraction =
                        task.workflowType === extractionWorkflowType;

                    await tx.workflowState.update({
                        where: {
                            id: workflowId,
                            status: task.status,
                        },
                        data: {
                            status: cancelled ? "CANCELLED" : "FAILED",
                            lastError: cancelled
                                ? null
                                : extraction
                                  ? "解壓縮任務執行失敗"
                                  : "分析任務執行失敗",
                        },
                    });
                }

                await stagingProtection.releaseOwner(tx, owner);
            });
        } catch (error) {
            logger.warn({ err: error, owner }, "準備任務保護復原失敗");
        }
    }
}
