import type { HttpBindings } from "@hono/node-server";
import type { OpenAPIHono } from "@hono/zod-openapi";

import type { ProcessorDefinition } from "#app/kernel/execution/processor.js";
import { registerProcessor } from "#app/kernel/index.js";
import { capabilityList as activityCapabilityList } from "#app/modules/activity/index.js";
import { capabilityList as archiveCapabilityList } from "#app/modules/archive/index.js";
import { capabilityList as graphCapabilityList } from "#app/modules/graph/index.js";
import { capabilityList as ontologyCapabilityList } from "#app/modules/ontology/index.js";
import { capabilityList as recommendationCapabilityList } from "#app/modules/recommendation/index.js";
import { capability as searchCapability } from "#app/modules/search/index.js";
import { capabilityList as statisticsCapabilityList } from "#app/modules/statistics/index.js";
import { capabilityList as systemCapabilityList } from "#app/modules/system/index.js";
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
    ...archiveCapabilityList,
    ...activityCapabilityList,
    ...graphCapabilityList,
    ...ontologyCapabilityList,
    ...recommendationCapabilityList,
    searchCapability,
    ...statisticsCapabilityList,
    ...systemCapabilityList,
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
