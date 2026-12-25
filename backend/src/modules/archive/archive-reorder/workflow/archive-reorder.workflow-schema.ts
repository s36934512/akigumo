import { z } from "zod";

import {
    GraphIntentCreatedEvent,
    GraphOperationResultEvent,
} from "#app/contracts/index.js";
import { ArchiveParentSchema } from "#app/modules/archive/schema/index.js";
import { MachineContextSchema } from "#app/workflow/index.js";

import { ArchiveReorderEvent } from "../archive-reorder.workflow-input.js";

const ContextSchema = MachineContextSchema.extend({
    parent: ArchiveParentSchema.nullable(),
    expectedCollectionRevision: z.string().optional(),
    orderedArchiveIdList: z.uuid().array().nullable(),
});

export type MachineContext = z.infer<typeof ContextSchema>;

export const EVENT_SCHEMA_LIST = [
    ...ArchiveReorderEvent.schemaList,
    ...GraphIntentCreatedEvent.schemaList,
    ...GraphOperationResultEvent.schemaList,
] as const;

export const EventsSchema = z.discriminatedUnion("type", EVENT_SCHEMA_LIST);

export type MachineEvents = z.infer<typeof EventsSchema>;
