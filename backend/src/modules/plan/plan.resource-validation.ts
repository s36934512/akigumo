import { prisma } from "#app/infrastructure/database/prisma.js";

import type {
    Content,
    FileRef,
    ImportPlanPayload,
} from "./plan.payload.schema.js";
import {
    findResourcePathConflict,
    isResourcePath,
} from "./plan.resource-path.js";
import type { ValidationContext } from "./plan.validation-context.js";

export async function validateResourceReferences(
    payload: ImportPlanPayload,
    ctx: ValidationContext,
) {
    const requiredFileMap = new Map<string, string>();
    const outputMap = new Map<string, string>();

    for (const [index, item] of payload.filePlan.entries()) {
        if (outputMap.has(item.ref)) {
            ctx.report("DUPLICATE_REF", `filePlan[${index}].ref`, item.ref);
        }

        outputMap.set(
            item.ref,
            item.type === "CREATE" ? "new:" + item.ref : item.fileId,
        );
    }

    function resolveFile(ref: FileRef, path: string) {
        if (ref.type === "EXISTING") {
            requiredFileMap.set(ref.fileId, path);

            return ref.fileId;
        }

        const output = outputMap.get(ref.ref);

        if (!output) {
            ctx.report("MISSING_FILE_PLAN", path, ref.ref);
        }

        return output;
    }

    const manifestIdSet = new Set<string>();

    for (const item of payload.resourcePlan) {
        if (item.type === "REUSE") {
            manifestIdSet.add(item.manifestId);
        }

        if (item.type === "PATCH") {
            manifestIdSet.add(item.baseManifestId);
        }
    }

    const manifestList = await prisma.resourceManifest.findMany({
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
            },
        },
    });

    const manifestMap = new Map(
        manifestList.map((manifest) => [manifest.id, manifest.entries]),
    );

    const snapshotMap = new Map<string, Map<string, string>>();

    for (const [index, item] of payload.resourcePlan.entries()) {
        const path = `resourcePlan[${index}]`;

        if (snapshotMap.has(item.ref)) {
            ctx.report("DUPLICATE_REF", `${path}.ref`, item.ref);
        }

        const entryMap = new Map<string, string>();
        snapshotMap.set(item.ref, entryMap);

        if (item.type !== "CREATE") {
            const id =
                item.type === "PATCH" ? item.baseManifestId : item.manifestId;
            const entryList = manifestMap.get(id);

            if (!entryList) {
                ctx.report("MANIFEST_NOT_FOUND", path, id);
            }

            for (const entry of entryList ?? []) {
                if (!isResourcePath(entry.path)) {
                    ctx.report("INVALID_RESOURCE_PATH", path, id, entry.path);
                }

                entryMap.set(entry.path, entry.fileId);
            }
        }

        const changedSet = new Set<string>();
        const entryList =
            item.type === "CREATE"
                ? item.entries
                : item.type === "PATCH"
                  ? item.changes
                  : [];

        for (const [offset, entry] of entryList.entries()) {
            const field =
                path +
                (item.type === "PATCH" ? ".changes" : ".entries") +
                `[${offset}]`;

            if (!isResourcePath(entry.path)) {
                ctx.report(
                    "INVALID_RESOURCE_PATH",
                    `${field}.path`,
                    entry.path,
                );
            }

            if (changedSet.has(entry.path)) {
                ctx.report(
                    "DUPLICATE_RESOURCE_PATH",
                    `${field}.path`,
                    entry.path,
                );
            }

            changedSet.add(entry.path);

            if ("fileRef" in entry) {
                const output = resolveFile(entry.fileRef, `${field}.fileRef`);

                if (output) {
                    entryMap.set(entry.path, output);
                }
            } else if (!entryMap.delete(entry.path)) {
                ctx.report("RESOURCE_NOT_FOUND", `${field}.path`, entry.path);
            }
        }

        const conflict = findResourcePathConflict(entryMap);

        if (conflict) {
            ctx.report(
                "RESOURCE_PATH_CONFLICT",
                path,
                conflict.ancestor,
                conflict.path,
            );
        }

        for (const [resourcePath, fileId] of entryMap) {
            if (!fileId.startsWith("new:") && !changedSet.has(resourcePath)) {
                requiredFileMap.set(fileId, path);
            }
        }
    }

    function validateContent(content: Content, path: string) {
        const output = resolveFile(content.fileRef, `${path}.fileRef`);

        if (!content.resource) {
            return;
        }

        const { manifestRef, path: resourcePath } = content.resource;
        const snapshot = snapshotMap.get(manifestRef);

        if (!snapshot) {
            ctx.report(
                "MISSING_RESOURCE_PLAN",
                `${path}.resource.manifestRef`,
                manifestRef,
            );
        } else if (
            !isResourcePath(resourcePath) ||
            !snapshot.has(resourcePath)
        ) {
            ctx.report(
                "INVALID_RESOURCE_PATH",
                `${path}.resource.path`,
                manifestRef,
                resourcePath,
            );
        } else if (snapshot.get(resourcePath) !== output) {
            ctx.report(
                "RESOURCE_FILE_MISMATCH",
                `${path}.resource`,
                manifestRef,
                resourcePath,
            );
        }
    }

    payload.archivePlan.definitions.forEach((definition, index) => {
        if (definition.type === "FILE_CONTAINER") {
            validateContent(
                definition.content,
                `archivePlan.definitions[${index}].content`,
            );
        }
    });

    payload.archivePlan.contentUpdates.forEach((update, index) => {
        update.versionList.forEach((content, offset) => {
            validateContent(
                content,
                `archivePlan.contentUpdates[${index}].versionList[${offset}]`,
            );
        });
    });

    return requiredFileMap;
}
