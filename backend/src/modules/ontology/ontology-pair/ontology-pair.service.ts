import { prisma } from "#app/infrastructure/database/prisma.js";
import { createEntityState } from "#app/shared/entity-state.js";
import type { ConceptRegistryWithId } from "../schema/registry.js";
export function createConceptBatch(conceptList: ConceptRegistryWithId[]) {
    return prisma.$transaction(async (tx) =>
        Promise.all(
            conceptList.map(async ({ id, ...state }) => ({
                conceptId: id,
                ...(await createEntityState(tx, state)),
            })),
        ),
    );
}
