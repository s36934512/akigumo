import { z } from "zod";
import {
    GraphIntentCreatedEvent,
    GraphOperationResultEvent,
} from "#app/contracts/index.js";
import { MachineContextSchema } from "#app/workflow/index.js";
import {
    ArchiveConceptPairEvent,
    SearchEvent,
    WorkflowPayloadSchema,
} from "../archive-concept-pair.workflow-input.js";

const ContextSchema = MachineContextSchema.extend({
    request: WorkflowPayloadSchema.nullable(),
});
export type MachineContext = z.infer<typeof ContextSchema>;
export const EVENT_SCHEMA_LIST = [
    ...ArchiveConceptPairEvent.schemaList,
    ...GraphIntentCreatedEvent.schemaList,
    ...GraphOperationResultEvent.schemaList,
    ...SearchEvent.schemaList,
] as const;
export const EventsSchema = z.discriminatedUnion("type", EVENT_SCHEMA_LIST);
export type MachineEvents = z.infer<typeof EventsSchema>;
