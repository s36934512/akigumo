import type { HttpBindings } from "@hono/node-server";
import type { OpenAPIHono } from "@hono/zod-openapi";

import type { ProcessorDefinition } from "#app/kernel/execution/processor.js";
import { registerProcessor } from "#app/kernel/index.js";
import { capabilityList as activityCapabilityList } from "#app/modules/activity/index.js";
import { capabilityList as archiveCapabilityList } from "#app/modules/archive/index.js";
import { capabilityList as graphCapabilityList } from "#app/modules/graph/index.js";
import { capabilityList as ontologyCapabilityList } from "#app/modules/ontology/index.js";
import { capability as planCapability } from "#app/modules/plan/index.js";
import { capability as preparationCapability } from "#app/modules/preparation/index.js";
import { capabilityList as recommendationCapabilityList } from "#app/modules/recommendation/index.js";

import { createStagingCapability } from "#app/modules/staging/index.js";
// import { capability as searchCapability } from "#app/modules/search/index.js";
// import { capabilityList as statisticsCapabilityList } from "#app/modules/statistics/index.js";
import { rawCapability } from "#app/modules/system/archive/index.js";
import { capability as uploadCapability } from "#app/modules/upload/index.js";
import {
    registerWorkflow,
    type WorkflowDefinition,
} from "#app/workflow/index.js";
import { stagingLifecycle } from "./staging-lifecycle.js";

type ModuleCapability = {
    workflows?: WorkflowDefinition[];
    processors?: ProcessorDefinition[];
    routes?: OpenAPIHono<{ Bindings: HttpBindings }>[];
};

const capabilityList: ModuleCapability[] = [
    ...archiveCapabilityList,
    createStagingCapability(stagingLifecycle),
    uploadCapability,
    preparationCapability,
    planCapability,
    // ...activityCapabilityList,
    ...graphCapabilityList,
    // ...ontologyCapabilityList,
    // ...recommendationCapabilityList,
    // searchCapability,
    // ...statisticsCapabilityList,
    rawCapability,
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
