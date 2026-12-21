import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";

const source = await readFile(
  new URL("../src/features/market/services/vixHistory.ts", import.meta.url),
  "utf8",
);
const code = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

test("caches VIX history for matching ranges", async () => {
  let requests = 0;
  let stored;
  const exports = {};
  const now = Date.parse("2026-12-21T00:00:00Z");
  runInNewContext(code, {
    exports,
    Date: class extends Date { static now() { return now; } },
    localStorage: {
      getItem: () => stored,
      setItem: (_key, value) => { stored = value; },
    },
    require: name => {
      if (name === "../providers/eodhdHistoryProvider") return {
        fetchEodhdHistory: async () => {
          requests++;
          return [
            { time: "2026-01-01", close: 18 },
            { time: "2026-06-01", close: 20 },
            { time: "2026-12-18", close: 17 },
          ];
        },
      };
      throw new Error(name);
    },
  });
  const first = await exports.getVixHistory("2026-01-01", "2026-12-18");
  const second = await exports.getVixHistory("2026-06-01", "2026-12-18");
  assert.equal(requests, 1);
  assert.equal(first.length, 3);
  assert.equal(second.length, 2);
  assert.ok(JSON.parse(stored).updatedAt);
});
