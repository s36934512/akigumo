import { z } from "zod";

export type UppyFileMeta = Record<string, unknown> & { fileId: string };
export type UppyFileResponse = Record<string, unknown> & { data: File };

export const ScannedFileSchema = z.object({
    id: z.uuid(),
    name: z.string(),
    size: z.number().int().positive(),
    metadata: z.object({ path: z.string() }),
});
