import {
    type PrismaTypes,
    prisma,
} from "#app/infrastructure/database/prisma.js";
import { uniqueArray } from "#app/utils/array.js";

const stateSelect = {
    id: true,
    name: true,
    description: true,
    metadata: true,
    createdAt: true,
} satisfies PrismaTypes.EntityStateSelect;

export type EntityStateRecord = PrismaTypes.EntityStateGetPayload<{
    select: typeof stateSelect;
}>;

export async function findEntityStateMap(
    stateIdList: readonly string[],
): Promise<Map<string, EntityStateRecord>> {
    if (stateIdList.length === 0) {
        return new Map();
    }

    const stateList = await prisma.entityState.findMany({
        where: {
            id: { in: uniqueArray(stateIdList) },
        },
        select: stateSelect,
    });

    return new Map(stateList.map((state) => [state.id, state]));
}
