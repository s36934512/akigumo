import { getSearchIndex } from "#app/infrastructure/meilisearch/index.js";

export const archiveSearchIndex = getSearchIndex("archives");
