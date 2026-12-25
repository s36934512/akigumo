import { z } from "zod";

import {
    GraphIntentCreatedEvent,
    GraphOperationResultEvent,
} from "#app/contracts/index.js";
import { ConceptAssociationSyncSchema } from "#app/modules/ontology/schema/index.js";
import { MachineContextSchema } from "#app/workflow/index.js";

import { ArchiveConceptEvent } from "../archive-concept.workflow-input.js";

const ContextSchema = MachineContextSchema.extend({
    conceptPool: ConceptAssociationSyncSchema.shape.conceptPool.nullable(),
    associationList:
        ConceptAssociationSyncSchema.shape.associationList.nullable(),
});

export type MachineContext = z.infer<typeof ContextSchema>;

export const EVENT_SCHEMA_LIST = [
    ...ArchiveConceptEvent.schemaList,
    ...GraphIntentCreatedEvent.schemaList,
    ...GraphOperationResultEvent.schemaList,
] as const;

export const EventsSchema = z.discriminatedUnion("type", EVENT_SCHEMA_LIST);

export type MachineEvents = z.infer<typeof EventsSchema>;
