import { z } from "zod";

export const ConceptIdListSchema = z
    .uuid()
    .array()
    .min(1)
    .refine(
        (idList) => new Set(idList).size === idList.length,
        "Concept ID 不可重複",
    );
