import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, posix } from "node:path";
import ts from "typescript";

export function hashContent(value: unknown) {
    return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

export function scanProject(root: string) {
    const fileList: string[] = [];
    function visitDirectory(path: string) {
        if (!existsSync(join(root, path))) return;
        for (const entry of readdirSync(join(root, path), {
            withFileTypes: true,
        })) {
            const name = `${path}/${entry.name}`;
            if (
                entry.isDirectory() &&
                ![
                    "node_modules",
                    "dist",
                    "coverage",
                    ".angular",
                    ".git",
                ].includes(entry.name)
            )
                visitDirectory(name);
            if (entry.isFile() && /\.(spec|test)\.[cm]?[jt]sx?$/.test(name))
                fileList.push(name);
        }
    }
    visitDirectory("frontend");
    visitDirectory("backend");
    return fileList.sort();
}

// Include tree structure (e.g. return followed by a newline), omit layout trivia.
export function hashNode(node: ts.Node) {
    const tokenList: (number | string)[] = [];
    function visitNode(current: ts.Node) {
        if (
            [ts.SyntaxKind.CommaToken, ts.SyntaxKind.SemicolonToken].includes(
                current.kind,
            )
        )
            return;
        tokenList.push(current.kind);
        const childList = current.getChildren();
        if (!childList.length)
            tokenList.push(
                ts.isStringLiteralLike(current)
                    ? current.text
                    : current.getText(),
            );
        else childList.forEach(visitNode);
        tokenList.push(-1);
    }
    visitNode(node);
    return hashContent(tokenList);
}

export function createDependencyResolver(root: string) {
    const hashMap = new Map<string, string>();
    return (filePath: string, request: string) => {
        const project = filePath.split("/")[0];
        const base = request.startsWith(".")
            ? posix.join(posix.dirname(filePath), request)
            : request
                  .replace(/^#app\//, `${project}/src/`)
                  .replace(
                      /^#generated\//,
                      project +
                          "/src/" +
                          (project === "frontend"
                              ? "shared/api/"
                              : "generated/"),
                  );
        if (!base.startsWith(`${project}/`) || posix.normalize(base) !== base)
            return {};
        const stem = base.replace(/\.js$/, "");
        const target = [
            `${stem}.ts`,
            `${stem}.tsx`,
            base,
            `${stem}/index.ts`,
            `${stem}.js`,
        ].find((path) =>
            statSync(join(root, path), { throwIfNoEntry: false })?.isFile(),
        );
        if (!target) return {};
        if (!hashMap.has(target)) {
            const source = readFileSync(join(root, target), "utf8");
            hashMap.set(
                target,
                /\.[cm]?[jt]sx?$/.test(target)
                    ? hashNode(
                          ts.createSourceFile(
                              target,
                              source,
                              ts.ScriptTarget.Latest,
                              true,
                          ),
                      )
                    : hashContent(source),
            );
        }
        return { target, hash: hashMap.get(target) };
    };
}

// Bind local symbols only. Never load a project, plugin or imported module.
export function parseSource(filePath: string, source: string) {
    const file = ts.createSourceFile(
        filePath,
        source,
        ts.ScriptTarget.Latest,
        true,
    );
    const options = { noResolve: true, noLib: true, types: [], allowJs: true };
    const host = ts.createCompilerHost(options);
    host.getSourceFile = (name) => (name === filePath ? file : undefined);
    const program = ts.createProgram([filePath], options, host);
    const checker = program.getTypeChecker();
    function findDeclaration(node: ts.Identifier) {
        const symbol =
            ts.isShorthandPropertyAssignment(node.parent) &&
            node.parent.name === node
                ? checker.getShorthandAssignmentValueSymbol(node.parent)
                : checker.getSymbolAtLocation(node);
        return symbol?.valueDeclaration ?? symbol?.declarations?.[0];
    }
    return {
        file,
        findDeclaration,
        diagnosticList: program.getSyntacticDiagnostics(file),
    };
}

export function readLiteral(
    node: ts.Node,
    resolve: ReturnType<typeof parseSource>["findDeclaration"],
    seen = new Set<ts.Node>(),
): unknown {
    if (seen.has(node) || seen.size > 32) return undefined;
    const next = (item: ts.Node) =>
        readLiteral(item, resolve, new Set(seen).add(node));
    if (
        ts.isParenthesizedExpression(node) ||
        ts.isAsExpression(node) ||
        ts.isSatisfiesExpression(node) ||
        ts.isTypeAssertionExpression(node)
    )
        return next(node.expression);
    if (ts.isStringLiteralLike(node)) return node.text;
    if (ts.isNumericLiteral(node))
        return Number.isFinite(Number(node.text))
            ? Number(node.text)
            : undefined;
    if (
        ts.isPrefixUnaryExpression(node) &&
        node.operator === ts.SyntaxKind.MinusToken &&
        ts.isNumericLiteral(node.operand)
    ) {
        const value = next(node.operand);
        return typeof value === "number" ? -value : undefined;
    }
    if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
    if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
    if (node.kind === ts.SyntaxKind.NullKeyword) return null;
    if (ts.isIdentifier(node)) {
        const decl = resolve(node);
        if (
            decl &&
            ts.isVariableDeclaration(decl) &&
            decl.initializer &&
            decl.parent.flags & ts.NodeFlags.Const
        )
            return next(decl.initializer);
    }
    if (ts.isArrayLiteralExpression(node)) {
        const valueList = node.elements.map(next);
        return valueList.includes(undefined) ? undefined : valueList;
    }
    if (ts.isObjectLiteralExpression(node)) {
        const valueMap: Record<string, unknown> = Object.create(null);
        for (const property of node.properties) {
            if (
                !ts.isPropertyAssignment(property) &&
                !ts.isShorthandPropertyAssignment(property)
            )
                return undefined;
            if (
                !ts.isIdentifier(property.name) &&
                !ts.isStringLiteralLike(property.name) &&
                !ts.isNumericLiteral(property.name)
            )
                return undefined;
            const value = next(
                ts.isPropertyAssignment(property)
                    ? property.initializer
                    : property.name,
            );
            if (value === undefined || property.name.text === "__proto__")
                return undefined;
            valueMap[property.name.text] = value;
        }
        return valueMap;
    }
    return undefined;
}
