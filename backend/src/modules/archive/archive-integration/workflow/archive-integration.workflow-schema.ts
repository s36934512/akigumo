import { z } from "zod";
import {
    GraphIntentCreatedEvent,
    GraphOperationResultEvent,
} from "#app/contracts/index.js";
import { MachineContextSchema } from "#app/workflow/index.js";
import { UploadTargetSchema } from "../../schema/upload.js";

import {
    ArchiveIntegrationEvent,
    StrategySchema,
} from "../archive-integration.workflow-input.js";
import {
    ArchiveNotifyBootstrapEvent,
    ArchiveNotifyEvent,
} from "../notify/notify.processor.js";
import { ArchiveStorageEvent } from "../storage/storage.processor.js";
import { ArchiveTranscodeEvent } from "../transcode/transcode.processor.js";
import { ArchiveUncompressEvent } from "../uncompress/uncompress.processor.js";

const ChildResultSchema = z.enum(["SUCCESS", "FAILURE"]);
export type ChildResult = z.infer<typeof ChildResultSchema>;

const ProcessingProgressSchema = z.object({
    extractedFileIdList: z.uuid().array(),
    childResultByFileId: z.record(z.uuid(), ChildResultSchema),
});

export const ContextSchema = MachineContextSchema.extend({
    currentFileId: z.uuid().nullable(),
    target: UploadTargetSchema.optional(),
    transcodedFileId: z.uuid().nullable(),
    parentWorkflowId: z.uuid().nullable(),

    remainingUncompressDepth: z.int().nonnegative(),

    strategy: StrategySchema,

    processingProgress: ProcessingProgressSchema,
});

export type MachineContext = z.infer<typeof ContextSchema>;

export const EVENT_SCHEMA_LIST = [
    ...ArchiveIntegrationEvent.schemaList,
    ...ArchiveNotifyBootstrapEvent.schemaList,
    ...ArchiveNotifyEvent.schemaList,
    ...ArchiveStorageEvent.schemaList,
    ...ArchiveTranscodeEvent.schemaList,
    ...ArchiveUncompressEvent.schemaList,
    ...GraphIntentCreatedEvent.schemaList,
    ...GraphOperationResultEvent.schemaList,
] as const;

export const EventsSchema = z.discriminatedUnion("type", EVENT_SCHEMA_LIST);

export type MachineEvents = z.infer<typeof EventsSchema>;
