import { z } from "zod";

export const ArchiveFileFormatSchema = z.object({
    mimeType: z.string().nullable(),
    extensionCode: z.string().nullable(),
});
