import { z } from "zod";

import { driver } from "#app/infrastructure/database/neo4j.js";
import type { PrismaTypes } from "#app/infrastructure/database/prisma.js";
import { enqueueBatch } from "#app/infrastructure/search-sync/repository/search-sync-outbox-repository.js";
import { serializeWorkflowSnapshot } from "#app/workflow/state.js";

import {
    IMPORT_OPERATION_PROGRESS_TYPE,
    type PublicationResult,
    progressSchema,
    publicationResultSchema,
} from "./execution.schema.js";
import {
    executionMachine,
    IMPORT_EXECUTION_WORKFLOW_TYPE,
} from "./workflow/execution.machine.js";

export type GraphReceiptMap = Map<string, PublicationResult>;

const graphReceiptQuery = `
    MATCH (op:DomainOperation)
    WHERE op.operationId IN $operationIdList
        AND op.kind = 'UPLOAD_PUBLISH'
        AND op.result IS NOT NULL
    RETURN
        op.operationId AS operationId,
        op.result AS result
`;

export async function getGraphReceiptMap(
    operationIdList: string[],
): Promise<GraphReceiptMap> {
    const graphReceiptMap: GraphReceiptMap = new Map();

    if (!operationIdList.length) {
        return graphReceiptMap;
    }

    const { records } = await driver.executeQuery(
        graphReceiptQuery,
        { operationIdList },
        { database: "neo4j" },
    );

    for (const record of records) {
        const operationId = z.uuid().parse(record.get("operationId"));

        const rawResult = record.get("result");

        const result = publicationResultSchema.parse(
            typeof rawResult === "string" ? JSON.parse(rawResult) : rawResult,
        );

        if (result.operationId === operationId) {
            graphReceiptMap.set(operationId, result);
        }
    }

    return graphReceiptMap;
}

export async function reconcileGraphReceipts(
    tx: PrismaTypes.TransactionClient,
    executionId: string,
    graphReceiptMap: GraphReceiptMap,
) {
    if (!graphReceiptMap.size) {
        return;
    }

    const operationIdList = [...graphReceiptMap.keys()];

    const progressRowList = await tx.workflowState.findMany({
        where: {
            id: { in: operationIdList },
            correlationId: executionId,
            workflowType: IMPORT_OPERATION_PROGRESS_TYPE,
        },
    });

    const finishedAt = new Date();

    for (const progressRow of progressRowList) {
        const result = graphReceiptMap.get(progressRow.id);

        if (!result || progressRow.status === "SUCCEEDED") {
            continue;
        }

        // A graph receipt can outlive the original
        // finish transaction.
        await enqueueBatch(
            tx,
            result.archiveIdList.map((entityId) => ({
                entityId,
                entityType: "ARCHIVE",
                operation: "UPSERT",
            })),
        );

        const progress = progressSchema.parse(progressRow.data);

        await tx.workflowState.update({
            where: {
                id: progressRow.id,
            },
            data: {
                status: "SUCCEEDED",
                data: {
                    ...progress,
                    result,
                    error: null,
                    processingId: null,
                    finishedAt: finishedAt.toISOString(),
                },
            },
        });
    }
}

export async function completeGraphReceiptWorkflow(
    tx: PrismaTypes.TransactionClient,
    executionId: string,
    workflowId: string,
    operationId: string,
) {
    // Receipt reconciliation bypasses IMPORT_GRAPH_FINISH.
    // Close the original actor so a late result cannot
    // dispatch it again.
    const snapshot = executionMachine.resolveState({
        value: "SUCCEEDED",
        context: {
            nextIntent: null,
            error: null,
            publication: {
                executionId,
                operationId,
            },
        },
    });

    await tx.workflowState.updateMany({
        where: {
            id: workflowId,
            workflowType: IMPORT_EXECUTION_WORKFLOW_TYPE,
        },
        data: {
            status: "SUCCEEDED",
            lastError: null,
            snapshot: z
                .record(z.string(), z.json())
                .parse(serializeWorkflowSnapshot(snapshot)),
        },
    });
}
