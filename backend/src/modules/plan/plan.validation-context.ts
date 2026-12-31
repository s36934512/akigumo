import type { ImportPlanPrecondition } from "./plan.payload.schema.js";

export type ValidationStage = "DRAFT" | "CONFIRMATION" | "PRE_EXECUTION";
export type ValidationIssue = {
    code: string;
    path: string;
    refList: string[];
};

export function getConditionKey(condition: ImportPlanPrecondition) {
    if (condition.type !== "EXPECTED_CHILDREN") {
        return JSON.stringify(condition);
    }

    const childList = [...condition.childList].sort((a, b) =>
        a.archiveId.localeCompare(b.archiveId),
    );

    return JSON.stringify({ ...condition, childList });
}

export function createValidationContext(stage: ValidationStage) {
    const issueList: ValidationIssue[] = [];
    const conditionMap = new Map<string, ImportPlanPrecondition>();
    const satisfiedRestoreIdSet = new Set<string>();

    function report(code: string, path: string, ...refList: string[]) {
        issueList.push({ code, path, refList });
    }

    function expect(condition: ImportPlanPrecondition) {
        if (stage !== "DRAFT") {
            conditionMap.set(getConditionKey(condition), condition);
        }
    }

    return {
        stage,
        issueList,
        conditionMap,
        satisfiedRestoreIdSet,
        report,
        expect,
    };
}

export type ValidationContext = ReturnType<typeof createValidationContext>;
