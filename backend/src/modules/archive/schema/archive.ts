import { ArchiveModelSchema } from "#app/generated/zod/schemas/index.js";
import { JsonValueSchema } from "#app/shared/schema/json.js";

export const ArchiveOpenapiSchema = ArchiveModelSchema.extend({
    metadata: JsonValueSchema,
});
