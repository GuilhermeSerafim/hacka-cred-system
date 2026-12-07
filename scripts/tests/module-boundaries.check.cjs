const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { spawnSync } = require("node:child_process");
const { analyze } = require("../module-boundaries.cjs");

function project(t, files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "dupla7-mod02-"));
  t.after(() => fs.rmSync(root, { recursive: true }));
  const fixture = {
    "packages/conta/package.json": '{"name":"@dupla7/conta"}',
    "packages/cartao/package.json": '{"name":"@dupla7/cartao"}',
    ...files,
  };
  for (const [file, contents] of Object.entries(fixture)) {
    const target = path.join(root, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, contents);
  }
  return root;
}

test("derives real edges and ignores comments, external libraries and internal files", (t) => {
  const root = project(t, {
    "app/conta.tsx": "export { AccountScreen } from '@dupla7/conta';",
    "lib/federation/embedded.ts": "export { CardScreen } from '../../packages/cartao';",
    "federation/remote.ts": "import { CardScreen } from '@dupla7/cartao';",
    "packages/conta/index.ts": "import './account'; import 'react'; // import '@dupla7/cartao';",
  });
  const { edges, violations } = analyze(root);
  assert.deepEqual(edges, [["app", "cartao"], ["app", "conta"], ["remote", "cartao"]]);
  assert.deepEqual(violations, []);
});

for (const [from, to] of [["conta", "cartao"], ["cartao", "conta"]]) {
  test(`blocks named and relative imports from ${from} into ${to}`, (t) => {
    const root = project(t, {
      [`packages/${from}/src/direct.ts`]: `import type { Contract } from '@dupla7/${to}/types';`,
      [`packages/${from}/src/relative.ts`]: `export { screen } from '../../${to}';`,
      [`packages/${from}/src/lazy.ts`]: `const load = () => import('../../${to}/index');`,
      [`packages/${from}/src/legacy.js`]: `const screen = require('@dupla7/${to}');`,
    });
    const { edges, violations } = analyze(root);
    assert.deepEqual(edges, [[from, to]]);
    assert.equal(violations.length, 4);
    assert.ok(violations.every(v => v.from === from && v.to === to && v.line === 1));
  });
}

test("blocks imports of host code as well as a declared package dependency without an import", (t) => {
  const root = project(t, {
    "packages/conta/index.ts": "import { session } from '../../contexts/session';",
    "packages/cartao/package.json": '{"name":"@dupla7/cartao","dependencies":{"@dupla7/conta":"*"}}',
  });
  assert.equal(analyze(root).violations.length, 2);
});

test("CLI rejects both cross-domain imports with source locations and a failing exit code", (t) => {
  const root = project(t, {
    "packages/conta/index.ts": "import '@dupla7/cartao';",
    "packages/cartao/index.ts": "export * from '../conta';",
  });
  const script = require.resolve("../module-boundaries.cjs");
  const cli = spawnSync(process.execPath, [script, root], { encoding: "utf8" });
  assert.equal(cli.status, 1);
  assert.match(cli.stderr, /packages\/conta\/index.ts:1 — conta → cartao/);
  assert.match(cli.stderr, /packages\/cartao\/index.ts:1 — cartao → conta/);
});
