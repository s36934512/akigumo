import { meilisearchClient } from "#app/infrastructure/meilisearch/client.js";
import { waitForSearchTask } from "#app/infrastructure/meilisearch/task.js";

import type { ConceptSearchDocument } from "./ontology-index.document.js";
import { conceptSearchIndex } from "./ontology-index.handle.js";

export async function upsertConceptSearchDocument(
    document: ConceptSearchDocument,
): Promise<void> {
    await upsertConceptSearchDocumentBatch([document]);
}

export async function upsertConceptSearchDocumentBatch(
    documentList: ConceptSearchDocument[],
): Promise<void> {
    if (documentList.length === 0) {
        return;
    }

    const task = await conceptSearchIndex.addDocuments(documentList);

    await waitForSearchTask(task.taskUid);
}

export async function deleteConceptSearchDocument(id: string): Promise<void> {
    await deleteConceptSearchDocumentBatch([id]);
}

export async function deleteConceptSearchDocumentBatch(
    idList: string[],
): Promise<void> {
    if (idList.length === 0) {
        return;
    }

    const task = await conceptSearchIndex.deleteDocuments(idList);

    await meilisearchClient.tasks.waitForTask(task.taskUid);
}

export async function searchConcept(
    query: string,
    options: {
        limit: number;
        offset: number;
        attributesToSearchOn?: string[];
    },
) {
    return conceptSearchIndex.search<ConceptSearchDocument>(query, options);
}
