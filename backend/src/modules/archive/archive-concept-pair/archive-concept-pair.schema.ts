import { z } from "@hono/zod-openapi";

import {
    ConceptReferenceSchema,
    ConceptRegistrySchema,
    ExistingConceptSchema,
} from "#app/modules/ontology/schema/registry.js";
import { WorkflowResponseSchema } from "#app/shared/schema/index.js";

const PairSchema = z
    .strictObject({
        statement: z.union([
            ExistingConceptSchema,
            ConceptRegistrySchema.pick({ name: true }).strict(),
        ]),
        value: ConceptReferenceSchema.array(),
    })
    .refine(
        (item) => item.value.length > 0 || "id" in item.statement,
        "移除時必須指定現有鍵",
    );

export const ArchiveConceptPairSchema = z
    .strictObject({
        targetId: z
            .uuid()
            .toLowerCase()
            .openapi({ description: "目標 Archive" }),
        pairList: PairSchema.array().min(1),
    })
    .superRefine(({ pairList }, ctx) => {
        const removalMap = new Map<string, boolean>();

        for (const [index, pair] of pairList.entries()) {
            if (!("id" in pair.statement)) {
                continue;
            }

            const remove = pair.value.length === 0;
            const keyConceptId = pair.statement.id;

            if (
                removalMap.has(keyConceptId) &&
                removalMap.get(keyConceptId) !== remove
            ) {
                ctx.addIssue({
                    code: "custom",
                    path: ["pairList", index],
                    message: "同一鍵不可同時移除及設定值",
                });
            }

            removalMap.set(keyConceptId, remove);
        }
    });

export type ArchiveConceptPair = z.infer<typeof ArchiveConceptPairSchema>;

export const RequestSchema = ArchiveConceptPairSchema.array()
    .min(1)
    .refine(
        (list) =>
            new Set(list.map((item) => item.targetId)).size === list.length,
        "Archive 不可重複",
    );

export const ResponseSchema = WorkflowResponseSchema;
