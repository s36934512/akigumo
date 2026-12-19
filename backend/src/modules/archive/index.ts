import { capability as archiveAttachCapability } from "./archive-attach/index.js";
import { capability as archiveByConceptCapability } from "./archive-by-concept/index.js";
import { capability as archiveByIdCapability } from "./archive-by-id/index.js";
import { capability as archiveConceptCapability } from "./archive-concept/index.js";
import { capability as archiveConceptPairCapability } from "./archive-concept-pair/index.js";
import { capability as archiveConceptRemoveCapability } from "./archive-concept-remove/index.js";
import { capability as archiveCoverCapability } from "./archive-cover/index.js";
import { capability as archiveCreateCapability } from "./archive-create/index.js";
import { capability as archiveDeleteCapability } from "./archive-delete/index.js";
import { capability as archiveIntegrationCapability } from "./archive-integration/index.js";
import { capability as archiveOrderCapability } from "./archive-order/index.js";
import { capability as archiveParentsCapability } from "./archive-parents/index.js";
import { capability as archiveQueryCapability } from "./archive-query/index.js";
import { capability as archiveReorderCapability } from "./archive-reorder/index.js";
import { capability as archiveRestoreCapability } from "./archive-restore/index.js";
import { capability as archiveTrashCapability } from "./archive-trash/index.js";
import { capability as archiveUploadCapability } from "./archive-upload/index.js";

export const capabilityList = [
    archiveCoverCapability,
    archiveAttachCapability,
    archiveByConceptCapability,
    archiveByIdCapability,
    archiveConceptCapability,
    archiveConceptPairCapability,
    archiveConceptRemoveCapability,
    archiveCreateCapability,
    archiveDeleteCapability,
    archiveIntegrationCapability,
    archiveOrderCapability,
    archiveParentsCapability,
    archiveQueryCapability,
    archiveReorderCapability,
    archiveRestoreCapability,
    archiveTrashCapability,
    archiveUploadCapability,
];
