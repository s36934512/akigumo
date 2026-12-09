import { z } from "zod";

export const ArchiveIdListSchema = z
    .uuid()
    .array()
    .min(1)
    .refine(
        (idList) => new Set(idList).size === idList.length,
        "Archive ID 不可重複",
    );
