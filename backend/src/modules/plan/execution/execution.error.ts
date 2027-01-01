import type { ValidationIssue } from "../plan.validation-context.js";

export type ImportExecutionErrorCode =
    | "PLAN_NOT_FOUND"
    | "PLAN_NOT_CONFIRMED"
    | "PLAN_CHANGED"
    | "SESSION_NOT_OPEN"
    | "SESSION_EXECUTION_ACTIVE"
    | "PRE_EXECUTION_FAILED"
    | "EMPTY_EXECUTION"
    | "EXECUTION_NOT_FOUND"
    | "EXECUTION_NOT_FAILED"
    | "EXECUTION_SUCCEEDED"
    | "EXECUTION_CHANGED"
    | "IMPORT_SESSION_MISMATCH"
    | "GRAPH_RESULT_TIMEOUT";

export class ImportExecutionError extends Error {
    override readonly name = "ImportExecutionError";

    constructor(
        readonly code: ImportExecutionErrorCode,
        readonly issueList: ValidationIssue[] = [],
    ) {
        super(code);
    }
}
