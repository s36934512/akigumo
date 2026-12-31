import { toPrismaJson } from "#app/shared/lib/prisma-json.js";
import { Prisma } from "#generated/prisma/client.js";

import type { ImportOperationHandler } from "../execution/execution.dispatch.js";

export const handleEntityStatePrepare: ImportOperationHandler = async ({
    tx,
    operation,
}) => {
    const { input } = operation;

    if (input.type !== "ENTITY_STATE_PREPARE") {
        throw new Error("INVALID_ENTITY_STATE_OPERATION");
    }

    const { archiveId, stateId, name, description, metadata } = input;
    const state = {
        id: stateId,
        name,
        description: description ?? null,
        metadata: toPrismaJson(metadata) ?? Prisma.DbNull,
    } satisfies Prisma.EntityStateCreateManyInput;

    await tx.$executeRaw`SAVEPOINT import_entity_state`;

    try {
        const { count } = await tx.entityState.createMany({
            data: [state],
            skipDuplicates: true,
        });

        if (!count) {
            // Compare JSONB by value, keeping SQL NULL distinct from JSON null.
            const matching = await tx.entityState.findFirst({
                where: {
                    id: stateId,
                    name,
                    description: state.description,
                    metadata: { equals: state.metadata },
                },
                select: { id: true },
            });

            if (!matching) {
                throw new Error("ENTITY_STATE_CONFLICT");
            }
        }

        return { archiveId, stateId, name };
    } catch (error) {
        await tx.$executeRaw`ROLLBACK TO SAVEPOINT import_entity_state`;

        if (
            error instanceof Error &&
            error.message === "ENTITY_STATE_CONFLICT"
        ) {
            throw error;
        }

        throw new Error("ENTITY_STATE_PREPARE_FAILED", { cause: error });
    }
};
