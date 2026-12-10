import type { JSONType } from "zod";

import { Prisma } from "#app/generated/prisma/client.js";

export function toPrismaJson(
    value: JSONType | undefined,
): Prisma.InputJsonValue | typeof Prisma.JsonNull | undefined {
    if (value === undefined) {
        return undefined;
    }

    if (value === null) {
        return Prisma.JsonNull;
    }

    return value as Prisma.InputJsonValue;
}
