import { z } from "zod";

import { ConceptRegistrySchema } from "./concept-registry.js";

export const ConceptAssociationSchema = z.object({
    conceptIdList: z.uuid().array(),
    newConceptList: ConceptRegistrySchema.array(),
});
