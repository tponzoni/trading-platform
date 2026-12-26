import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";

const source = await readFile(
  new URL("../src/shared/services/storage/workspaceService.ts", import.meta.url),
  "utf8",
);
const code = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

function createService(value) {
  const values = new Map([["workspace", value]]);
  const storage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, next) => { values.set(key, next); },
  };
  const fallback = {
    portfolioId: "default",
    portfolios: [{ id: "default", symbols: [], symbolOrder: [] }],
    symbolNotes: [],
    quote: undefined,
  };
  const exports = {};
  runInNewContext(code, {
    exports,
    localStorage: storage,
    console: { error() {} },
    require: name => {
      if (name === "../../../features/workspace/defaults") {
        return { DEFAULT_WORKSPACE: fallback };
      }
      throw new Error(name);
    },
  });
  return {
    service: exports,
    getValue: () => values.get("workspace"),
    getBackup: () => values.get("workspaceRecoveryBackup"),
    fallback,
  };
}

test("restores a default workspace instead of crashing on invalid JSON", () => {
  const { service, getValue, getBackup, fallback } = createService("{broken");
  assert.equal(service.loadWorkspace().portfolioId, fallback.portfolioId);
  assert.equal(getValue(), "{broken");
  assert.equal(JSON.parse(getBackup()).original, "{broken");
});

test("loads valid workspaces and repairs missing symbol notes", () => {
  const { service } = createService(JSON.stringify({
    portfolioId: "saved",
    portfolios: [{ id: "saved" }],
  }));
  const workspace = service.loadWorkspace();
  assert.equal(workspace.portfolioId, "saved");
  assert.deepEqual([...workspace.symbolNotes], []);
});
