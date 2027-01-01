import type { PrismaTypes } from "#app/infrastructure/database/prisma.js";

export class ImportSavepointError extends AggregateError {}

export async function runImportSavepoint<T>(
    tx: PrismaTypes.TransactionClient,
    run: () => Promise<T>,
): Promise<T> {
    // Each step transaction dispatches at most one operation.
    try {
        await tx.$executeRaw`SAVEPOINT import_operation`;
    } catch (cause) {
        throw new ImportSavepointError(
            [cause],
            "Cannot create operation savepoint",
            { cause },
        );
    }

    let result: T;
    try {
        result = await run();
    } catch (error) {
        try {
            await tx.$executeRaw`ROLLBACK TO SAVEPOINT import_operation`;
            await tx.$executeRaw`RELEASE SAVEPOINT import_operation`;
        } catch (cause) {
            throw new ImportSavepointError(
                [error, cause],
                "Cannot recover operation savepoint",
                { cause },
            );
        }
        throw error;
    }

    try {
        await tx.$executeRaw`RELEASE SAVEPOINT import_operation`;
    } catch (cause) {
        throw new ImportSavepointError(
            [cause],
            "Cannot release operation savepoint",
            { cause },
        );
    }

    return result;
}
