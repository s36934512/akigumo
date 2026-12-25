import { z } from "zod";

import {
    GraphIntentCreatedEvent,
    GraphOperationResultEvent,
} from "#app/contracts/index.js";
import { ArchiveParentSchema } from "#app/modules/archive/schema/index.js";
import { MachineContextSchema } from "#app/workflow/index.js";

import { ArchiveCreateEvent } from "../archive-create.workflow-input.js";

const ContextSchema = MachineContextSchema.extend({
    archiveId: z.uuid().nullable(),
    parentList: ArchiveParentSchema.array().nullable(),
});

export type MachineContext = z.infer<typeof ContextSchema>;

export const EVENT_SCHEMA_LIST = [
    ...ArchiveCreateEvent.schemaList,
    ...GraphIntentCreatedEvent.schemaList,
    ...GraphOperationResultEvent.schemaList,
] as const;

export const EventsSchema = z.discriminatedUnion("type", EVENT_SCHEMA_LIST);

export type MachineEvents = z.infer<typeof EventsSchema>;
