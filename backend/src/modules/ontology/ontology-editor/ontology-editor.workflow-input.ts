import { EditListSchema } from "#app/modules/graph/graph-sync/concept-edit/concept-edit.task.js";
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
        const editList = await updateConceptList(input.payload);

        return { editList };
    },
);

export const OntologyEditorEvent = defineEventContract(ONTOLOGY_EDITOR, [
    {
        code: "SUCCEEDED",
        dataSchema: z.object({
            editList: EditListSchema,
        }),
    },
]);
