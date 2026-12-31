import { z } from "zod";

const transferMetadata = z.strictObject({
    transferId: z.uuid().toLowerCase(),
    batchItemId: z.uuid().toLowerCase(),
});

export const transferIdentity = z
    .object({
        id: z.uuidv4(),
        metadata: transferMetadata,
    })
    .transform(({ id, metadata }) => ({ ...metadata, tusId: id }));

export type TransferIdentity = z.infer<typeof transferIdentity>;

export const transferFile = z
    .object({
        storage: z.object({
            type: z.literal("file"),
            path: z.string().min(1),
        }),
        size: z.int().nonnegative(),
        offset: z.int().nonnegative(),
    })
    .refine(({ size, offset }) => offset <= size);

export type TransferFile = z.infer<typeof transferFile>;
