import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

const source = await readFile(
  new URL("../src/features/simulator/services/technicalSignals.ts", import.meta.url),
  "utf8",
);
const javascript = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const { calculateTechnicalSignals } = await import(
  `data:text/javascript;base64,${Buffer.from(javascript).toString("base64")}`
);

function candles(values) {
  return values.map((close, index) => ({
    time: new Date(Date.UTC(2024, 0, index + 1)).toISOString().slice(0, 10),
    open: close,
    high: close,
    low: close,
    close,
    volume: index >= 50 ? 3000 : 1000,
  }));
}

test("detects a bullish 20/50 crossover with RSI while reporting volume confirmation", () => {
  const values = Array.from(
    { length: 60 },
    (_, index) => 200 - index * 0.5 + Math.sin(index),
  );
  for (let index = 0; index < 120; index++) {
    values.push(
      values.at(-1) + 0.2 +
      Math.sin(index) * 1.2 -
      Math.sin(index - 1) * 1.2,
    );
  }
  const history = candles(values);
  const signals = calculateTechnicalSignals(history);
  const buys = signals.filter(signal => signal.kind === "buy");
  assert.ok(buys.length > 0);
  assert.ok(buys.every(signal => signal.rsi >= 50 && signal.rsi < 70));
  assert.ok(buys.some(signal => signal.volumeRatio < 1.5));
  assert.ok(buys.every(signal => signal.reason.includes("volume")));
  assert.ok(buys.every(signal => signal.fastSma > signal.slowSma));
});

test("detects a bearish crossover with RSI below 50", () => {
  const up = Array.from({ length: 50 }, (_, index) => 100 + index * 2);
  const down = Array.from({ length: 30 }, (_, index) => 197 - index * 3);
  const sells = calculateTechnicalSignals(candles([...up, ...down]))
    .filter(signal => signal.kind === "sell");
  assert.ok(sells.length > 0);
  assert.ok(sells.every(signal => signal.rsi < 50));
  assert.ok(sells.every(signal => signal.fastSma < signal.slowSma));
});

test("never emits signals from provisional candles or insufficient history", () => {
  const history = candles(Array.from({ length: 80 }, () => 100));
  assert.deepEqual(calculateTechnicalSignals(history.slice(0, 20)), []);
  history[79].isProvisional = true;
  assert.deepEqual(calculateTechnicalSignals(history), []);
});
