import { ArchiveStatus } from "#app/generated/prisma/enums.js";

const INITIAL_STATUS = {
    WORK: ArchiveStatus.DRAFT,
    SERIES: ArchiveStatus.DRAFT,
    COLLECTION: ArchiveStatus.ACTIVE,
} as const;

export function getInitialArchiveStatus(type: keyof typeof INITIAL_STATUS) {
    return INITIAL_STATUS[type];
}
