import { ConceptCreatePayloadSchema } from "#app/modules/ontology/concept-create/concept-create.schema.js";
import { z } from "zod";

import {
    GraphIntentCreatedEvent,
    GraphOperationResultEvent,
} from "#app/contracts/index.js";
import { ConceptPairAssociationSchema } from "#app/modules/ontology/schema/index.js";
import { MachineContextSchema } from "#app/workflow/index.js";

import { OntologyPairEvent } from "../ontology-pair.workflow-input.js";

const ContextSchema = MachineContextSchema.extend({
    conceptPool: ConceptCreatePayloadSchema.shape.itemList.element
        .array()
        .nullable(),
    pairAssociationList: ConceptPairAssociationSchema.array().nullable(),
});

export type MachineContext = z.infer<typeof ContextSchema>;

export const EVENT_SCHEMA_LIST = [
    ...OntologyPairEvent.schemaList,
    ...GraphIntentCreatedEvent.schemaList,
    ...GraphOperationResultEvent.schemaList,
] as const;

export const EventsSchema = z.discriminatedUnion("type", EVENT_SCHEMA_LIST);

export type MachineEvents = z.infer<typeof EventsSchema>;
