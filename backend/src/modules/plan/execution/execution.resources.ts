import { z } from "zod";

import type { PrismaTypes } from "#app/infrastructure/database/prisma.js";
import {
    type ProtectionOwner,
    requireReadyFiles,
    stagingProtection,
} from "#app/modules/staging/index.js";

import type { CompiledImportPlan } from "../plan.compiled.schema.js";

export const executionResourceType = "IMPORT_EXECUTION_RESOURCE";

type ProtectedResourceType = "FILE" | "RESOURCE_MANIFEST" | "ENTITY_STATE";

type ProtectedResource = {
    type: ProtectedResourceType;
    id: string;
};

const protectedResource = z.object({
    type: z.enum(["FILE", "RESOURCE_MANIFEST", "ENTITY_STATE"]),
    resourceId: z.uuid(),
});

async function loadProtectionKeys(
    tx: PrismaTypes.TransactionClient,
    executionId: string,
) {
    const resourceList = await tx.workflowState.findMany({
        where: {
            correlationId: executionId,
            workflowType: executionResourceType,
            status: "PROTECTED",
        },
        select: { data: true },
    });

    return new Set(
        resourceList.map(({ data }) => {
            const resource = protectedResource.parse(data);

            return `${resource.type}/${resource.resourceId}`;
        }),
    );
}

function executionOwner(
    sessionId: string,
    executionId: string,
): ProtectionOwner {
    return { sessionId, ownerType: "EXECUTION", ownerId: executionId };
}

export async function lockExecutionStaging(
    tx: PrismaTypes.TransactionClient,
    executionId: string,
) {
    const { sessionId } = await tx.importExecution.findUniqueOrThrow({
        where: { id: executionId },
        select: { sessionId: true },
    });

    await stagingProtection.lockOwner(
        tx,
        executionOwner(sessionId, executionId),
    );
}

function collectExecutionResources(
    executionId: string,
    plan: CompiledImportPlan,
) {
    const resourceMap = new Map<string, ProtectedResource>();

    const add = (type: ProtectedResourceType, id: string) =>
        resourceMap.set(`${type}/${id}`, { type, id });

    const targetSet = new Set<string | null>([null]);

    for (const operation of plan.operationList) {
        const { input } = operation;

        for (const condition of operation.preconditions) {
            if (condition.type === "STAGING_ITEM_READY") {
                targetSet.add(condition.stagingItemId);
            }

            if (condition.type === "FILE_AVAILABLE") {
                add("FILE", condition.fileId);
            }
        }

        if ("entries" in input) {
            for (const entry of input.entries) {
                add("FILE", entry.fileId);
            }
        }

        switch (input.type) {
            case "FILE_CREATE":
            case "FILE_REUSE":
            case "FILE_RESTORE":
                add("FILE", input.fileId);

                for (const source of input.sourceList) {
                    targetSet.add(source.stagingItemId);

                    if (source.origin === "EXTRACTION") {
                        targetSet.add(source.sourceItemId);
                    }
                }
                break;
            case "MANIFEST_CREATE":
            case "MANIFEST_REUSE":
                add("RESOURCE_MANIFEST", input.manifestId);
                break;
            case "MANIFEST_PATCH":
                add("RESOURCE_MANIFEST", input.baseManifestId);
                add("RESOURCE_MANIFEST", input.manifestId);
                break;
            case "ENTITY_STATE_PREPARE":
                add("ENTITY_STATE", input.stateId);
                break;
            case "GRAPH_PUBLISH":
                for (const definition of input.definitions) {
                    add("ENTITY_STATE", definition.stateId);

                    if (definition.type === "FILE_CONTAINER") {
                        add("FILE", definition.content.fileId);

                        if (definition.content.resource) {
                            add(
                                "RESOURCE_MANIFEST",
                                definition.content.resource.manifestId,
                            );
                        }
                    }
                }

                for (const update of input.contentUpdates) {
                    add("FILE", update.content.fileId);

                    if (update.content.resource) {
                        add(
                            "RESOURCE_MANIFEST",
                            update.content.resource.manifestId,
                        );
                    }
                }
                break;
        }
    }

    const resourceList = [...resourceMap.values()].map((resource) => ({
        correlationId: executionId,
        workflowType: executionResourceType,
        status: "PROTECTED",
        data: {
            executionId,
            type: resource.type,
            resourceId: resource.id,
        },
    }));

    return { resourceList, targetList: [...targetSet] };
}

export async function protectExecutionResources(
    tx: PrismaTypes.TransactionClient,
    executionId: string,
    plan: CompiledImportPlan,
) {
    const { resourceList, targetList } = collectExecutionResources(
        executionId,
        plan,
    );

    await stagingProtection.acquire(
        tx,
        executionOwner(plan.sessionId, executionId),
        targetList,
    );

    await requireReadyFiles(
        tx,
        plan.sessionId,
        targetList.filter((id) => id !== null),
    );

    const protectedSet = await loadProtectionKeys(tx, executionId);

    const missingList = resourceList.filter(
        ({ data }) => !protectedSet.has(`${data.type}/${data.resourceId}`),
    );

    if (missingList.length) {
        await tx.workflowState.createMany({ data: missingList });
    }
}

export async function releaseExecutionResources(
    tx: PrismaTypes.TransactionClient,
    executionId: string,
    sessionId: string,
) {
    await stagingProtection.releaseOwner(
        tx,
        executionOwner(sessionId, executionId),
    );

    await tx.workflowState.deleteMany({
        where: {
            correlationId: executionId,
            workflowType: executionResourceType,
            status: "PROTECTED",
        },
    });
}

export async function requireExecutionResources(
    tx: PrismaTypes.TransactionClient,
    executionId: string,
    plan: CompiledImportPlan,
) {
    const { resourceList, targetList } = collectExecutionResources(
        executionId,
        plan,
    );

    await stagingProtection.requireTargets(
        tx,
        executionOwner(plan.sessionId, executionId),
        targetList,
    );

    const protectedSet = await loadProtectionKeys(tx, executionId);

    if (
        resourceList.some(
            ({ data }) => !protectedSet.has(`${data.type}/${data.resourceId}`),
        )
    ) {
        throw new Error("EXECUTION_RESOURCE_PROTECTION_MISSING");
    }
}

// The compiler schedules every file operation before manifests and archive publication.
export async function requireSavedFiles(
    tx: PrismaTypes.TransactionClient,
    executionId: string,
    plan: CompiledImportPlan,
) {
    const resultList = await tx.importExecutionFile.findMany({
        where: {
            executionId,
            sessionId: plan.sessionId,
        },
        select: {
            stagingItemId: true,
            operationId: true,
            fileId: true,
        },
    });

    const resultMap = new Map(
        resultList.map((row) => [row.stagingItemId, row]),
    );

    for (const { operationId, input } of plan.operationList) {
        if (!("sourceList" in input)) {
            continue;
        }

        for (const source of input.sourceList) {
            const saved = resultMap.get(source.stagingItemId);

            if (
                saved?.operationId !== operationId ||
                saved.fileId !== input.fileId
            ) {
                throw new Error("IMPORT_FILE_BINDING_MISSING");
            }

            resultMap.delete(source.stagingItemId);
        }
    }

    if (resultMap.size) {
        throw new Error("IMPORT_FILE_BINDING_CONFLICT");
    }
}
