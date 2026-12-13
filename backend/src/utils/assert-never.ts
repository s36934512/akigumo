export function assertNever(message: string): never {
    throw new Error(message);
}
