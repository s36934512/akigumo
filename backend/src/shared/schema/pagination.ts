import { z } from "zod";

export const PaginationQuerySchema = z.object({
    page: z.int().min(1).default(1),
    pageSize: z.int().min(1).max(100).default(30),
});

export type PaginationQuery = z.infer<typeof PaginationQuerySchema>;

export const PaginationSchema = z.object({
    page: z.int(),
    pageSize: z.int(),
    total: z.int(),
    totalPage: z.int(),
    hasNextPage: z.boolean(),
});
