import { z } from "zod";

export const ConceptDeletedPayloadSchema = z.object({ id: z.uuid() });
export const GraphChangedPayloadSchema = z.object({});
