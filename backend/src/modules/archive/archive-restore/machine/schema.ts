import { z } from "zod";

import {
    GraphIntentCreatedEvent,
    GraphOperationResultEvent,
} from "#app/contracts/index.js";
import { MachineContextSchema } from "#app/workflow/index.js";

import { ArchiveRestoreEvent } from "../core/processor/restore.js";
import { ArchiveRestoreResultEvent } from "../core/processor/restore-result.js";
import {
    ArchiveRestoreCommandSchema,
    ArchiveRestoreResultSchema,
} from "../core/schema.js";

const ContextSchema = MachineContextSchema.extend({
    restoreCommandList: ArchiveRestoreCommandSchema.array().nullable(),
    restoreResult: ArchiveRestoreResultSchema.array().nullable(),
});

export type MachineContext = z.infer<typeof ContextSchema>;

export const EVENT_SCHEMA_LIST = [
    ...ArchiveRestoreEvent.schemaList,
    ...ArchiveRestoreResultEvent.schemaList,
    ...GraphIntentCreatedEvent.schemaList,
    ...GraphOperationResultEvent.schemaList,
] as const;

export const EventsSchema = z.discriminatedUnion("type", EVENT_SCHEMA_LIST);

export type MachineEvents = z.infer<typeof EventsSchema>;
