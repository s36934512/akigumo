// import { isCoverImage } from "../shared/cover-image.predicate.js";
import { z } from "zod";
import { FileModelSchema } from "#app/generated/zod/schemas/index.js";
import { ArchiveProjectionSchema } from "../shared/archive-projection.schema.js";

const InputSchema = z.object({
    fileId: z.uuid(),
    fileName: z.string().nullish(),
    archiveId: z.uuid(),
    archive: ArchiveProjectionSchema,
    childrenArchiveList: FileModelSchema.extend({
        position: z.string(),
        archive: ArchiveProjectionSchema,
    })
        .array()
        .min(1, "至少包含一個子項目"),
    fileExtensionCode: z.string().nullish(),
});

// const TaskPayloadSchema = InputSchema.transform((data) => ({
    // fileId: data.fileId,
    // fileProps: {
        // name: data.fileName ?? null,
        // fileType: data.fileExtensionCode ?? null,
    // },
    // archiveId: data.archiveId,
    // archiveProps: data.archive,
    // childrenArchiveList: data.childrenArchiveList.map((i) => ({
        // fileId: i.id,
        // isCoverImage: isCoverImage(i),
        // fileProps: {
            // originalName: i.originalName ?? null,
            // fileType: i.extensionCode ?? null,
        // },
        // archiveId: i.id,
        // archiveProps: i.archive,
        // position: i.position,
    // })),
// }));

type InputPayload = z.input<typeof InputSchema>;

// export function buildArchiveUncompressTask(payload: InputPayload) {
    // return TaskPayloadSchema.parse(payload);
// }
