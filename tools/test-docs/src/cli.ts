import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { commandList, runWorkflow } from "./workflow.ts";

try {
    const { values, positionals } = parseArgs({
        allowPositionals: true,
        options: {
            project: { type: "string" },
            file: { type: "string" },
            name: { type: "string" },
            help: { type: "boolean" },
        },
    });
    if (values.help || positionals.length !== 1) {
        console.log(
            "npm run docs -- <" +
                commandList.join("|") +
                "> [--project frontend|backend] [--file 路徑片段] [--name 名稱片段]",
        );
        if (!values.help) process.exitCode = 2;
    } else {
        process.exitCode = runWorkflow(
            resolve(import.meta.dirname, "../../.."),
            positionals[0],
            values,
            (value) => console.log(JSON.stringify(value, null, 2)),
        );
    }
} catch (error) {
    console.error(error);
    process.exitCode = 2;
}
