import { waitForSearchTask } from "#app/infrastructure/meilisearch/task.js";

import type { ArchiveSearchDocument } from "./archive-index.document.js";
import { archiveSearchIndex } from "./archive-index.handle.js";

export async function upsertArchiveSearchDocument(
    document: ArchiveSearchDocument,
): Promise<void> {
    await upsertArchiveSearchDocumentBatch([document]);
}

export async function upsertArchiveSearchDocumentBatch(
    documentList: ArchiveSearchDocument[],
): Promise<void> {
    if (documentList.length === 0) {
        return;
    }

    const task = await archiveSearchIndex.addDocuments(documentList);

    await waitForSearchTask(task.taskUid);
}

export async function deleteArchiveSearchDocument(id: string): Promise<void> {
    await deleteArchiveSearchDocumentBatch([id]);
}

export async function deleteArchiveSearchDocumentBatch(
    idList: string[],
): Promise<void> {
    if (idList.length === 0) {
        return;
    }

    const task = await archiveSearchIndex.deleteDocuments(idList);

    await waitForSearchTask(task.taskUid);
}

export async function searchArchive(
    query: string,
    options: {
        limit: number;
        offset: number;
        showMatchesPosition?: boolean;
    },
) {
    return archiveSearchIndex.search<ArchiveSearchDocument>(query, options);
}
