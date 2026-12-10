import { z } from "zod";

import {
    GraphIntentCreatedEvent,
    GraphOperationResultEvent,
} from "#app/contracts/index.js";
import {
    ConceptPairAssociationSchema,
    ConceptRegistryWithIdSchema,
} from "#app/modules/ontology/schema/index.js";
import { MachineContextSchema } from "#app/workflow/index.js";

import { ArchiveConceptPairEvent } from "../core/processor/archive-concept-pair.js";

const ContextSchema = MachineContextSchema.extend({
    conceptPool: ConceptRegistryWithIdSchema.array().nullable(),
    pairAssociationList: ConceptPairAssociationSchema.array().nullable(),
});

export type MachineContext = z.infer<typeof ContextSchema>;

export const EVENT_SCHEMA_LIST = [
    ...ArchiveConceptPairEvent.schemaList,
    ...GraphIntentCreatedEvent.schemaList,
    ...GraphOperationResultEvent.schemaList,
] as const;

export const EventsSchema = z.discriminatedUnion("type", EVENT_SCHEMA_LIST);

export type MachineEvents = z.infer<typeof EventsSchema>;
