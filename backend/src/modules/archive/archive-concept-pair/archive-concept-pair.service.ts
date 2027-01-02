import { publishConceptWorkflow } from "../archive-concept/archive-concept.service.js";

import { prepareArchiveConceptPair } from "./archive-concept-pair.preparation.js";
import type { ArchiveConceptPair } from "./archive-concept-pair.schema.js";
import { ARCHIVE_CONCEPT_PAIR } from "./archive-concept-pair.workflow-input.js";
import { WORKFLOW_TYPE } from "./workflow/archive-concept-pair.machine.js";

export async function publishArchiveConceptPair(input: ArchiveConceptPair[]) {
    const { conceptList, taskList } = prepareArchiveConceptPair(input);

    const archiveIdList = taskList.map((item) => item.targetId);

    const conceptIdList = taskList.flatMap((item) =>
        item.conceptPairList.flatMap((pair) => [
            pair.keyConceptId,
            ...pair.valueConceptIdList,
        ]),
    );

    return publishConceptWorkflow(
        WORKFLOW_TYPE,
        ARCHIVE_CONCEPT_PAIR,
        conceptList,
        archiveIdList,
        conceptIdList,
        { taskList },
    );
}
