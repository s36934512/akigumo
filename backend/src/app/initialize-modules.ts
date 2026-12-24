import { initializeArchiveSearchIndex } from "#app/modules/search/index/archive/settings.js";
import { initializeConceptSearchIndex } from "#app/modules/search/index/ontology/settings.js";

export async function initializeModules(): Promise<void> {
    await initializeArchiveSearchIndex();
    await initializeConceptSearchIndex();
}
