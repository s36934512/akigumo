import { z } from "zod";

import type { PrismaTypes } from "#app/infrastructure/database/prisma.js";
import {
    type ProtectionOwner,
    requireReadyFiles,
    stagingProtection,
} from "#app/modules/staging/index.js";

import type { CompiledImportPlan } from "../plan.compiled.schema.js";

export const IMPORT_EXECUTION_RESOURCE = "IMPORT_EXECUTION_RESOURCE";

const protectedResourceTypeSchema = z.enum([
    "FILE",
    "RESOURCE_MANIFEST",
    "ENTITY_STATE",
]);

const protectedResourceSchema = z.object({
    type: protectedResourceTypeSchema,
    resourceId: z.uuid(),
});

type ProtectedResourceType = z.infer<typeof protectedResourceTypeSchema>;
type ProtectedResource = z.infer<typeof protectedResourceSchema>;

function getResourceKey(resource: ProtectedResource) {
    return `${resource.type}/${resource.resourceId}`;
}

function getExecutionOwner(
    sessionId: string,
    executionId: string,
): ProtectionOwner {
    return {
        sessionId,
        ownerType: "EXECUTION",
        ownerId: executionId,
    };
}

async function getProtectionKeySet(
    tx: PrismaTypes.TransactionClient,
    executionId: string,
) {
    const resourceList = await tx.workflowState.findMany({
        where: {
            correlationId: executionId,
            workflowType: IMPORT_EXECUTION_RESOURCE,
            status: "PROTECTED",
        },
        select: {
            data: true,
        },
    });

    return new Set(
        resourceList.map(({ data }) =>
            getResourceKey(protectedResourceSchema.parse(data)),
        ),
    );
}

function collectExecutionResources(plan: CompiledImportPlan) {
    const resourceMap = new Map<string, ProtectedResource>();
    const targetSet = new Set<string | null>([null]);

    const addResource = (type: ProtectedResourceType, resourceId: string) => {
        const resource = { type, resourceId };

        resourceMap.set(getResourceKey(resource), resource);
    };

    for (const operation of plan.operationList) {
        const { input } = operation;

        for (const condition of operation.preconditions) {
            if (condition.type === "STAGING_ITEM_READY") {
                targetSet.add(condition.stagingItemId);
            }

            if (condition.type === "FILE_AVAILABLE") {
                addResource("FILE", condition.fileId);
            }
        }

        if ("entries" in input) {
            for (const entry of input.entries) {
                addResource("FILE", entry.fileId);
            }
        }

        switch (input.type) {
            case "FILE_CREATE":
            case "FILE_REUSE":
            case "FILE_RESTORE":
                addResource("FILE", input.fileId);

                for (const source of input.sourceList) {
                    targetSet.add(source.stagingItemId);

                    if (source.origin === "EXTRACTION") {
                        targetSet.add(source.sourceItemId);
                    }
                }

                break;

            case "MANIFEST_CREATE":
            case "MANIFEST_REUSE":
                addResource("RESOURCE_MANIFEST", input.manifestId);

                break;

            case "MANIFEST_PATCH":
                addResource("RESOURCE_MANIFEST", input.baseManifestId);

                addResource("RESOURCE_MANIFEST", input.manifestId);

                break;

            case "ENTITY_STATE_PREPARE":
                addResource("ENTITY_STATE", input.stateId);

                break;

            case "GRAPH_PUBLISH":
                for (const definition of input.definitions) {
                    addResource("ENTITY_STATE", definition.stateId);

                    if (definition.type === "FILE_CONTAINER") {
                        addResource("FILE", definition.content.fileId);

                        if (definition.content.resource) {
                            addResource(
                                "RESOURCE_MANIFEST",
                                definition.content.resource.manifestId,
                            );
                        }
                    }
                }

                for (const update of input.contentUpdates) {
                    addResource("FILE", update.content.fileId);

                    if (update.content.resource) {
                        addResource(
                            "RESOURCE_MANIFEST",
                            update.content.resource.manifestId,
                        );
                    }
                }

                break;
        }
    }

    return {
        resourceList: [...resourceMap.values()],
        targetList: [...targetSet],
    };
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
        getExecutionOwner(sessionId, executionId),
    );
}

export async function protectExecutionResources(
    tx: PrismaTypes.TransactionClient,
    executionId: string,
    plan: CompiledImportPlan,
) {
    const { resourceList, targetList } = collectExecutionResources(plan);

    await stagingProtection.acquire(
        tx,
        getExecutionOwner(plan.sessionId, executionId),
        targetList,
    );

    await requireReadyFiles(
        tx,
        plan.sessionId,
        targetList.filter((id) => id !== null),
    );

    const protectedKeySet = await getProtectionKeySet(tx, executionId);

    const missingResourceList = resourceList.filter(
        (resource) => !protectedKeySet.has(getResourceKey(resource)),
    );

    if (missingResourceList.length) {
        await tx.workflowState.createMany({
            data: missingResourceList.map((resource) => ({
                correlationId: executionId,
                workflowType: IMPORT_EXECUTION_RESOURCE,
                status: "PROTECTED",
                data: {
                    executionId,
                    ...resource,
                },
            })),
        });
    }
}

export async function requireExecutionResources(
    tx: PrismaTypes.TransactionClient,
    executionId: string,
    plan: CompiledImportPlan,
) {
    const { resourceList, targetList } = collectExecutionResources(plan);

    await stagingProtection.requireTargets(
        tx,
        getExecutionOwner(plan.sessionId, executionId),
        targetList,
    );

    const protectedKeySet = await getProtectionKeySet(tx, executionId);

    if (
        resourceList.some(
            (resource) => !protectedKeySet.has(getResourceKey(resource)),
        )
    ) {
        throw new Error("EXECUTION_RESOURCE_PROTECTION_MISSING");
    }
}

export async function releaseExecutionResources(
    tx: PrismaTypes.TransactionClient,
    executionId: string,
    sessionId: string,
) {
    await stagingProtection.releaseOwner(
        tx,
        getExecutionOwner(sessionId, executionId),
    );

    await tx.workflowState.deleteMany({
        where: {
            correlationId: executionId,
            workflowType: IMPORT_EXECUTION_RESOURCE,
            status: "PROTECTED",
        },
    });
}

// The compiler schedules every file operation before manifests
// and archive publication.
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
