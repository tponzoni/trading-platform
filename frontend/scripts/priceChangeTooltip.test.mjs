import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";

async function loadModule(path, dependencies = {}, globals = {}) {
  const source = await readFile(new URL(path, import.meta.url), "utf8");
  const code = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  runInNewContext(code, {
    exports,
    require: name => {
      if (!(name in dependencies)) throw new Error(`Unexpected dependency: ${name}`);
      return dependencies[name];
    },
    ...globals,
  });
  return exports;
}

function createElement() {
  return {
    style: {},
    children: [],
    textContent: "",
    offsetWidth: 180,
    offsetHeight: 50,
    append(...elements) { this.children.push(...elements); },
    appendChild(element) { this.children.push(element); },
    setAttribute() {},
    remove() { this.removed = true; },
  };
}

test("hover waits one second and shows close-to-close change, including the first visible candle", async () => {
  let handler;
  let nextTimer = 0;
  const timers = new Map();
  const events = new Map();
  const container = {
    ...createElement(),
    clientWidth: 500,
    clientHeight: 300,
    addEventListener(name, callback) { events.set(name, callback); },
    removeEventListener(name) { events.delete(name); },
  };
  const times = ["2026-12-11", "2026-12-14", "2026-12-15"];
  const chart = {
    subscribeCrosshairMove(callback) { handler = callback; },
    unsubscribeCrosshairMove(callback) { assert.equal(callback, handler); handler = undefined; },
    timeScale: () => ({
      timeToCoordinate: time => (times.indexOf(time) + 1) * 10,
      options: () => ({ barSpacing: 10 }),
    }),
  };
  const { createPriceChangeTooltip } = await loadModule(
    "../src/features/simulator/chart/adapters/priceChangeTooltip.ts",
    {},
    {
      document: { createElement },
      setTimeout: (callback, delay) => {
        assert.equal(delay, 1000);
        const id = ++nextTimer;
        timers.set(id, callback);
        return id;
      },
      clearTimeout: id => timers.delete(id),
    },
  );
  let mode = "candles";
  const overlay = createPriceChangeTooltip(chart, container, () => ({
    priceToCoordinate: price => price,
  }), () => ({
    data: () => [{ value: 1 }],
    priceToCoordinate: value => 260 + value / 100,
  }), () => mode);
  const tooltip = container.children[0];
  const volumeGuide = container.children[1];
  const [date, price, change, volatility, volume, vix, signal] = tooltip.children;
  const history = [
    { time: times[0], close: 120, high: 125, low: 115 },
    { time: times[1], close: 90, high: 100, low: 85 },
    { time: times[2], close: 90, high: 95, low: 85, isProvisional: true },
  ];
  overlay.setHistory(history, 100, times[2], 80);
  overlay.setSignals([{
    time: times[0],
    kind: "buy",
    reason: "20 SMA crossed above 50 SMA; RSI 60.0; volume 2.0x",
  }]);
  overlay.setVixHistory([{ time: times[0], close: 18.4 }]);
  const move = (index, y) => handler({ time: times[index], point: { x: (index + 1) * 10, y } });
  const fire = () => {
    const callbacks = [...timers.values()];
    timers.clear();
    callbacks.forEach(callback => callback());
  };

  move(0, 120);
  move(0, 121);
  assert.equal(tooltip.style.display, "none");
  assert.equal(timers.size, 1);
  move(1, 90);
  assert.equal(timers.size, 1);
  move(0, 120);
  fire();
  assert.equal(date.textContent, times[0]);
  assert.equal(price.textContent, "Close: $120.00");
  assert.equal(change.textContent, "20.00% vs previous close ($100.00)");
  assert.equal(change.style.color, "#16a34a");
  assert.equal(volatility.textContent, "Intraday volatility: 8.70% ($115.00-$125.00)");
  assert.equal(signal.textContent, "BUY: 20 SMA crossed above 50 SMA; RSI 60.0; volume 2.0x");
  assert.equal(vix.textContent, "VIX: 18.40");

  move(1, 90);
  assert.equal(tooltip.style.display, "none");
  fire();
  assert.equal(change.textContent, "(25.00%) vs previous close ($120.00)");
  assert.equal(change.style.color, "#dc2626");
  assert.equal(volatility.textContent, "Intraday volatility: 17.65% ($85.00-$100.00)");

  mode = "line";
  move(2, 90);
  fire();
  assert.equal(price.textContent, "Latest: $90.00");
  assert.equal(change.textContent, "12.50% vs previous close ($80.00)");
  assert.equal(volatility.textContent, "Intraday volatility: 11.76% ($85.00-$95.00)");
  handler({ time: times[2], point: { x: 30, y: 120 } });
  assert.equal(tooltip.style.display, "none");

  overlay.setHistory([history[0]], undefined, undefined, undefined);
  move(0, 120);
  fire();
  assert.equal(change.textContent, "Previous close unavailable");
  overlay.setHistory([history[0]], 0, undefined, undefined);
  move(0, 120);
  fire();
  assert.equal(change.textContent, "Previous close unavailable");
  overlay.setHistory([{ ...history[0], low: 0 }], undefined, undefined, undefined);
  move(0, 120);
  fire();
  assert.equal(volatility.textContent, "Intraday volatility unavailable");
  overlay.setHistory([{ ...history[0], volume: 0 }], undefined, undefined, undefined);
  move(0, 120);
  fire();
  assert.equal(volume.textContent, "Volume unavailable from provider");
  const volumeHistory = [
    { ...history[0], volume: 1000 },
    { ...history[1], volume: 2000 },
  ];
  overlay.setHistory(volumeHistory, undefined, undefined, undefined);
  handler({ time: times[1], point: { x: 20, y: 90 } });
  fire();
  assert.equal(volume.textContent, "Highest volume: 2,000; 100.00% above prior day; 100.00% above prior 1-session avg");
  overlay.setHistory([
    ...volumeHistory,
    { ...history[2], isProvisional: false, volume: 1500 },
  ], undefined, undefined, undefined);
  handler({ time: times[2], point: { x: 30, y: 90 } });
  fire();
  assert.equal(volume.style.display, "none");
  handler({ time: times[1], point: { x: 20, y: 280 } });
  fire();
  assert.equal(tooltip.style.display, "block");
  assert.equal(volumeGuide.style.display, "block");
  assert.equal(volumeGuide.style.top, "280px");
  handler({ time: times[1], point: { x: 20, y: 90 } });
  assert.equal(volumeGuide.style.display, "none");
  events.get("pointerleave")();
  assert.equal(tooltip.style.display, "none");
  move(0, 120);
  overlay.destroy();
  assert.equal(timers.size, 0);
  assert.equal(handler, undefined);
  assert.equal(tooltip.removed, true);
});

test("timeframe filtering keeps the previous close without adding a candle to the chart", async () => {
  const filter = await loadModule("../src/features/simulator/services/filterHistory.ts");
  const history = [
    { time: "2026-12-11", close: 100 },
    { time: "2026-12-14", close: 110 },
  ];
  const service = await loadModule("../src/features/simulator/services/marketData.ts", {
    "../../market/services/marketRepository": {
      getMarketRecord: async () => ({ quote: { price: 110 }, history }),
    },
    "./filterHistory": filter,
    "./provisionalCandle": { appendProvisionalCandle: value => value },
    "./technicalSignals": { calculateTechnicalSignals: () => [] },
    "../../market/services/marketSymbol": { normalizeMarketSymbol: symbol => symbol.trim().toUpperCase().replace(/\.AU$/, ".AX") },
  });
  const oneDay = await service.getMarketData({ symbol: "TEST", timeframe: "1D" });
  assert.equal(oneDay.history.length, 1);
  assert.equal(oneDay.history[0].time, "2026-12-14");
  assert.equal(oneDay.previousCloseBeforeHistory, 100);
  const all = await service.getMarketData({ symbol: "TEST", timeframe: "MAX" });
  assert.equal(all.history.length, 2);
  assert.equal(all.previousCloseBeforeHistory, undefined);
});
