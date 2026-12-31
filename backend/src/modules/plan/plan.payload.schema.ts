import { z } from "zod";

import { EntityStateInputSchema } from "#app/shared/entity-state.js";

const IdSchema = z.uuid().toLowerCase();
const PlanRefSchema = z.string().regex(/\S/);
const RevisionSchema = z.string().regex(/^\d+$/);
const ResourcePathSchema = z.string().regex(/\S/);

const RootSchema = z.strictObject({ type: z.literal("ROOT") });
const ExistingArchiveRefSchema = z.strictObject({
    type: z.literal("EXISTING"),
    archiveId: IdSchema,
});
const PlannedRefSchema = z.strictObject({
    type: z.literal("PLANNED"),
    ref: PlanRefSchema,
});

export const ImportPlanTargetSchema = z.discriminatedUnion("type", [
    RootSchema,
    z.strictObject({ type: z.literal("ARCHIVE"), archiveId: IdSchema }),
    z.strictObject({ type: z.literal("FILE_CONTAINER"), archiveId: IdSchema }),
]);

export const ArchiveRefSchema = z.discriminatedUnion("type", [
    ExistingArchiveRefSchema,
    PlannedRefSchema,
]);

const ExistingParentRefSchema = z.discriminatedUnion("type", [
    RootSchema,
    ExistingArchiveRefSchema,
]);

export const ParentRefSchema = z.discriminatedUnion("type", [
    ...ExistingParentRefSchema.options,
    PlannedRefSchema,
]);

export const FileRefSchema = z.discriminatedUnion("type", [
    z.strictObject({ type: z.literal("EXISTING"), fileId: IdSchema }),
    PlannedRefSchema,
]);

const FileOutputSchema = z.strictObject({
    ref: PlanRefSchema,
    stagingItemIdList: z.array(IdSchema).min(1),
});

export const FilePlanItemSchema = z.discriminatedUnion("type", [
    FileOutputSchema.extend({ type: z.literal("CREATE") }),
    FileOutputSchema.extend({ type: z.literal("REUSE"), fileId: IdSchema }),
    FileOutputSchema.extend({ type: z.literal("RESTORE"), fileId: IdSchema }),
]);

export const ResourceEntrySchema = z.strictObject({
    path: ResourcePathSchema,
    fileRef: FileRefSchema,
});

export const ResourceChangeSchema = z.discriminatedUnion("type", [
    ResourceEntrySchema.extend({ type: z.literal("SET") }),
    z.strictObject({ type: z.literal("REMOVE"), path: ResourcePathSchema }),
]);

export const ResourcePlanItemSchema = z.discriminatedUnion("type", [
    z.strictObject({
        type: z.literal("CREATE"),
        ref: PlanRefSchema,
        entries: z.array(ResourceEntrySchema),
    }),
    z.strictObject({
        type: z.literal("REUSE"),
        ref: PlanRefSchema,
        manifestId: IdSchema,
    }),
    z.strictObject({
        type: z.literal("PATCH"),
        ref: PlanRefSchema,
        baseManifestId: IdSchema,
        changes: z.array(ResourceChangeSchema).min(1),
    }),
]);

export const ContentResourceSchema = z.strictObject({
    manifestRef: PlanRefSchema,
    path: ResourcePathSchema,
});

export const ContentSchema = z.strictObject({
    fileRef: FileRefSchema,
    resource: ContentResourceSchema.optional(),
});

const DefinitionBaseSchema = EntityStateInputSchema.extend({
    ref: PlanRefSchema,
});

export const ArchiveDefinitionSchema = z.discriminatedUnion("type", [
    DefinitionBaseSchema.extend({ type: z.literal("ARCHIVE") }),
    DefinitionBaseSchema.extend({
        type: z.literal("FILE_CONTAINER"),
        content: ContentSchema,
    }),
]);

export const ContentUpdateSchema = z.strictObject({
    archiveId: IdSchema,
    versionList: z.array(ContentSchema).min(1),
});

export const PlacementSchema = z.discriminatedUnion("type", [
    z.strictObject({ type: z.literal("APPEND") }),
    z.strictObject({ type: z.literal("PREPEND") }),
    z.strictObject({ type: z.literal("BEFORE"), anchorArchiveId: IdSchema }),
    z.strictObject({ type: z.literal("AFTER"), anchorArchiveId: IdSchema }),
]);

export const PlacementGroupSchema = z.strictObject({
    parentRef: ParentRefSchema,
    placement: PlacementSchema,
    childRefList: z.array(ArchiveRefSchema).min(1),
});

const ReplacementBaseSchema = z.strictObject({
    parentRef: ParentRefSchema,
    childRefList: z.array(ArchiveRefSchema),
});

export const ReplacementSchema = z.discriminatedUnion("type", [
    ReplacementBaseSchema.extend({
        type: z.literal("SINGLE"),
        targetArchiveId: IdSchema,
    }),
    ReplacementBaseSchema.extend({ type: z.literal("ALL") }),
]);

export const DetachmentSchema = z.strictObject({
    parentRef: ParentRefSchema,
    childArchiveIdList: z.array(IdSchema).min(1),
});

export const ArchivePlanSchema = z.strictObject({
    definitions: z.array(ArchiveDefinitionSchema),
    contentUpdates: z.array(ContentUpdateSchema),
    placements: z.array(PlacementGroupSchema),
    replacements: z.array(ReplacementSchema),
    detachments: z.array(DetachmentSchema),
});

export const ExpectedChildSchema = z.strictObject({
    archiveId: IdSchema,
    placementId: IdSchema,
});

export const ImportPlanPreconditionSchema = z.discriminatedUnion("type", [
    z.strictObject({ type: z.literal("ARCHIVE_EXISTS"), archiveId: IdSchema }),
    z.strictObject({
        type: z.literal("EXPECTED_CONTENT_VERSION"),
        archiveId: IdSchema,
        validFromRevision: RevisionSchema,
    }),
    z.strictObject({
        type: z.literal("EXPECTED_CONTAINMENT"),
        parentRef: ExistingParentRefSchema,
        childArchiveId: IdSchema,
        placementId: IdSchema,
    }),
    z.strictObject({
        type: z.literal("EXPECTED_CHILDREN"),
        parentRef: ExistingParentRefSchema,
        childList: z.array(ExpectedChildSchema),
    }),
    z.strictObject({ type: z.literal("FILE_AVAILABLE"), fileId: IdSchema }),
    z.strictObject({
        type: z.literal("STAGING_ITEM_READY"),
        stagingItemId: IdSchema,
    }),
]);

export const ImportPlanPayloadSchema = z.strictObject({
    target: ImportPlanTargetSchema,
    filePlan: z.array(FilePlanItemSchema),
    resourcePlan: z.array(ResourcePlanItemSchema),
    archivePlan: ArchivePlanSchema,
});

export const ConfirmedImportPlanPayloadSchema = ImportPlanPayloadSchema.extend({
    confirmedAtRevision: RevisionSchema,
    preconditions: z.array(ImportPlanPreconditionSchema),
});

export type ImportPlanTarget = z.infer<typeof ImportPlanTargetSchema>;
export type ArchiveRef = z.infer<typeof ArchiveRefSchema>;
export type ParentRef = z.infer<typeof ParentRefSchema>;
export type FileRef = z.infer<typeof FileRefSchema>;
export type FilePlanItem = z.infer<typeof FilePlanItemSchema>;
export type ResourceEntry = z.infer<typeof ResourceEntrySchema>;
export type ResourceChange = z.infer<typeof ResourceChangeSchema>;
export type ResourcePlanItem = z.infer<typeof ResourcePlanItemSchema>;
export type ContentResource = z.infer<typeof ContentResourceSchema>;
export type Content = z.infer<typeof ContentSchema>;
export type ArchiveDefinition = z.infer<typeof ArchiveDefinitionSchema>;
export type ContentUpdate = z.infer<typeof ContentUpdateSchema>;
export type Placement = z.infer<typeof PlacementSchema>;
export type PlacementGroup = z.infer<typeof PlacementGroupSchema>;
export type Replacement = z.infer<typeof ReplacementSchema>;
export type Detachment = z.infer<typeof DetachmentSchema>;
export type ArchivePlan = z.infer<typeof ArchivePlanSchema>;
export type ExpectedChild = z.infer<typeof ExpectedChildSchema>;
export type ImportPlanPrecondition = z.infer<
    typeof ImportPlanPreconditionSchema
>;
export type ImportPlanPayload = z.infer<typeof ImportPlanPayloadSchema>;
export type ConfirmedImportPlanPayload = z.infer<
    typeof ConfirmedImportPlanPayloadSchema
>;
