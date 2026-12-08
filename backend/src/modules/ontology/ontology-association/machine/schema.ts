import { z } from "zod";

import {
    GraphIntentCreatedEvent,
    GraphOperationResultEvent,
} from "#app/contracts/index.js";
import { ConceptRegistryWithIdSchema } from "#app/shared/schema/concept/index.js";
import { MachineContextSchema } from "#app/workflow/index.js";

import { OntologyAssociationEvent } from "../core/index.js";
import { ConceptAssociationInputSchema } from "../core/schema.js";

const ContextSchema = MachineContextSchema.extend({
    conceptPool: ConceptRegistryWithIdSchema.array().nullable(),
    associationList: ConceptAssociationInputSchema.array().nullable(),
});

export type MachineContext = z.infer<typeof ContextSchema>;

export const EVENT_SCHEMA_LIST = [
    ...OntologyAssociationEvent.schemaList,
    ...GraphIntentCreatedEvent.schemaList,
    ...GraphOperationResultEvent.schemaList,
] as const;

export const EventsSchema = z.discriminatedUnion("type", EVENT_SCHEMA_LIST);

export type MachineEvents = z.infer<typeof EventsSchema>;
