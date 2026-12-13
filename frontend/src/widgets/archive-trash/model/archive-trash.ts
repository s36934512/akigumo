import type { z } from "zod";

import type { PostApiV1ArchiveTrashQuery200 } from "#app/shared/api/generated-zod/model";

export type ArchiveTrashResponse = Extract<
    z.infer<typeof PostApiV1ArchiveTrashQuery200>,
    { type: "TRASH" }
>;
