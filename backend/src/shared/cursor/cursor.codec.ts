import { createHmac, timingSafeEqual } from "node:crypto";
import type { z } from "zod";

type CursorCodecOptions<T extends z.ZodType> = {
    schema: T;
    secret: string;
    scope: string;
};

export function createCursorCodec<T extends z.ZodType>({
    schema,
    secret,
    scope,
}: CursorCodecOptions<T>) {
    function sign(payload: string): Buffer {
        return createHmac("sha256", secret)
            .update(`${scope}:${payload}`)
            .digest();
    }

    function encode(input: z.input<T>): string {
        const payload = schema.parse(input);

        const encodedPayload = Buffer.from(
            JSON.stringify(payload),
            "utf8",
        ).toString("base64url");

        const signature = sign(encodedPayload).toString("base64url");

        return `${encodedPayload}.${signature}`;
    }

    function decode(cursor: string): z.output<T> | null {
        const [encodedPayload, signature, ...extraPart] = cursor.split(".");

        if (!encodedPayload || !signature || extraPart.length > 0) {
            return null;
        }

        const expectedSignature = sign(encodedPayload);
        const actualSignature = Buffer.from(signature, "base64url");

        if (
            actualSignature.toString("base64url") !== signature ||
            expectedSignature.length !== actualSignature.length ||
            !timingSafeEqual(expectedSignature, actualSignature)
        ) {
            return null;
        }

        let payload: unknown;

        try {
            payload = JSON.parse(
                Buffer.from(encodedPayload, "base64url").toString("utf8"),
            );
        } catch {
            return null;
        }

        const result = schema.safeParse(payload);

        return result.success ? result.data : null;
    }

    return {
        encode,
        decode,
    };
}

export function isCursorExpired(expiresAt: number): boolean {
    return expiresAt <= Date.now();
}
