import { ontologyEditorBatchRouter } from "./batch/batch.handler.js";
import { ontologyEditorRouter } from "./edit/edit.handler.js";
import { ontologyEditorProcessor } from "./ontology-editor.workflow-input.js";
import { machine, WORKFLOW_TYPE } from "./workflow/ontology-editor.machine.js";

export const capability = {
    workflows: [
        {
            workflowType: WORKFLOW_TYPE,
            machine,
        },
    ],

    processors: [ontologyEditorProcessor],

    routes: [ontologyEditorRouter, ontologyEditorBatchRouter],
};
