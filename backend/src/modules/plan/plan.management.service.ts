import { HTTPException } from "hono/http-exception";

import { prisma } from "#app/infrastructure/database/prisma.js";
import { touchStagingSession } from "#app/modules/staging/index.js";

import {
    type PlanResponse,
    storedPlanPayload,
} from "./plan.management.schema.js";
import {
    confirmImportPlan,
    validateImportPlanDraft,
} from "./plan.validation.js";

function mapPlan(row: {
    id: string;
    sessionId: string;
    status: "DRAFT" | "CONFIRMED" | "CANCELLED";
    version: number;
    payload: unknown;
    createdAt: Date;
    updatedAt: Date;
    confirmedAt: Date | null;
    execution: { id: string } | null;
}): PlanResponse {
    return {
        id: row.id,
        sessionId: row.sessionId,
        status: row.status,
        version: row.version,
        payload: storedPlanPayload.parse(row.payload),
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
        confirmedAt: row.confirmedAt?.toISOString() ?? null,
        executionId: row.execution?.id ?? null,
    };
}

export async function createImportPlan(sessionId: string, payload: unknown) {
    const validation = await validateImportPlanDraft(sessionId, payload);

    if (!validation.valid) {
        throw new HTTPException(400, {
            message: "ImportPlan validation failed",
            cause: validation.issueList,
        });
    }

    return prisma.$transaction(async (tx) => {
        await touchStagingSession(tx, sessionId);

        const row = await tx.importPlan.create({
            data: {
                sessionId,
                payload: validation.value,
            },
            include: {
                execution: {
                    select: { id: true },
                },
            },
        });

        return mapPlan(row);
    });
}

export async function getImportPlan(sessionId: string, planId: string) {
    const row = await prisma.importPlan.findFirst({
        where: {
            id: planId,
            sessionId,
        },
        include: {
            execution: {
                select: { id: true },
            },
        },
    });

    if (!row) {
        throw new HTTPException(404, { message: "找不到 ImportPlan" });
    }

    return mapPlan(row);
}

export async function listImportPlans(
    sessionId: string,
    page: number,
    pageSize: number,
    status?: "DRAFT" | "CONFIRMED" | "CANCELLED",
) {
    const [total, rows] = await prisma.$transaction([
        prisma.importPlan.count({
            where: {
                sessionId,
                status,
            },
        }),
        prisma.importPlan.findMany({
            where: {
                sessionId,
                status,
            },
            include: {
                execution: {
                    select: { id: true },
                },
            },
            orderBy: { createdAt: "desc" },
            skip: (page - 1) * pageSize,
            take: pageSize,
        }),
    ]);

    return { page, pageSize, total, itemList: rows.map(mapPlan) };
}

export async function updateImportPlan(
    sessionId: string,
    planId: string,
    version: number,
    payload: unknown,
) {
    const validation = await validateImportPlanDraft(sessionId, payload);
    if (!validation.valid) {
        throw new HTTPException(400, {
            message: "ImportPlan validation failed",
            cause: validation.issueList,
        });
    }

    return prisma.$transaction(async (tx) => {
        await touchStagingSession(tx, sessionId);

        const row = await tx.importPlan.updateMany({
            where: {
                id: planId,
                sessionId,
                status: "DRAFT",
                version,
            },
            data: {
                payload: validation.value,
                version: { increment: 1 },
            },
        });

        if (!row.count) {
            throw new HTTPException(409, {
                message: "ImportPlan 已變更或不可修改",
            });
        }

        const updated = await tx.importPlan.findUniqueOrThrow({
            where: { id: planId },
            include: {
                execution: {
                    select: { id: true },
                },
            },
        });

        return mapPlan(updated);
    });
}

export async function validateImportPlanManagement(
    sessionId: string,
    planId: string,
) {
    const row = await prisma.importPlan.findFirst({
        where: {
            id: planId,
            sessionId,
        },
        select: {
            payload: true,
            status: true,
        },
    });

    if (!row) {
        throw new HTTPException(404, { message: "找不到 ImportPlan" });
    }

    if (row.status !== "DRAFT") {
        throw new HTTPException(409, { message: "僅草稿可以驗證" });
    }

    const validation = await validateImportPlanDraft(sessionId, row.payload);

    return validation;
}

export async function confirmImportPlanManagement(
    sessionId: string,
    planId: string,
) {
    const validation = await confirmImportPlan(sessionId, planId);

    if (!validation.valid) {
        throw new HTTPException(400, {
            message: "ImportPlan confirmation failed",
            cause: validation.issueList,
        });
    }

    return getImportPlan(sessionId, planId);
}

export async function cancelImportPlanManagement(
    sessionId: string,
    planId: string,
) {
    return prisma.$transaction(async (tx) => {
        await touchStagingSession(tx, sessionId);

        const row = await tx.importPlan.updateMany({
            where: {
                id: planId,
                sessionId,
                status: "DRAFT",
            },
            data: { status: "CANCELLED" },
        });

        if (!row.count) {
            throw new HTTPException(409, {
                message: "僅尚未執行的草稿可以取消",
            });
        }

        const updated = await tx.importPlan.findUniqueOrThrow({
            where: { id: planId },
            include: {
                execution: {
                    select: { id: true },
                },
            },
        });

        return mapPlan(updated);
    });
}
