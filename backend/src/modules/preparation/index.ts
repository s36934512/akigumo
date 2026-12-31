import { analysisMachine, analysisProcessor } from "./analysis.workflow.js";
import { candidateRouter } from "./candidate/candidate.handler.js";
import {
    extractionMachine,
    extractionProcessor,
} from "./extraction.workflow.js";
import { preparationRouter } from "./preparation.handler.js";
import {
    analysisWorkflowType,
    extractionWorkflowType,
} from "./preparation.schema.js";

export { listFileCandidates } from "./candidate/candidate.service.js";
export {
    analyzeStagedFile,
    type FileAnalysis,
    type StagedFile,
} from "./preparation.analysis.js";
export { type PreparedTree, prepareZipTree } from "./preparation.extract.js";
export {
    enqueueAnalysis,
    getPreparationStatus,
} from "./preparation.store.js";
export { recoverPreparationTasks } from "./preparation.worker.js";

export const capability = {
    workflows: [
        { workflowType: analysisWorkflowType, machine: analysisMachine },
        { workflowType: extractionWorkflowType, machine: extractionMachine },
    ],
    processors: [analysisProcessor, extractionProcessor],
    routes: [preparationRouter, candidateRouter],
};
