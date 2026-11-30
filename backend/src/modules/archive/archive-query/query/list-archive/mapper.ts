import type { ArchiveType } from "#app/generated/prisma/enums.js";

const ARCHIVE_TYPE_LABEL = {
    WORK: "Work",
    SERIES: "Series",
    COLLECTION: "Collection",
    FILE_CONTAINER: "FileContainer",
} as const satisfies Record<ArchiveType, string>;

export function toArchiveLabel(type: ArchiveType) {
    return ARCHIVE_TYPE_LABEL[type];
}
