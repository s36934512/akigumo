import { ConceptRegistrySchema } from "@akigumo/contracts";
import { z } from "zod";

export const ConceptAssociationInputSchema = z.object({
    targetId: z.uuid(),
    conceptIdList: z.uuid().array(),
});

export const ConceptRegistryWithTemporaryIdSchema =
    ConceptRegistrySchema.extend({
        temporaryId: z.uuid(),
    });

export type ConceptRegistryWithTemporaryId = z.infer<
    typeof ConceptRegistryWithTemporaryIdSchema
>;
