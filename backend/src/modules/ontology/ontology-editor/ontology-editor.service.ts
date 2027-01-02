import { prisma } from "#app/infrastructure/database/prisma.js";
import { createEntityState } from "#app/shared/entity-state.js";
import type { OntologyEditor } from "./edit/edit.schema.js";
export function updateConceptList(input: OntologyEditor[]) {
    return prisma.$transaction(async (tx) =>
        Promise.all(
            input.map(async ({ id, expectedStateId, ...state }) => ({
                id,
                expectedStateId,
                ...(await createEntityState(tx, state)),
            })),
        ),
    );
}
