import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

const source = await readFile(
  new URL("../src/features/portfolio/calculations/tigerCommission.ts", import.meta.url),
  "utf8",
);
const code = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const { estimateTigerCommission } = await import(
  `data:text/javascript;base64,${Buffer.from(code).toString("base64")}`
);

test("applies published Tiger ASX brokerage bands to entry and exit", () => {
  assert.deepEqual(estimateTigerCommission("CBA.AX", 10, 100, 110), {
    entry: 3, estimatedExit: 3, total: 6, currency: "AUD",
  });
  const large = estimateTigerCommission("BHP.AU", 1000, 11, 12);
  assert.equal(large.currency, "AUD");
  assert.equal(Number(large.entry.toFixed(2)), 3.3);
  assert.equal(Number(large.estimatedExit.toFixed(2)), 3.6);
  assert.equal(Number(large.total.toFixed(2)), 6.9);
});

test("applies published Tiger US whole and fractional share brokerage", () => {
  assert.deepEqual(estimateTigerCommission("AAPL", 100, 200, 220), {
    entry: 2, estimatedExit: 2, total: 4, currency: "USD",
  });
  assert.deepEqual(estimateTigerCommission("NVDA", 250, 100, 120), {
    entry: 2.5, estimatedExit: 2.5, total: 5, currency: "USD",
  });
  assert.deepEqual(estimateTigerCommission("AAPL", 0.5, 200, 220), {
    entry: 1, estimatedExit: 1, total: 2, currency: "USD",
  });
});

test("rejects invalid position inputs", () => {
  assert.equal(estimateTigerCommission("AAPL", 0, 100, 100), undefined);
  assert.equal(estimateTigerCommission("AAPL", 10, NaN, 100), undefined);
});
