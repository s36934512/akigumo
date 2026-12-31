import { z } from "zod";

import type { PrismaTypes } from "#app/infrastructure/database/prisma.js";

import type {
    CompiledImportPlan,
    CompiledOperation,
} from "../plan.compiled.schema.js";

export interface ImportOperationContext {
    tx: PrismaTypes.TransactionClient;
    signal: AbortSignal;
    executionId: string;
    sessionId: string;
    plan: CompiledImportPlan;
    operation: CompiledOperation;
    dependencyResultMap: ReadonlyMap<string, z.JSONType>;
}

export type ImportOperationHandler = (
    input: ImportOperationContext,
) => Promise<z.JSONType>;

const handlerMap = new Map<CompiledOperation["type"], ImportOperationHandler>();

export function registerImportOperationHandler(
    type: CompiledOperation["type"],
    handler: ImportOperationHandler,
) {
    if (handlerMap.has(type)) {
        throw new Error(`Duplicate ImportExecution handler: ${type}`);
    }

    handlerMap.set(type, handler);
}

export async function dispatchImportOperation(input: ImportOperationContext) {
    const handler = handlerMap.get(input.operation.type);

    if (!handler) {
        return { result: null, error: "NOT_IMPLEMENTED" };
    }

    try {
        return { result: z.json().parse(await handler(input)), error: null };
    } catch (error) {
        return {
            result: null,
            error:
                error instanceof Error && error.message
                    ? error.message
                    : "OPERATION_FAILED",
        };
    }
}
