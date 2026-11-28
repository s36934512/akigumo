import { z } from "zod";

import { prisma } from "#app/infrastructure/database/prisma.js";

import { buildGraphOperation } from "../core/operation.js";
import { defineGraphSyncTask } from "../core/task.js";
import { buildTask } from "../factory/concept-registry.js";

const PayloadSchema = z.uuid().array().min(1);

export const conceptRegistryTask = defineGraphSyncTask({
    name: "concept-registry",
    schema: PayloadSchema,
    execute: async (payload) => {
        const conceptList = await prisma.concept.findMany({
            where: {
                id: {
                    in: payload,
                },
            },
        });

        if (conceptList.length === 0) {
            throw new Error("concept not found");
        }

        const task = conceptList.map((concept) => {
            return buildTask({
                conceptId: concept.id,
                conceptName: concept.name,
            });
        });

        return buildGraphOperation("CONCEPT_CREATE", {
            itemList: task,
        });
    },
});
