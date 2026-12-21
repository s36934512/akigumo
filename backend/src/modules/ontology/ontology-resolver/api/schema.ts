import { z } from "@hono/zod-openapi";

import {
    PaginationQuerySchema,
    PaginationSchema,
} from "#app/shared/schema/index.js";

// -----------------------------------------------------------------------------
// Concept
// -----------------------------------------------------------------------------

export const ConceptNodeSchema = z.object({
    id: z.string(),
    name: z.string(),
});

export type ConceptNode = z.infer<typeof ConceptNodeSchema>;

// -----------------------------------------------------------------------------
// Statement
// -----------------------------------------------------------------------------

export const StatementRoleSchema = z.enum(["SUBJECT", "VALUE", "KEY"]);

export const StatementParticipantSchema = z.object({
    conceptId: z.string(),
    role: StatementRoleSchema,
});

export const StatementSchema = z.object({
    statementId: z.string(),
    statementType: z.string(),
    participantList: StatementParticipantSchema.array(),
});

export type StatementRole = z.infer<typeof StatementRoleSchema>;
export type StatementParticipant = z.infer<typeof StatementParticipantSchema>;
export type StatementRecord = z.infer<typeof StatementSchema>;

// -----------------------------------------------------------------------------
// Request
// -----------------------------------------------------------------------------

const rootQuerySchema = z.object({
    operation: z.literal("ROOT"),
    isolated: PaginationQuerySchema,
    keyOnly: PaginationQuerySchema,
    showDeleted: z.boolean().default(false),
});

const neighborsQuerySchema = z.object({
    operation: z.literal("NEIGHBORS"),
    conceptId: z.string(),
    includeEquivalent: z.boolean().optional(),
    limit: z.number().int().positive().max(100).default(30),
    cursor: z.string().optional(),
    showDeleted: z.boolean().default(false),
});

export const OntologyResolverSchema = z.discriminatedUnion("operation", [
    rootQuerySchema,
    neighborsQuerySchema,
]);

export type OntologyResolver = z.infer<typeof OntologyResolverSchema>;

// -----------------------------------------------------------------------------
// Response
// -----------------------------------------------------------------------------

const RootCategoryResponseSchema = z.object({
    nodeList: ConceptNodeSchema.array(),
    pagination: PaginationSchema,
});

const rootResponseSchema = z.object({
    isolated: RootCategoryResponseSchema,
    keyOnly: RootCategoryResponseSchema,
});

const neighborsResponseSchema = z.object({
    nodeList: ConceptNodeSchema.array(),
    statementList: StatementSchema.array(),
    pagination: z.object({
        nextCursor: z.string().nullable(),
        hasNextPage: z.boolean(),
    }),
});

export const ResponseSchema = z.discriminatedUnion("operation", [
    z.object({
        operation: z.literal("ROOT"),
        data: rootResponseSchema,
    }),
    z.object({
        operation: z.literal("NEIGHBORS"),
        data: neighborsResponseSchema,
    }),
]);

export type OntologyResolverResponse = z.infer<typeof ResponseSchema>;

// -----------------------------------------------------------------------------
// API Contract
// -----------------------------------------------------------------------------

export const RequestSchema = OntologyResolverSchema;
