import { cpSync } from "node:fs";
import { fileURLToPath } from "node:url";

// npm workspaces may hoist PDF.js outside Angular's asset root.
const root = new URL("../", import.meta.resolve("pdfjs-dist/build/pdf.mjs"));
for (const path of ["build/pdf.worker.min.mjs", "wasm", "cmaps", "standard_fonts"]) {
    cpSync(
        fileURLToPath(new URL(path.startsWith("build/") ? `legacy/${path}` : path, root)),
        ".angular/pdfjs/" + path,
        { recursive: true },
    );
}
