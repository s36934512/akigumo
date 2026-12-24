import { syncSearchEntity } from "./search-sync-handler.js";
import {
    SearchSyncWorker,
    type SearchSyncWorkerOptions,
} from "./search-sync-worker.js";

export function createSearchSyncWorker(
    logger: SearchSyncWorkerOptions["logger"],
): SearchSyncWorker {
    return new SearchSyncWorker({
        sync: syncSearchEntity,
        logger,
    });
}
