import { capability as systemArchiveServeCapability } from "#app/modules/system/archive/index.js";
import { capability as systemWorkflowBootstrapCapability } from "#app/modules/system/workflow-bootstrap/index.js";

export const capabilityList = [
    systemArchiveServeCapability,
    systemWorkflowBootstrapCapability,
];
