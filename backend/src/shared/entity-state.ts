import { v7 as uuidv7 } from "uuid";
import { z } from "zod";

import type { Prisma } from "#app/generated/prisma/client.js";

import { toPrismaJson } from "./lib/prisma-json.js";
import { JsonValueSchema } from "./schema/json.js";

export const EntityStateInputSchema = z.strictObject({
    name: z.string().regex(/\S/),
    description: z.string().optional(),
    metadata: JsonValueSchema.optional(),
});

export type EntityStateInput = z.infer<typeof EntityStateInputSchema>;

export const StateProjectionSchema = z.object({
    stateId: z.uuid(),
    stateCreatedAt: z.iso.datetime(),
    name: z.string().regex(/\S/),
});

export type StateProjection = z.infer<typeof StateProjectionSchema>;

const stateSelect = {
    id: true,
    name: true,
    createdAt: true,
} as const satisfies Prisma.EntityStateSelect;

type SelectedState = Prisma.EntityStateGetPayload<{
    select: typeof stateSelect;
}>;

function toCreateData(input: EntityStateInput) {
    return {
        id: uuidv7(),
        name: input.name,
        description: input.description,
        metadata: toPrismaJson(input.metadata),
    };
}

function toStateProjection(state: SelectedState): StateProjection {
    return {
        stateId: state.id,
        stateCreatedAt: state.createdAt.toISOString(),
        name: state.name,
    };
}

export async function createEntityState(
    tx: Prisma.TransactionClient,
    input: EntityStateInput,
): Promise<StateProjection> {
    const state = await tx.entityState.create({
        data: toCreateData(input),
        select: stateSelect,
    });

    return toStateProjection(state);
}

export async function createEntityStateBatch(
    tx: Prisma.TransactionClient,
    inputList: readonly EntityStateInput[],
): Promise<StateProjection[]> {
    if (!inputList.length) {
        return [];
    }

    const dataList = inputList.map(toCreateData);

    const stateList = await tx.entityState.createManyAndReturn({
        data: dataList,
        select: stateSelect,
    });

    const stateMap = new Map(stateList.map((state) => [state.id, state]));

    return dataList.map(({ id }) => {
        const state = stateMap.get(id);

        if (!state) {
            throw new Error(`ENTITY_STATE_CREATE_RESULT_MISSING: ${id}`);
        }

        return toStateProjection(state);
    });
}
