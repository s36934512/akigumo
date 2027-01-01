import { z } from "zod";

import { prisma } from "#app/infrastructure/database/prisma.js";
import {
    getStagingSessionState,
    lockStagingSession,
} from "#app/modules/staging/index.js";

import { validateArchivePlan } from "./plan.archive-validation.js";
import { validateFileDecisions } from "./plan.file-validation.js";
import {
    type ConfirmedImportPlanPayload,
    ConfirmedImportPlanPayloadSchema,
    type ImportPlanPayload,
    ImportPlanPayloadSchema,
    type ImportPlanPrecondition,
} from "./plan.payload.schema.js";
import { validateResourceReferences } from "./plan.resource-validation.js";
import {
    createValidationContext,
    getConditionKey,
    type ValidationContext,
    type ValidationIssue,
} from "./plan.validation-context.js";

type ValidationFailure = { valid: false; issueList: ValidationIssue[] };
type ValidationResult<T> = ValidationFailure | { valid: true; value: T };

function fail(
    code: string,
    path: string,
    ...refList: string[]
): ValidationFailure {
    return {
        valid: false,
        issueList: [{ code, path, refList }],
    };
}

function invalidPayload(error: z.ZodError): ValidationFailure {
    return {
        valid: false,
        issueList: error.issues.map((issue) => ({
            code: "INVALID_PAYLOAD",
            path: issue.path.join(".") || "payload",
            refList: issue.code === "unrecognized_keys" ? issue.keys : [],
        })),
    };
}

async function validateDependencies(
    sessionId: string,
    payload: ImportPlanPayload,
    ctx: ValidationContext,
) {
    const requiredFileMap = await validateResourceReferences(payload, ctx);

    await validateFileDecisions(
        sessionId,
        payload.filePlan,
        requiredFileMap,
        ctx,
    );

    return validateArchivePlan(payload, ctx);
}

export async function validateImportPlanDraft(
    sessionId: string,
    input: unknown,
): Promise<ValidationResult<ImportPlanPayload>> {
    const parsed = ImportPlanPayloadSchema.safeParse(input);

    if (!parsed.success) {
        return invalidPayload(parsed.error);
    }

    if (!z.uuid().safeParse(sessionId).success) {
        return fail("INVALID_SESSION", "sessionId", sessionId);
    }

    const session = await getStagingSessionState(prisma, sessionId);

    if (!session) {
        return fail("SESSION_NOT_FOUND", "sessionId", sessionId);
    }

    const ctx = createValidationContext("DRAFT");

    await validateDependencies(sessionId, parsed.data, ctx);

    if (ctx.issueList.length) {
        return { valid: false, issueList: ctx.issueList };
    }

    return { valid: true, value: parsed.data };
}

async function loadStoredPlan(
    sessionId: string,
    planId: string,
    status: "DRAFT" | "CONFIRMED",
) {
    if (!z.uuid().safeParse(sessionId).success) {
        return fail("INVALID_SESSION", "sessionId", sessionId);
    }

    if (!z.uuid().safeParse(planId).success) {
        return fail("INVALID_PLAN", "planId", planId);
    }

    const plan = await prisma.importPlan.findFirst({
        where: {
            id: planId,
            sessionId,
        },
    });

    if (!plan) {
        return fail("PLAN_NOT_FOUND", "planId", planId);
    }

    if (plan.status !== status) {
        return fail("INVALID_PLAN_STATUS", "status", planId, plan.status);
    }

    if (status === "DRAFT") {
        const session = await getStagingSessionState(prisma, sessionId);

        if (session?.status !== "OPEN" || session.expiresAt <= new Date()) {
            return fail("SESSION_NOT_OPEN", "sessionId", sessionId);
        }
    }

    return {
        valid: true,
        value: plan,
    } satisfies ValidationResult<typeof plan>;
}

export async function confirmImportPlan(
    sessionId: string,
    planId: string,
): Promise<ValidationResult<ConfirmedImportPlanPayload>> {
    const loaded = await loadStoredPlan(sessionId, planId, "DRAFT");

    if (!loaded.valid) {
        return loaded;
    }

    const plan = loaded.value;
    const originalPayload = plan.payload;

    if (originalPayload === null) {
        return fail("INVALID_PAYLOAD", "payload", planId);
    }

    const parsed = ImportPlanPayloadSchema.safeParse(originalPayload);

    if (!parsed.success) {
        return invalidPayload(parsed.error);
    }

    const ctx = createValidationContext("CONFIRMATION");
    const confirmedAtRevision = await validateDependencies(
        sessionId,
        parsed.data,
        ctx,
    );

    if (ctx.issueList.length || confirmedAtRevision === undefined) {
        return { valid: false, issueList: ctx.issueList };
    }

    const confirmed = ConfirmedImportPlanPayloadSchema.safeParse({
        ...parsed.data,
        confirmedAtRevision,
        preconditions: [...ctx.conditionMap.values()],
    });

    if (!confirmed.success) {
        return invalidPayload(confirmed.error);
    }

    // Lock only for the final compare-and-set, never during graph or storage reads.
    return prisma.$transaction(
        async (tx): Promise<ValidationResult<ConfirmedImportPlanPayload>> => {
            await lockStagingSession(tx, sessionId);

            await tx.$queryRaw`
                SELECT id FROM import_plan 
                WHERE id = ${planId}::uuid 
                    AND session_id = ${sessionId}::uuid 
                FOR UPDATE
            `;

            const confirmedAt = new Date();
            const session = await getStagingSessionState(tx, sessionId);

            if (
                session?.status !== "OPEN" ||
                session.expiresAt <= confirmedAt
            ) {
                return fail(
                    "CONFIRMATION_CONFLICT",
                    "planId",
                    planId,
                    sessionId,
                );
            }

            const result = await tx.importPlan.updateMany({
                where: {
                    id: planId,
                    sessionId,
                    status: "DRAFT",
                    version: plan.version,
                    updatedAt: plan.updatedAt,
                    payload: { equals: originalPayload },
                },
                data: {
                    status: "CONFIRMED",
                    confirmedAt,
                    payload: confirmed.data,
                },
            });

            if (!result.count) {
                return fail(
                    "CONFIRMATION_CONFLICT",
                    "planId",
                    planId,
                    sessionId,
                );
            }

            return { valid: true, value: confirmed.data };
        },
    );
}

function getConditionRefs(condition: ImportPlanPrecondition) {
    switch (condition.type) {
        case "ARCHIVE_EXISTS":
        case "EXPECTED_CONTENT_VERSION":
            return [condition.archiveId];
        case "EXPECTED_CONTAINMENT":
            return [condition.childArchiveId, condition.placementId];
        case "EXPECTED_CHILDREN":
            return [
                condition.parentRef.type === "ROOT"
                    ? "ROOT"
                    : condition.parentRef.archiveId,
            ];
        case "FILE_AVAILABLE":
            return [condition.fileId];
        case "STAGING_ITEM_READY":
            return [condition.stagingItemId];
    }
}

export async function validateImportPlanBeforeExecution(
    sessionId: string,
    planId: string,
    requiredPreconditionList?: ImportPlanPrecondition[],
): Promise<ValidationResult<{ satisfiedRestoreFileIdList: string[] }>> {
    const loaded = await loadStoredPlan(sessionId, planId, "CONFIRMED");

    if (!loaded.valid) {
        return loaded;
    }

    const parsed = ConfirmedImportPlanPayloadSchema.safeParse(
        loaded.value.payload,
    );

    if (!parsed.success) {
        return invalidPayload(parsed.error);
    }

    const ctx = createValidationContext("PRE_EXECUTION");
    await validateDependencies(sessionId, parsed.data, ctx);

    const preconditionList =
        requiredPreconditionList ?? parsed.data.preconditions;
    // Compare only the facts required by operations that still need to run.
    // Completed operations may already have changed the graph or local resources.
    preconditionList.forEach((condition, index) => {
        // Retry steps can share a fact (e.g. File, Manifest and graph all use
        // FILE_AVAILABLE). Only consume facts for the full confirmed snapshot.
        const key = getConditionKey(condition);
        const matches = requiredPreconditionList === undefined
            ? ctx.conditionMap.delete(key)
            : ctx.conditionMap.has(key);
        if (!matches) {
            ctx.report(
                "PRECONDITION_CHANGED",
                `preconditions[${index}]`,
                condition.type,
                ...getConditionRefs(condition),
            );
        }
    });

    if (requiredPreconditionList === undefined && !ctx.issueList.length) {
        for (const condition of ctx.conditionMap.values()) {
            ctx.report(
                "MISSING_PRECONDITION",
                "preconditions",
                condition.type,
                ...getConditionRefs(condition),
            );
        }
    }

    if (ctx.issueList.length) {
        return { valid: false, issueList: ctx.issueList };
    }

    return {
        valid: true,
        value: { satisfiedRestoreFileIdList: [...ctx.satisfiedRestoreIdSet] },
    };
}

export function validateImportPlanPreconditionsBeforeExecution(
    sessionId: string,
    planId: string,
    requiredPreconditionList: ImportPlanPrecondition[],
) {
    return validateImportPlanBeforeExecution(
        sessionId,
        planId,
        requiredPreconditionList,
    );
}
