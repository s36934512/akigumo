import { execFile } from "node:child_process";
import { resolve } from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const EXECUTION_TIMEOUT_MS = 10 * 60 * 1000;
const MAX_BUFFER_BYTES = 10 * 1024 * 1024;

const SCRIPT_PATH = resolve(
    process.env.AKIGUMO_ROOT ?? "/workspace",
    "scripts/archive/extract_archive.py",
);

export interface ExtractArchiveOptions {
    archivePath: string;
    outputDir: string;
    maxBytes?: number;
    uploadZip?: boolean;
    signal?: AbortSignal;
}

export interface ExtractArchiveResult {
    success: true;
}

export async function extractArchiveWithPython({
    archivePath,
    outputDir,
    maxBytes,
    uploadZip,
    signal,
}: ExtractArchiveOptions): Promise<ExtractArchiveResult> {
    const pythonCommand =
        process.env.PYTHON_BIN ||
        (process.platform === "win32" ? "python" : "python3");

    let stdout: string;

    try {
        signal?.throwIfAborted();
        const execution = execFileAsync(
            pythonCommand,
            [
                SCRIPT_PATH,
                ...(uploadZip ? ["--upload-zip"] : []),
                archivePath,
                outputDir,
                ...(maxBytes !== undefined
                    ? ["--max-bytes", String(maxBytes)]
                    : []),
            ],
            {
                timeout: EXECUTION_TIMEOUT_MS,
                maxBuffer: MAX_BUFFER_BYTES,
                windowsHide: true,
                encoding: "utf8",
            },
        );
        // Wait for child exit before the worker removes the private output tree.
        const terminate = () => execution.child.kill();
        signal?.addEventListener("abort", terminate, { once: true });
        try {
            ({ stdout } = await execution);
            signal?.throwIfAborted();
        } finally {
            signal?.removeEventListener("abort", terminate);
        }
    } catch (error) {
        if (!(error instanceof Error)) throw error;
        const details = {
            code: "code" in error ? error.code : undefined,
            stderr: "stderr" in error && typeof error.stderr === "string" ? error.stderr : undefined,
            killed: "killed" in error && error.killed === true,
        };

        if (details.code === "ENOENT") {
            throw new Error(
                `Python executable or extraction script not found. ` +
                    `PYTHON_BIN=${pythonCommand}, script=${SCRIPT_PATH}`,
                { cause: error },
            );
        }

        if (details.killed) {
            throw new Error(
                `Archive extraction process timed out or was terminated: ` +
                    `${archivePath}`,
                { cause: error },
            );
        }

        const stderr = details.stderr?.trim();
        const exitCode = details.code ?? "unknown";

        throw new Error(
            [
                `Archive extraction failed.`,
                `Archive: ${archivePath}`,
                `Exit code: ${exitCode}`,
                stderr ? `stderr: ${stderr}` : undefined,
            ]
                .filter(Boolean)
                .join("\n"),
            { cause: error },
        );
    }

    let result: unknown;

    try {
        result = JSON.parse(stdout);
    } catch (error) {
        throw new Error("Python extraction script returned invalid JSON.", {
            cause: error,
        });
    }

    if (
        typeof result !== "object" ||
        result === null ||
        !("success" in result) ||
        result.success !== true
    ) {
        throw new Error(
            "Python extraction script returned an unexpected result.",
        );
    }

    return { success: true };
}
