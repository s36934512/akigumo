import { z } from "zod";

import { ArchiveParentSchema } from "#app/modules/archive/schema/index.js";

export const RequestSchema = z.object({
    archiveId: z.uuid(),
});

const [RootParentSchema, ParentArchiveSchema] = ArchiveParentSchema.options;

export const ParentSchema = z.discriminatedUnion("type", [
    RootParentSchema,
    ParentArchiveSchema.extend({
        name: z.string(),
    }),
]);

export const ResponseSchema = z.object({
    parentList: ParentSchema.array(),
});
