import { WorkflowResponseSchema } from "@akigumo/contracts";
import { z } from "zod";

export const ArchiveRestoreSchema = z.object({
    deletionIdList: z.uuid().array().min(1),
});

export const RequestSchema = ArchiveRestoreSchema;

export const ResponseSchema = WorkflowResponseSchema;
