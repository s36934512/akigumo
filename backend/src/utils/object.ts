export function isPlainObject(
    value: unknown,
): value is Record<string, unknown> {
    if (typeof value !== "object" || value === null) {
        return false;
    }

    const prototype = Object.getPrototypeOf(value);

    return prototype === Object.prototype || prototype === null;
}

export function canonicalizeValue(value: unknown): unknown {
    if (Array.isArray(value)) {
        return value.map(canonicalizeValue);
    }

    if (isPlainObject(value)) {
        return Object.fromEntries(
            Object.keys(value)
                .sort()
                .map((key) => [key, canonicalizeValue(value[key])]),
        );
    }

    return value;
}
