import { createRouter } from "#app/infrastructure/http/router.js";

import { publishWorkflow } from "#app/workflow/index.js";

import { ONTOLOGY_EDITOR } from "../ontology-editor.workflow-input.js";
import { WORKFLOW_TYPE } from "../workflow/ontology-editor.machine.js";
import { route } from "./edit.route.js";

export const ontologyEditorRouter = createRouter().openapi(route, async (c) => {
    const payload = c.req.valid("json");

    const workflowId = await publishWorkflow({
        workflowType: WORKFLOW_TYPE,
        operation: ONTOLOGY_EDITOR,
        payload: [payload],
    });

    return c.json({ workflowId }, 202);
});
