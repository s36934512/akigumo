import { z } from "zod";
import {
    GraphIntentCreatedEvent,
    GraphOperationResultEvent,
} from "#app/contracts/index.js";
import { ArchiveParentSchema } from "#app/modules/archive/schema/index.js";
import { MachineContextSchema } from "#app/workflow/index.js";
import { ArchiveDispatchEvent } from "../../archive-integration/index.js";
import { UploadTargetSchema } from "../../schema/upload.js";
import { ArchiveUploadFinishedEvent } from "../core/processor/upload-finished.js";
import { ArchiveUploadIntentEvent } from "../core/processor/workflow-input.js";

const ProcessingProgressSchema = z.object({
    uploadedIdList: z.uuid().array(),
    pendingDispatchIdList: z.uuid().array(),
    dispatchedIdList: z.uuid().array(),
});

const ContextSchema = MachineContextSchema.extend({
    parent: ArchiveParentSchema.nullable(),
    target: UploadTargetSchema.optional(),
    planId: z.uuid().optional(),
    fileList: z.uuid().array(),
    graphSyncCompleted: z.boolean(),
    processingProgress: ProcessingProgressSchema,
});

export type MachineContext = z.infer<typeof ContextSchema>;

export const EVENT_SCHEMA_LIST = [
    ...ArchiveUploadIntentEvent.schemaList,
    ...ArchiveUploadFinishedEvent.schemaList,
    ...GraphIntentCreatedEvent.schemaList,
    ...GraphOperationResultEvent.schemaList,
    ...ArchiveDispatchEvent.schemaList,
] as const;

export const EventsSchema = z.discriminatedUnion("type", EVENT_SCHEMA_LIST);

export type MachineEvents = z.infer<typeof EventsSchema>;
