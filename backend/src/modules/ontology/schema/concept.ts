import { ConceptModelSchema } from "#app/generated/zod/schemas/index.js";
import { JsonValueSchema } from "#app/shared/schema/index.js";

export const ConceptOpenapiSchema = ConceptModelSchema.extend({
    metadata: JsonValueSchema,
});
