import { ConceptAssociationSyncSchema } from "#app/modules/ontology/schema/index.js";

import { buildGraphOperation } from "../core/operation.js";
import { defineGraphSyncTask } from "../core/task.js";

export const conceptAssociationTask = defineGraphSyncTask({
    name: "concept-association",
    schema: ConceptAssociationSyncSchema,
    execute: async ({ conceptPool, associationList }) => {
        // A distinct payload also makes legacy workers reject mixed edits.
        if (associationList.some((item) => item.removeConceptIdList !== undefined)) {
            return buildGraphOperation("CONCEPT_ASSOCIATION", {
                changeList: associationList.map((item) => ({
                    archiveId: item.targetId,
                    addConceptIdList: item.conceptIdList,
                    removeConceptIdList: item.removeConceptIdList,
                })),
            });
        }
        return buildGraphOperation("CONCEPT_ASSOCIATION", {
            conceptPool: conceptPool.map(({ id, name }) => ({
                conceptId: id,
                conceptProps: { name },
            })),
            taskList: associationList,
        });
    },
});
