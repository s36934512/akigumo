import type { z } from "zod";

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
