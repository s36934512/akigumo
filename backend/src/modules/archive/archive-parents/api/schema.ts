import { z } from "zod";

import { ArchiveModelSchema } from "#app/generated/zod/schemas/index.js";
import { ArchiveParentSchema } from "#app/modules/archive/schema/index.js";

export const RequestSchema = z.object({
    archiveId: z.uuid(),
});

const [RootParentSchema, ParentArchiveSchema] = ArchiveParentSchema.options;

export const ResponseSchema = z.object({
    parentList: z
        .discriminatedUnion("type", [
            RootParentSchema,
            ParentArchiveSchema.extend({
                name: ArchiveModelSchema.shape.name,
                archiveType: ArchiveModelSchema.shape.type,
            }),
        ])
        .array(),
});
