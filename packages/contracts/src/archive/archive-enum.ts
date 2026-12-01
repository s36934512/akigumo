import { z } from "zod";

export const ArchiveTypeSchema = z.enum([
    "WORK",
    "SERIES",
    "COLLECTION",
    "FILE_CONTAINER",
]);

export type ArchiveType = z.infer<typeof ArchiveTypeSchema>;

export const ArchiveStatusSchema = z.enum([
    "ONGOING",
    "COMPLETED",
    "HIATUS",
    "UPCOMING",
    "DRAFT",
    "PRIVATE",
    "ACTIVE",
    "ARCHIVED",
    "LOCKED",
    "HIDDEN",
    "PROCESSING",
    "DELETED",
    "FAILED",
]);

export type ArchiveStatus = z.infer<typeof ArchiveStatusSchema>;
