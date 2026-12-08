import { ConceptRegistrySchema } from "@akigumo/contracts";
import { z } from "zod";

export const ConceptRegistryWithIdSchema = ConceptRegistrySchema.extend({
    id: z.uuid(),
});

export type ConceptRegistryWithId = z.infer<typeof ConceptRegistryWithIdSchema>;
