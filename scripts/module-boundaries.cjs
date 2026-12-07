const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const hostDirectories = ["app", "components", "contexts", "features", "hooks", "lib", "providers", "src"];
const excludedDirectories = new Set(["__tests__", "node_modules", "dist", "build", "coverage", ".expo"]);

function* sources(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory() && !excludedDirectories.has(entry.name)) yield* sources(file);
    if (entry.isFile() && /\.[cm]?[jt]sx?$/.test(entry.name) && !/\.(test|spec)\./.test(entry.name)) yield file;
  }
}

function forEachImport(file, visit) {
  const source = ts.createSourceFile(file, fs.readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
  function walk(node) {
    let specifier;
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      specifier = node.moduleSpecifier;
    } else if (ts.isExternalModuleReference(node)) {
      specifier = node.expression;
    } else if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
      (ts.isIdentifier(node.expression) && node.expression.text === "require"))) {
      specifier = node.arguments[0];
    } else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) {
      specifier = node.argument.literal;
    }
    if (specifier && ts.isStringLiteralLike(specifier)) {
      const { line } = source.getLineAndCharacterOfPosition(specifier.getStart(source));
      visit(specifier.text, line + 1);
    }
    ts.forEachChild(node, walk);
  }
  walk(source);
}

function analyze(root) {
  root = path.resolve(root);
  const owners = new Map(hostDirectories.map(dir => [dir, "app"]));
  owners.set("federation", "remote");
  const packages = ["conta", "cartao"].map(domain => {
    const dir = "packages/" + domain;
    const manifest = JSON.parse(fs.readFileSync(path.join(root, dir, "package.json"), "utf8"));
    owners.set(dir, domain);
    return { domain, dir, manifest };
  });
  const nodes = new Set(packages.map(p => p.domain));
  const connections = new Map();
  const violations = [];
  function ownerOf(file) {
    const relative = path.relative(root, file).split(path.sep).join("/");
    for (const [dir, owner] of owners) {
      if (relative === dir || relative.startsWith(dir + "/")) return owner;
    }
  }
  function record(from, file, specifier, line) {
    let to = packages.find(({ manifest }) => specifier === manifest.name ||
      specifier.startsWith(manifest.name + "/"))?.domain;
    if (specifier.startsWith(".")) to = ownerOf(path.resolve(path.dirname(file), specifier));
    if (!to || from === to) return;
    connections.set(from + "/" + to, [from, to]);
    if (packages.some(p => p.domain === from)) {
      violations.push({ from, to, file: path.relative(root, file).split(path.sep).join("/"), line, specifier });
    }
  }
  for (const { domain, dir, manifest } of packages) {
    for (const field of ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies"]) {
      for (const dep of Object.keys(manifest[field] ?? {})) {
        record(domain, path.join(root, dir, "package.json"), dep, undefined);
      }
    }
  }
  for (const [dir, owner] of owners) {
    const target = path.join(root, dir);
    if (!fs.existsSync(target)) continue;
    nodes.add(owner);
    for (const file of sources(target)) {
      forEachImport(file, (specifier, line) => record(owner, file, specifier, line));
    }
  }
  const edges = [...connections.keys()].sort().map(key => connections.get(key));
  return { nodes: [...nodes].sort(), edges, violations };
}

if (require.main === module) {
  const { nodes, edges, violations } = analyze(process.argv[2] ?? path.resolve(module.path, ".."));
  console.log("graph LR");
  for (const node of nodes) console.log("  " + node);
  for (const [from, to] of edges) console.log("  " + from + " --> " + to);
  for (const { file, line, from, to, specifier } of violations) {
    console.error(`${file}${line ? ":" + line : ""} — ${from} → ${to} (${specifier})`);
  }
  if (violations.length) process.exitCode = 1;
}

module.exports = { analyze };
