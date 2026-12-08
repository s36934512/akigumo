import { z } from "zod";

export const MetadataSchema = z.record(z.string().regex(/\S/), z.json());

export type Metadata = z.infer<typeof MetadataSchema>;
