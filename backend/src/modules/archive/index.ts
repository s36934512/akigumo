import { capability as archiveAttachCapability } from "./archive-attach/index.js";
import { capability as archiveByConceptCapability } from "./archive-by-concept/index.js";
import { capability as archiveByIdCapability } from "./archive-by-id/index.js";
import { capability as archiveConceptCapability } from "./archive-concept/index.js";
import { capability as archiveConceptPairCapability } from "./archive-concept-pair/index.js";
import { capability as archiveCoverCapability } from "./archive-cover/index.js";
import { capability as archiveCreateCapability } from "./archive-create/index.js";
import { capability as archiveDeleteCapability } from "./archive-delete/index.js";
import { capability as archiveEditCapability } from "./archive-edit/index.js";
import { capability as archiveOrderCapability } from "./archive-order/index.js";
import { capability as archiveParentsCapability } from "./archive-parents/index.js";
import { capability as archiveQueryCapability } from "./archive-query/index.js";
import { capability as archiveReorderCapability } from "./archive-reorder/index.js";
import { capability as archiveRestoreCapability } from "./archive-restore/index.js";
import { capability as archiveTrashCapability } from "./archive-trash/index.js";

export const capabilityList = [
    archiveEditCapability,
    archiveAttachCapability,
    archiveByConceptCapability,
    archiveByIdCapability,
    archiveConceptCapability,
    archiveConceptPairCapability,
    archiveCoverCapability,
    archiveCreateCapability,
    archiveDeleteCapability,
    archiveOrderCapability,
    archiveParentsCapability,
    archiveQueryCapability,
    archiveReorderCapability,
    archiveRestoreCapability,
    archiveTrashCapability,
];
