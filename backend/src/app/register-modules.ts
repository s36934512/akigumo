import type { HttpBindings } from "@hono/node-server";
import type { OpenAPIHono } from "@hono/zod-openapi";

import type { ProcessorDefinition } from "#app/kernel/execution/processor.js";
import { registerProcessor } from "#app/kernel/index.js";
import { capability as archiveAttachCapability } from "#app/modules/archive/archive-attach/index.js";
import { capability as archiveByConceptCapability } from "#app/modules/archive/archive-by-concept/index.js";
import { capability as archiveByIdCapability } from "#app/modules/archive/archive-by-id/index.js";
import { capability as archiveConceptCapability } from "#app/modules/archive/archive-concept/index.js";
import { capability as archiveConceptPairCapability } from "#app/modules/archive/archive-concept-pair/index.js";
import { capability as archiveConceptRemoveCapability } from "#app/modules/archive/archive-concept-remove/index.js";
import { capability as archiveCreateCapability } from "#app/modules/archive/archive-create/index.js";
import { capability as archiveDeleteCapability } from "#app/modules/archive/archive-delete/index.js";
import { capability as archiveIntegrationCapability } from "#app/modules/archive/archive-integration/index.js";
import { capability as archiveOrderCapability } from "#app/modules/archive/archive-order/index.js";
import { capability as archiveQueryCapability } from "#app/modules/archive/archive-query/index.js";
import { capability as archiveReorderCapability } from "#app/modules/archive/archive-reorder/index.js";
import { capability as archiveRestoreCapability } from "#app/modules/archive/archive-restore/index.js";
import { capability as archiveTrashCapability } from "#app/modules/archive/archive-trash/index.js";
import { capability as archiveUploadCapability } from "#app/modules/archive/archive-upload/index.js";
import { capability as graphResultCapability } from "#app/modules/graph/graph-result/index.js";
import { capability as ontologyDeleteCapability } from "#app/modules/ontology/ontology-delete/index.js";
import { capability as ontologyEditorCapability } from "#app/modules/ontology/ontology-editor/index.js";
import { capability as ontologyPairCapability } from "#app/modules/ontology/ontology-pair/index.js";
import { capability as ontologyRegistryCapability } from "#app/modules/ontology/ontology-registry/index.js";
import { capability as ontologyRelationshipCapability } from "#app/modules/ontology/ontology-relationship/index.js";
import { capability as ontologyResolverCapability } from "#app/modules/ontology/ontology-resolver/index.js";
import { capability as searchCapability } from "#app/modules/search/index.js";
import { capability as statisticsOverviewCapability } from "#app/modules/statistics/statistics-overview/index.js";
import { capability as systemArchiveServeCapability } from "#app/modules/system/archive/index.js";
import { capability as systemWorkflowBootstrapCapability } from "#app/modules/system/workflow-bootstrap/index.js";
import {
    registerWorkflow,
    type WorkflowDefinition,
} from "#app/workflow/index.js";

type ModuleCapability = {
    workflows?: WorkflowDefinition[];
    processors?: ProcessorDefinition[];
    routes?: OpenAPIHono<{ Bindings: HttpBindings }>[];
};

const capabilityList: ModuleCapability[] = [
    archiveAttachCapability,
    archiveByConceptCapability,
    archiveByIdCapability,
    archiveConceptCapability,
    archiveConceptPairCapability,
    archiveConceptRemoveCapability,
    archiveCreateCapability,
    archiveDeleteCapability,
    archiveIntegrationCapability,
    archiveOrderCapability,
    archiveQueryCapability,
    archiveReorderCapability,
    archiveRestoreCapability,
    archiveTrashCapability,
    archiveUploadCapability,
    graphResultCapability,
    ontologyDeleteCapability,
    ontologyEditorCapability,
    ontologyPairCapability,
    ontologyRegistryCapability,
    ontologyRelationshipCapability,
    ontologyResolverCapability,
    searchCapability,
    statisticsOverviewCapability,
    systemArchiveServeCapability,
    systemWorkflowBootstrapCapability,
];

export function registerModuleRuntime() {
    for (const capability of capabilityList) {
        for (const workflow of capability.workflows ?? []) {
            registerWorkflow(workflow);
        }

        for (const processor of capability.processors ?? []) {
            registerProcessor(processor);
        }
    }
}

export function registerModules(app: OpenAPIHono<{ Bindings: HttpBindings }>) {
    for (const capability of capabilityList) {
        for (const route of capability.routes ?? []) {
            app.route("/", route);
        }
    }
}
