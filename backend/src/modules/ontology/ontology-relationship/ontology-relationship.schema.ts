import { z } from "@hono/zod-openapi";

export const EntityTypeSchema = z.enum(["CONCEPT", "ARCHIVE"]);

export const EntityReferenceSchema = z.object({
    id: z.string(),
    entityType: EntityTypeSchema,
});

export type EntityReference = z.infer<typeof EntityReferenceSchema>;

export const StatementSchema = z.object({
    id: z.string(),
    type: z.string(),
    keyConceptId: z.string().nullable(),
    subject: EntityReferenceSchema,
    valueList: EntityReferenceSchema.array(),
});

export const RelationshipSchema = z.object({
    id: z.string(),
    type: z.string(),
    source: EntityReferenceSchema,
    target: EntityReferenceSchema,
    propertyMap: z.record(z.string(), z.unknown()),
});

const EntitySchema = z
    .object({
        id: z.string(),
        name: z.string().optional(),
    })
    .catchall(z.unknown());

export const OntologyRelationshipSchema = z.object({
    includeEquivalent: z.boolean().optional(),
    conceptId: z.string(),
});

export type OntologyRelationship = z.infer<typeof OntologyRelationshipSchema>;

export const OntologyRelationshipResponseSchema = z.object({
    conceptList: EntitySchema.array(),
    archiveList: EntitySchema.array(),
    statementList: StatementSchema.array(),
    relationshipList: RelationshipSchema.array(),
});

export const RequestSchema = OntologyRelationshipSchema;

export const ResponseSchema = OntologyRelationshipResponseSchema;
