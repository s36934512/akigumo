import { ArchiveDetailSchema, ArchiveSchema } from "@akigumo/contracts";

import { z } from "zod";

export const ResponseSchema = ArchiveDetailSchema.extend({
    archive: ArchiveSchema.extend({
        metadata: z.unknown(),
    }),
});
