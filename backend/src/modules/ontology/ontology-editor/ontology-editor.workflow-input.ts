import { z } from "zod";

import { defineEventContract } from "#app/contracts/index.js";
import { defineProcessor } from "#app/kernel/index.js";

import { OntologyEditorSchema } from "./edit/edit.schema.js";
import { updateConceptList } from "./ontology-editor.service.js";

export const ONTOLOGY_EDITOR = "ONTOLOGY_EDITOR";

export const ontologyEditorProcessor = defineProcessor(
    ONTOLOGY_EDITOR,
    OntologyEditorSchema.array(),
    async (input) => {
        const conceptIdList = await updateConceptList(input.payload);

        return { conceptIdList };
    },
);

export const OntologyEditorEvent = defineEventContract(ONTOLOGY_EDITOR, [
    {
        code: "SUCCEEDED",
        dataSchema: z.object({
            conceptIdList: z.uuid().array(),
        }),
    },
]);
