import { z } from "zod";

import type { Prisma } from "#app/generated/prisma/client.js";

import { toPrismaJson } from "./lib/prisma-json.js";
import { JsonValueSchema } from "./schema/json.js";

export const EntityStateInputSchema = z.strictObject({
    name: z.string().regex(/\S/),
    description: z.string().optional(),
    metadata: JsonValueSchema.optional(),
});

export const StateProjectionSchema = z.object({
    stateId: z.uuid(),
    stateCreatedAt: z.iso.datetime(),
    name: z.string().regex(/\S/),
});

export async function createEntityState(
    tx: Prisma.TransactionClient,
    input: z.infer<typeof EntityStateInputSchema>,
) {
    const state = await tx.entityState.create({
        data: {
            name: input.name,
            description: input.description,
            metadata: toPrismaJson(input.metadata),
        },
        select: { id: true, name: true, createdAt: true },
    });

    return {
        stateCreatedAt: state.createdAt.toISOString(),
        stateId: state.id,
        name: state.name,
    };
}
