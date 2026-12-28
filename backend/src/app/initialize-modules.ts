import { initializeArchiveSearchIndex } from "#app/modules/search/index/archive/archive-index.settings.js";
import { initializeConceptSearchIndex } from "#app/modules/search/index/ontology/ontology-index.settings.js";

export async function initializeModules(): Promise<void> {
    await initializeArchiveSearchIndex();
    await initializeConceptSearchIndex();
}
