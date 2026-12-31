import { v7 } from "uuid";
import { z } from "zod";

import {
    type PrismaTypes,
    prisma,
} from "#app/infrastructure/database/prisma.js";
import { getFileOrigins } from "#app/modules/staging/index.js";

import {
    type CompiledImportPlan,
    CompiledImportPlanSchema,
    type CompiledManifestChange,
    type CompiledOperation,
    CompiledOperationSchema,
    type OperationInput,
} from "./plan.compiled.schema.js";
import { compilePublications } from "./plan.compiler-graph.js";
import {
    type ConfirmedImportPlanPayload,
    ConfirmedImportPlanPayloadSchema,
    type Content,
    type FileRef,
    type ImportPlanPrecondition,
} from "./plan.payload.schema.js";

function requireBinding<T>(
    map: Map<string, T>,
    key: string,
    namespace: string,
) {
    const binding = map.get(key);

    if (binding === undefined) {
        throw new Error(`Missing ${namespace}: ${key}`);
    }

    return binding;
}

function allocateBindings<T extends { ref: string }>(
    itemList: T[],
    getId: (item: T) => string,
) {
    const bindingMap = new Map<string, { id: string; operationId: string }>();

    for (const item of itemList) {
        if (bindingMap.has(item.ref)) {
            throw new Error(`Duplicate plan ref: ${item.ref}`);
        }

        bindingMap.set(item.ref, { id: getId(item), operationId: v7() });
    }

    return bindingMap;
}

function listBindings(map: Map<string, { id: string }>) {
    return [...map].map(([ref, { id }]) => ({ ref, id }));
}

function orderFileOperations(operationList: CompiledOperation[]) {
    const dependentMap = new Map<string, CompiledOperation[]>();
    const countMap = new Map<string, number>();
    const orderedList: CompiledOperation[] = [];

    for (const operation of operationList) {
        countMap.set(operation.operationId, operation.dependencyIdList.length);

        if (!operation.dependencyIdList.length) {
            orderedList.push(operation);
        }

        for (const id of operation.dependencyIdList) {
            const dependentList = dependentMap.get(id) ?? [];
            dependentList.push(operation);
            dependentMap.set(id, dependentList);
        }
    }

    for (const { operationId } of orderedList) {
        for (const dependent of dependentMap.get(operationId) ?? []) {
            const remaining =
                requireBinding(
                    countMap,
                    dependent.operationId,
                    "file operation",
                ) - 1;
            countMap.set(dependent.operationId, remaining);

            if (!remaining) {
                orderedList.push(dependent);
            }
        }
    }

    if (orderedList.length !== operationList.length) {
        throw new Error("Cyclic file output dependencies");
    }

    return orderedList;
}

function compileOperation(
    operationId: string,
    input: OperationInput,
    dependencyIdList: string[],
    preconditions: ImportPlanPrecondition[],
) {
    return CompiledOperationSchema.parse({
        operationId,
        type: input.type,
        input,
        dependencyIdList,
        preconditions,
    });
}

// Call once when creating an execution. Retries must load the serialized result.
export async function compileImportPlan(
    sessionId: string,
    confirmed: ConfirmedImportPlanPayload,
    db: PrismaTypes.TransactionClient = prisma,
): Promise<CompiledImportPlan> {
    const normalizedSessionId = z.uuid().toLowerCase().parse(sessionId);
    const payload = ConfirmedImportPlanPayloadSchema.parse(confirmed);
    const { filePlan, resourcePlan, archivePlan, preconditions } = payload;
    const fileMap = allocateBindings(filePlan, (item) =>
        item.type === "CREATE" ? v7() : item.fileId,
    );
    const manifestMap = allocateBindings(resourcePlan, (item) =>
        item.type === "REUSE" ? item.manifestId : v7(),
    );
    const archiveMap = allocateBindings(archivePlan.definitions, () => v7());
    const stateMap = new Map<string, string>();
    const ownerMap = new Map<string, string>();

    for (const { ref, stagingItemIdList } of filePlan) {
        for (const id of stagingItemIdList) {
            if (ownerMap.has(id)) {
                throw new Error(`Duplicate StagingItem decision: ${id}`);
            }

            ownerMap.set(id, ref);
        }
    }

    const manifestIdSet = new Set<string>();

    for (const item of resourcePlan) {
        if (item.type === "REUSE") {
            manifestIdSet.add(item.manifestId);
        }

        if (item.type === "PATCH") {
            manifestIdSet.add(item.baseManifestId);
        }
    }

    const [itemList, manifestList] = await Promise.all([
        ownerMap.size
            ? getFileOrigins(db, normalizedSessionId, [...ownerMap.keys()])
            : [],
        manifestIdSet.size
            ? db.resourceManifest.findMany({
                  where: {
                      id: { in: [...manifestIdSet] },
                  },
                  select: {
                      id: true,
                      entries: {
                          select: {
                              path: true,
                              fileId: true,
                          },
                          orderBy: { path: "asc" },
                      },
                  },
              })
            : [],
    ]);
    const sourceMap = new Map(itemList.map((item) => [item.id, item]));
    const snapshotMap = new Map(
        manifestList.map((item) => [item.id, item.entries]),
    );
    const readyMap = new Map<string, ImportPlanPrecondition>();
    const availableMap = new Map<string, ImportPlanPrecondition>();
    const graphConditionList: ImportPlanPrecondition[] = [];

    for (const condition of preconditions) {
        if (condition.type === "STAGING_ITEM_READY") {
            readyMap.set(condition.stagingItemId, condition);
        } else if (condition.type === "FILE_AVAILABLE") {
            availableMap.set(condition.fileId, condition);
        } else {
            graphConditionList.push(condition);
        }
    }

    function resolveFile(ref: FileRef) {
        return ref.type === "EXISTING"
            ? ref.fileId
            : requireBinding(fileMap, ref.ref, "File").id;
    }

    const fileOperationList = filePlan.map((item) => {
        const { id: fileId, operationId } = requireBinding(
            fileMap,
            item.ref,
            "File",
        );
        const dependencySet = new Set<string>();
        const conditionList = item.stagingItemIdList.map((id) =>
            requireBinding(readyMap, id, "STAGING_ITEM_READY"),
        );

        if (item.type === "REUSE") {
            conditionList.push(
                requireBinding(availableMap, fileId, "FILE_AVAILABLE"),
            );
        }

        const sourceList = item.stagingItemIdList.map((stagingItemId) => {
            const { derivation, origin } = requireBinding(
                sourceMap,
                stagingItemId,
                "StagingItem",
            );

            if (origin === "UPLOAD" && !derivation) {
                return { origin, stagingItemId };
            }

            if (origin !== "EXTRACTION" || !derivation) {
                throw new Error(`Invalid source: ${stagingItemId}`);
            }

            const { sourceItemId } = derivation;
            const source = requireBinding(
                fileMap,
                requireBinding(ownerMap, sourceItemId, "source decision"),
                "File",
            );
            dependencySet.add(source.operationId);

            return {
                origin,
                stagingItemId,
                sourceItemId,
                sourceFileId: source.id,
            };
        });

        const type =
            item.type === "CREATE"
                ? "FILE_CREATE"
                : item.type === "REUSE"
                  ? "FILE_REUSE"
                  : "FILE_RESTORE";

        return compileOperation(
            operationId,
            { type, fileId, sourceList },
            [...dependencySet],
            conditionList,
        );
    });

    const operationList = orderFileOperations(fileOperationList);

    for (const item of resourcePlan) {
        const { id: manifestId, operationId } = requireBinding(
            manifestMap,
            item.ref,
            "Manifest",
        );
        const dependencySet = new Set<string>();
        const entryMap = new Map<string, string>();

        if (item.type !== "CREATE") {
            const baseId =
                item.type === "PATCH" ? item.baseManifestId : item.manifestId;

            for (const entry of requireBinding(
                snapshotMap,
                baseId,
                "ResourceManifest",
            )) {
                entryMap.set(entry.path, entry.fileId);
            }
        }

        const resolvedChangeList: CompiledManifestChange[] = [];
        const changedPathSet = new Set<string>();
        const changeList =
            item.type === "CREATE"
                ? item.entries
                : item.type === "PATCH"
                  ? item.changes
                  : [];

        for (const change of changeList) {
            if (changedPathSet.has(change.path)) {
                throw new Error("DUPLICATE_RESOURCE_PATH");
            }

            changedPathSet.add(change.path);

            if ("fileRef" in change) {
                const fileId = resolveFile(change.fileRef);

                entryMap.set(change.path, fileId);

                if (item.type === "PATCH") {
                    resolvedChangeList.push({
                        type: "SET",
                        path: change.path,
                        fileId,
                    });
                }

                if (change.fileRef.type === "PLANNED") {
                    dependencySet.add(
                        requireBinding(fileMap, change.fileRef.ref, "File")
                            .operationId,
                    );
                }
            } else {
                if (!entryMap.delete(change.path)) {
                    throw new Error(`Missing PATCH path: ${change.path}`);
                }

                resolvedChangeList.push(change);
            }
        }

        const entries = [...entryMap].map(([path, fileId]) => ({
            path,
            fileId,
        }));

        const conditionList: ImportPlanPrecondition[] = [];

        for (const fileId of new Set(entryMap.values())) {
            const condition = availableMap.get(fileId);

            if (condition) {
                conditionList.push(condition);
            }
        }

        const input: OperationInput =
            item.type === "PATCH"
                ? {
                      type: "MANIFEST_PATCH",
                      manifestId,
                      entries,
                      baseManifestId: item.baseManifestId,
                      changes: resolvedChangeList,
                  }
                : {
                      type:
                          item.type === "CREATE"
                              ? "MANIFEST_CREATE"
                              : "MANIFEST_REUSE",
                      manifestId,
                      entries,
                  };
        operationList.push(
            compileOperation(
                operationId,
                input,
                [...dependencySet],
                conditionList,
            ),
        );
    }

    for (const {
        ref,
        name,
        description,
        metadata,
    } of archivePlan.definitions) {
        const { id: archiveId, operationId } = requireBinding(
            archiveMap,
            ref,
            "Archive",
        );
        const stateId = v7();
        stateMap.set(ref, stateId);
        operationList.push(
            compileOperation(
                operationId,
                {
                    type: "ENTITY_STATE_PREPARE",
                    archiveId,
                    stateId,
                    name,
                    ...(description === undefined ? {} : { description }),
                    ...(metadata === undefined ? {} : { metadata }),
                },
                [],
                [],
            ),
        );
    }

    function resolveContent({ fileRef, resource }: Content) {
        const fileId = resolveFile(fileRef);

        if (!resource) {
            return { fileId };
        }

        const manifestId = requireBinding(
            manifestMap,
            resource.manifestRef,
            "Manifest",
        ).id;

        return { fileId, resource: { manifestId, path: resource.path } };
    }

    const publicationList = compilePublications(
        archivePlan,
        resolveContent,
        (ref) => ({
            id: requireBinding(archiveMap, ref, "Archive").id,
            stateId: requireBinding(stateMap, ref, "EntityState"),
        }),
    );

    for (const [index, publication] of publicationList.entries()) {
        const { operationId, input, dependencyIdList } = publication;
        const structural = index === publicationList.length - 1;
        const [update] = input.contentUpdates;
        const conditionList = graphConditionList.filter((condition) => {
            switch (condition.type) {
                case "EXPECTED_CONTENT_VERSION":
                    return (
                        update?.archiveId === condition.archiveId &&
                        !update.previousPublishOperationId
                    );
                case "ARCHIVE_EXISTS":
                    return (
                        structural || condition.archiveId === update?.archiveId
                    );
                case "EXPECTED_CONTAINMENT":
                    return (
                        structural ||
                        condition.childArchiveId === update?.archiveId
                    );
                case "EXPECTED_CHILDREN":
                    return structural;
                default:
                    return false;
            }
        });

        const fileIdSet = new Set<string>();

        for (const definition of input.definitions) {
            if (definition.type === "FILE_CONTAINER") {
                fileIdSet.add(definition.content.fileId);
            }
        }

        if (update) {
            fileIdSet.add(update.content.fileId);
        }

        for (const fileId of fileIdSet) {
            const condition = availableMap.get(fileId);
            if (condition) {
                conditionList.push(condition);
            }
        }

        const publishDependencyIdList =
            index === 0
                ? operationList.map((op) => op.operationId)
                : dependencyIdList;
        operationList.push(
            compileOperation(
                operationId,
                input,
                publishDependencyIdList,
                conditionList,
            ),
        );
    }

    return CompiledImportPlanSchema.parse({
        sessionId: normalizedSessionId,
        target: payload.target,
        confirmedAtRevision: payload.confirmedAtRevision,
        fileBindingList: listBindings(fileMap),
        manifestBindingList: listBindings(manifestMap),
        archiveBindingList: listBindings(archiveMap),
        operationList,
    });
}
