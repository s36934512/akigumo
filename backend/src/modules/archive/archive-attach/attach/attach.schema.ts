import { z } from "zod";

import {
    ArchiveIdListSchema,
    ArchiveParentSchema,
} from "#app/modules/archive/schema/index.js";
import { WorkflowResponseSchema } from "#app/shared/schema/index.js";

export const RequestSchema = z
    .strictObject({
        parentList: ArchiveParentSchema.array().min(1),
        childArchiveIdList: ArchiveIdListSchema,
    })
    .refine(({ parentList, childArchiveIdList }) => {
        const parentSet = new Set(
            parentList.map((p) => (p.type === "ROOT" ? "ROOT" : p.archiveId)),
        );

        return (
            parentSet.size === parentList.length &&
            !childArchiveIdList.some((id) => parentSet.has(id))
        );
    }, "不可重複指定 Parent 或加入自身");

export const ResponseSchema = WorkflowResponseSchema;
