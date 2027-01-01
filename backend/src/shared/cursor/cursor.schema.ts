import { z } from "zod";

export const CursorDirectionSchema = z.enum(["NEXT", "PREVIOUS"]);

export const CursorQueryHashSchema = z.string().regex(/^[a-f0-9]{64}$/);

export const CursorExpirationSchema = z.int().positive();

export type CursorDirection = z.infer<typeof CursorDirectionSchema>;
