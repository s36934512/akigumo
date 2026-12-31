import { z } from "zod";

import { EntityStateInputSchema } from "#app/shared/entity-state.js";

import {
    ImportPlanPreconditionSchema,
    ImportPlanTargetSchema,
    PlacementSchema,
} from "./plan.payload.schema.js";

const id = z.uuid();
const entry = z.strictObject({ path: z.string(), fileId: id });
const manifestChange = z.discriminatedUnion("type", [
    entry.extend({ type: z.literal("SET") }),
    z.strictObject({ type: z.literal("REMOVE"), path: z.string() }),
]);
const content = z.strictObject({
    fileId: id,
    resource: z.strictObject({ manifestId: id, path: z.string() }).optional(),
});
const archive = z.strictObject({
    archiveId: id,
    stateId: id,
    name: z.string(),
});
const definition = z.discriminatedUnion("type", [
    archive.extend({ type: z.literal("ARCHIVE") }),
    archive.extend({ type: z.literal("FILE_CONTAINER"), content }),
]);
const parentId = z.union([id, z.literal("ROOT")]);
const child = z.strictObject({ archiveId: id, placementId: id });
const group = z.strictObject({ parentId, childList: child.array() });
const replacement = z.discriminatedUnion("type", [
    group.extend({ type: z.literal("SINGLE"), targetArchiveId: id }),
    group.extend({ type: z.literal("ALL") }),
]);
const graphInput = {
    definitions: definition.array(),
    placements: group.extend({ placement: PlacementSchema }).array(),
    replacements: replacement.array(),
    detachments: z
        .strictObject({ parentId, childArchiveIdList: id.array() })
        .array(),
    contentUpdates: z.array(
        z.strictObject({
            archiveId: id,
            content,
            previousPublishOperationId: id.nullable(),
        }),
    ),
};
const fileInput = {
    fileId: id,
    sourceList: z
        .array(
            z.discriminatedUnion("origin", [
                z.strictObject({
                    origin: z.literal("UPLOAD"),
                    stagingItemId: id,
                }),
                z.strictObject({
                    origin: z.literal("EXTRACTION"),
                    stagingItemId: id,
                    sourceItemId: id,
                    sourceFileId: id,
                }),
            ]),
        )
        .min(1),
};
const manifestInput = { manifestId: id, entries: entry.array() };

function operationSchema<T extends string, S extends z.ZodRawShape>(
    name: T,
    fields: S,
) {
    const type = z.literal(name);
    return z.strictObject({
        operationId: id,
        type,
        dependencyIdList: id.array(),
        preconditions: ImportPlanPreconditionSchema.array(),
        input: z.strictObject({ ...fields, type }),
    });
}

export const CompiledOperationSchema = z.discriminatedUnion("type", [
    operationSchema("FILE_CREATE", fileInput),
    operationSchema("FILE_REUSE", fileInput),
    operationSchema("FILE_RESTORE", fileInput),
    operationSchema("MANIFEST_CREATE", manifestInput),
    operationSchema("MANIFEST_REUSE", manifestInput),
    operationSchema("MANIFEST_PATCH", {
        ...manifestInput,
        baseManifestId: id,
        changes: manifestChange.array().min(1),
    }),
    operationSchema("ENTITY_STATE_PREPARE", {
        archiveId: id,
        stateId: id,
        ...EntityStateInputSchema.shape,
    }),
    operationSchema("GRAPH_PUBLISH", graphInput),
]);

const binding = z.strictObject({ ref: z.string(), id });
export const CompiledImportPlanSchema = z.strictObject({
    sessionId: id,
    target: ImportPlanTargetSchema,
    confirmedAtRevision: z.string().regex(/^\d+$/),
    fileBindingList: binding.array(),
    manifestBindingList: binding.array(),
    archiveBindingList: binding.array(),
    operationList: CompiledOperationSchema.array(),
});

export type CompiledManifestChange = z.infer<typeof manifestChange>;
export type CompiledImportPlan = z.infer<typeof CompiledImportPlanSchema>;
export type CompiledOperation = z.infer<typeof CompiledOperationSchema>;
export type OperationInput = CompiledOperation["input"];
export type GraphPublishInput = Extract<
    OperationInput,
    { type: "GRAPH_PUBLISH" }
>;
