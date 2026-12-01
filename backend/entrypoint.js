import { spawn } from "node:child_process";

const required = [
    "POSTGRES_USER",
    "POSTGRES_PASSWORD",
    "POSTGRES_DB",
];

for (const key of required) {
    if (!process.env[key]) {
        throw new Error(`Missing required environment variable: ${key}`);
    }
}

const username = encodeURIComponent(process.env.POSTGRES_USER);
const password = encodeURIComponent(process.env.POSTGRES_PASSWORD);
const database = encodeURIComponent(process.env.POSTGRES_DB);

const host = process.env.POSTGRES_HOST || "postgres";
const port = process.env.POSTGRES_PORT || "5432";

process.env.DATABASE_URL =
    `postgresql://${username}:${password}@${host}:${port}/${database}?schema=public`;

const [command, ...args] = process.argv.slice(2);

if (!command) {
    throw new Error("No command specified");
}

const child = spawn(command, args, {
    stdio: "inherit",
    env: process.env,
});

const signalHandler = new Map();

for (const signal of ["SIGTERM", "SIGINT"]) {
    const handler = () => {
        if (child.exitCode === null && child.signalCode === null) {
            child.kill(signal);
        }
    };

    signalHandler.set(signal, handler);
    process.on(signal, handler);
}

child.on("error", (error) => {
    console.error("Failed to start process:", error);
    process.exitCode = 1;
});

child.on("close", (code, signal) => {
    if (signal) {
        // Restore the default signal behavior before forwarding it.
        for (const [name, handler] of signalHandler) {
            process.removeListener(name, handler);
        }

        process.kill(process.pid, signal);
        return;
    }

    process.exitCode = code ?? 1;
});
