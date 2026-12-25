import pLimit from "p-limit";
import type { Prisma } from "#app/generated/prisma/client.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { NonRetryableError } from "#app/kernel/index.js";
import type { UploadTarget } from "../../schema/upload.js";

import { WORKFLOW_TYPE } from "../workflow/archive-integration.type.js";
import { analyzeFile } from "./dispatch.file-analysis.js";
import { ARCHIVE_INTEGRATION } from "../archive-integration.workflow-input.js";
import { resolveFileProcessingStrategy } from "./dispatch.strategy.js";

export async function dispatchFile({
    target,
    prepared = false,
    fileIdList,
    parentWorkflowId,
    remainingUncompressDepth,
}: {
    prepared?: boolean;
    target?: UploadTarget | undefined;
    fileIdList: string[];
    parentWorkflowId?: string;
    remainingUncompressDepth: number;
}) {
    if (fileIdList.length === 0) {
        throw new NonRetryableError(
            "At least one file is required for dispatch.",
        );
    }

    const fileList = await prisma.file.findMany({
        where: {
            id: {
                in: fileIdList,
            },
        },
        select: {
            id: true,
            physicalPath: true,
            originalName: true,
            metadata: true,
            extensionCode: true,
            checksum: true,
            mimeType: true,
            size: true,
        },
    });

    if (fileList.length !== fileIdList.length) {
        const foundIdSet = new Set(fileList.map((file) => file.id));

        const missingFileIdList = fileIdList.filter(
            (fileId) => !foundIdSet.has(fileId),
        );

        throw new NonRetryableError(
            `File not found: ${missingFileIdList.join(", ")}`,
        );
    }

    const limit = pLimit(4);
    const dispatchItemList = await Promise.all(
        fileList.map((file) =>
            limit(async () => {
                if (!file.physicalPath) {
                    throw new NonRetryableError(
                        `File ${file.id} does not have a physical path.`,
                    );
                }

                const analysis =
                    prepared && file.checksum && file.size !== null
                        ? {
                              extensionCode: file.extensionCode,
                              mimeType: file.mimeType,
                              size: Number(file.size),
                              checksum: file.checksum,
                              metadata: null,
                          }
                        : await analyzeFile(
                              file.physicalPath,
                              file.originalName,
                          );

                const strategy = resolveFileProcessingStrategy(
                    analysis.extensionCode,
                );

                if (
                    target?.operation === "APPEND_FILES" &&
                    strategy.shouldUncompress &&
                    (!target.compression ||
                        (target.compression === "EXTRACT" &&
                            !["zip", "rar"].includes(
                                analysis.extensionCode ?? "",
                            )))
                )
                    throw new NonRetryableError("請指定支援的壓縮檔處理方式");
                return {
                    file,
                    analysis,
                    strategy,
                };
            }),
        ),
    );

    await prisma.$transaction(
        async (tx) => {
            for (const { file, analysis, strategy } of dispatchItemList) {
                const fileId = file.id;

                const metadata: Prisma.JsonObject = {
                    ...(file.metadata &&
                    typeof file.metadata === "object" &&
                    !Array.isArray(file.metadata)
                        ? file.metadata
                        : {}),
                    ...(analysis.metadata ?? {}),
                };

                if (!prepared)
                    await tx.file.update({
                        where: {
                            id: fileId,
                        },
                        data: {
                            size: analysis.size,
                            checksum: analysis.checksum,
                            extensionCode: analysis.extensionCode,
                            mimeType: analysis.mimeType,
                            metadata,
                        },
                    });

                const inserted = await tx.workflowState.createMany({
                    skipDuplicates: true,
                    data: {
                        id: fileId,
                        workflowType: WORKFLOW_TYPE,
                        status: "INIT",
                        correlationId: parentWorkflowId,
                    },
                });

                if (!inserted.count) continue;
                await tx.outbox.create({
                    data: {
                        workflowId: fileId,
                        operation: ARCHIVE_INTEGRATION,
                        payload: {
                            fileId,
                            ...(target ? { target } : {}),
                            remainingUncompressDepth:
                                target?.operation === "NEW_VERSION"
                                    ? 0
                                    : target?.operation === "APPEND_FILES"
                                      ? target.compression === "EXTRACT"
                                          ? 1
                                          : 0
                                      : remainingUncompressDepth,
                            strategy,
                            parentWorkflowId,
                        },
                    },
                });
            }
        },
        { timeout: 120000 },
    );

    return {
        fileIdList: dispatchItemList.map((item) => item.file.id),
    };
}
