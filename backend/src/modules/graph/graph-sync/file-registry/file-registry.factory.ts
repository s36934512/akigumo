import { z } from "zod";
import { ArchiveProjectionSchema } from "../shared/archive-projection.schema.js";

const InputSchema = z.object({
    fileId: z.uuid(),
    archiveId: z.uuid(),
    archive: ArchiveProjectionSchema,
    fileExtensionCode: z.string().nullish(),
    originalName: z.string().nullish(),
});

const TaskPayloadSchema = InputSchema.transform((data) => ({
    fileId: data.fileId,
    fileProps: {
        originalName: data.originalName ?? null,
        fileType: data.fileExtensionCode ?? null,
    },
    archiveId: data.archiveId,
    archiveProps: data.archive,
}));

type InputPayload = z.input<typeof InputSchema>;

export function buildFileRegistryTask(payload: InputPayload) {
    return TaskPayloadSchema.parse(payload);
}
