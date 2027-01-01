import { z } from "zod";

import { logger } from "#app/infrastructure/logger/index.js";
import { Prisma } from "#generated/prisma/client.js";

import { handlerMap } from "./execution.handler-map.js";
import {
    ImportSavepointError,
    runImportSavepoint,
} from "./execution.savepoint.js";
import { publicationKeySchema } from "./execution.schema.js";
import type { ImportOperationContext } from "./execution.types.js";

const resultSchema = z.json();

function getFailureKind(error: unknown, validatingResult: boolean) {
    if (validatingResult) {
        return "RESULT_VALIDATION";
    }

    const cause = error instanceof Error ? (error.cause ?? error) : error;

    if (
        cause instanceof Prisma.PrismaClientKnownRequestError ||
        cause instanceof Prisma.PrismaClientUnknownRequestError
    ) {
        return "DATABASE";
    }

    return "HANDLER";
}

export async function dispatchImportOperation(input: ImportOperationContext) {
    const handler = handlerMap[input.operation.type];

    let validatingResult = false;

    try {
        return await runImportSavepoint(input.tx, async () => {
            const output = await handler(input);

            validatingResult = true;

            const result = resultSchema.parse(output);

            if (input.operation.type === "GRAPH_PUBLISH") {
                return {
                    key: publicationKeySchema.parse(result),
                    error: null,
                };
            }

            return { result, error: null };
        });
    } catch (error) {
        if (error instanceof ImportSavepointError) {
            throw error;
        }

        logger.warn(
            {
                executionId: input.executionId,
                operationId: input.operation.operationId,
                operationType: input.operation.type,
                failureKind: getFailureKind(error, validatingResult),
            },
            "Import operation rolled back",
        );

        return {
            result: null,
            error:
                error instanceof Error && error.message
                    ? error.message
                    : "OPERATION_FAILED",
        };
    }
}
