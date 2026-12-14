import { z } from "zod";

export function parseConceptMetadata(text: string) {
    if (!text.trim()) return { valid: true, value: undefined };
    try {
        const value: unknown = JSON.parse(text);
        const result = z.json().safeParse(value);
        return { valid: result.success, value: result.data };
    } catch {
        return { valid: false, value: undefined };
    }
}
