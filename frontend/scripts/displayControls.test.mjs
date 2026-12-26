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

test("drawdown visibility hides and restores the line without losing its history", async () => {
  const { createDrawdownOverlay } = await loadModule(
    "../src/features/simulator/chart/adapters/drawdownOverlay.ts",
  );
  let primitive;
  let updates = 0;
  let strokes = 0;
  const chart = {
    panes: () => [{
      attachPrimitive: value => {
        primitive = value;
        value.attached({ requestUpdate: () => updates++ });
      },
      detachPrimitive: () => {},
    }],
    timeScale: () => ({ timeToCoordinate: time => time === "2026-01-01" ? 10 : 20 }),
  };
  const overlay = createDrawdownOverlay(chart, () => ({ priceToCoordinate: value => value }));
  const context = {
    save() {}, restore() {}, setLineDash() {}, beginPath() {}, moveTo() {}, lineTo() {},
    stroke() { strokes++; },
  };
  const draw = () => primitive.paneViews()[0].renderer().draw({
    useMediaCoordinateSpace: callback => callback({ context }),
  });
  overlay.setHistory([
    { time: "2026-01-01", high: 120 },
    { time: "2026-01-02", high: 110 },
  ], 100);
  draw();
  overlay.setVisible(false);
  draw();
  overlay.setHistory([
    { time: "2026-01-01", high: 130 },
    { time: "2026-01-02", high: 110 },
  ], 90);
  draw();
  overlay.setVisible(true);
  draw();
  assert.equal(strokes, 2);
  assert.equal(updates, 4);
});

test("existing and partial preferences receive defaults without losing saved choices", async () => {
  const preferences = await loadModule("../src/shared/services/storage/userPreferences.ts");
  let stored = JSON.stringify({ showSymbolButtons: false, displayOptions: { sma: false } });
  const service = await loadModule(
    "../src/shared/services/storage/userPreferencesService.ts",
    { "./userPreferences": preferences },
    { localStorage: {
      getItem: () => stored,
      setItem: (_key, value) => { stored = value; },
    } },
  );
  const loaded = service.loadUserPreferences();
  assert.equal(loaded.showSymbolButtons, false);
  assert.equal(loaded.displayOptions.sma, false);
  assert.equal(loaded.displayOptions.drawdown, true);
  assert.equal(loaded.displayOptions.stockEvents, true);
  service.updateUserPreferences({ chartType: "line" });
  const saved = JSON.parse(stored);
  assert.equal(saved.showSymbolButtons, false);
  assert.equal(saved.displayOptions.sma, false);
  assert.equal(saved.displayOptions.drawdown, true);
});

test("volume and date-axis controls update the existing chart", async () => {
  const series = [];
  const priceLines = [];
  const chartOptions = [];
  let drawdownVisible;
  const chart = {
    markerPlugins: [],
    panes: () => [{}],
    addSeries: () => {
      const item = {
        applied: [],
        applyOptions(options) { this.applied.push(options); },
        setData() {},
        createPriceLine: () => {
          const line = {
            options: [],
            applyOptions(options) { this.options.push(options); },
          };
          priceLines.push(line);
          return line;
        },
        priceScale: () => ({ applyOptions() {} }),
      };
      series.push(item);
      return item;
    },
    timeScale: () => ({
      subscribeVisibleLogicalRangeChange() {},
      fitContent() {},
    }),
    priceScale: () => ({ applyOptions() {} }),
    applyOptions: options => chartOptions.push(options),
  };
  const emptyOverlay = { update() {}, destroy() {}, setHistory() {} };
  const { createLightweightChart } = await loadModule(
    "../src/features/simulator/chart/adapters/lightweightChart.ts",
    {
      "lightweight-charts": {
        createChart: () => chart,
        createTextWatermark: () => ({
          options: [],
          applyOptions(options) { this.options.push(options); },
          detach() {},
        }),
        createSeriesMarkers: (_series, initial) => ({
          setMarkers(markers) { this.markers = markers; },
          markers: initial,
        }),
        CandlestickSeries: {}, LineSeries: {}, HistogramSeries: {},
        LineStyle: { Solid: 0 },
      },
      "../movingAverage": {},
      "./chartEventOverlay": { createChartEventOverlay: () => emptyOverlay },
      "./drawdownOverlay": {
        createDrawdownOverlay: () => ({
          ...emptyOverlay,
          setVisible: value => { drawdownVisible = value; },
        }),
      },
      "./stopLossOverlay": { createStopLossOverlay: (_chart, _container, _series, setPrice) => ({
        ...emptyOverlay,
        setOptions(options) { setPrice(options.price); },
      }) },
      "./priceChangeTooltip": { createPriceChangeTooltip: () => ({
        ...emptyOverlay,
        hide() {},
        setSignals() {},
        setHistory() {},
        setVixHistory() {},
      }) },
    },
  );
  const adapter = createLightweightChart({});
  adapter.setDrawdownVisible(false);
  adapter.setVolumeVisible(false);
  adapter.setDateAxisVisible(false);
  assert.equal(drawdownVisible, false);
  assert.equal(series[2].applied.at(-1).visible, false);
  assert.equal(chartOptions.at(-1).timeScale.visible, false);
  adapter.setDrawdownVisible(true);
  adapter.setVolumeVisible(true);
  adapter.setDateAxisVisible(true);
  assert.equal(drawdownVisible, true);
  assert.equal(series[2].applied.at(-1).visible, true);
  assert.equal(chartOptions.at(-1).timeScale.visible, true);
  adapter.setAverageCost(250);
  assert.equal(priceLines[2].options.at(-1).price, 250);
  assert.equal(priceLines[2].options.at(-1).lineVisible, true);
  assert.equal(priceLines[3].options.at(-1).price, 250);
  adapter.setStopPrice({
    price: 250,
    minimumPrice: 250,
    currentPrice: 300,
    onSaveRequested() {},
    onPreviewChanged() {},
  });
  assert.equal(priceLines[0].options.at(-1).color, "#16a34a");
  adapter.setStopPrice({
    price: 240,
    minimumPrice: 240,
    currentPrice: 300,
    onSaveRequested() {},
    onPreviewChanged() {},
  });
  assert.equal(priceLines[0].options.at(-1).color, "#ef4444");
  adapter.setHistory([{ time: "2026-01-02", open: 250, high: 310, low: 240, close: 300, volume: 1000 }], "TEST", 300);
  adapter.setHistory([{ time: "2026-01-02", open: 250, high: 310, low: 240, close: 240, volume: 1000 }], "TEST", 240);
  adapter.setAverageCost(undefined);
  assert.equal(priceLines[2].options.at(-1).lineVisible, false);
  adapter.setTechnicalSignals([{
    time: "2026-01-02",
    kind: "buy",
    reason: "test",
    fastSma: 20,
    slowSma: 19,
    rsi: 60,
    volumeRatio: 2,
  }]);
  adapter.setVixHistory([{ time: "2026-01-02", close: 18.5 }]);
  adapter.setVixVisible(true);
  adapter.setCurrentPriceLineVisible(false);
  assert.equal(series[0].applied.at(-1).priceLineVisible, false);
  assert.equal(series[1].applied.at(-1).priceLineVisible, false);
  adapter.setCurrentPriceLineVisible(true);
  adapter.setTheme("dark");
  assert.equal(chartOptions.at(-1).layout.background.color, "#111827");
  assert.equal(chartOptions.at(-1).grid.vertLines.color, "#1f2937");
  adapter.setTheme("light");
  assert.equal(chartOptions.at(-1).layout.background.color, "#ffffff");
  adapter.setTheme("futuristic");
  assert.equal(chartOptions.at(-1).layout.background.color, "#020617");
  assert.equal(chartOptions.at(-1).grid.vertLines.color, "#083344");
  const brandedThemes = {
    christmas: "#071f18",
    matrix: "#020603",
    salesforce: "#f8fbff",
    dynamics: "#faf7ff",
    sap: "#f7fbff",
    cnn: "#111111",
    america: "#f8fafc",
    brazil: "#f7fff9",
  };
  for (const [theme, background] of Object.entries(brandedThemes)) {
    adapter.setTheme(theme);
    assert.equal(chartOptions.at(-1).layout.background.color, background);
    if (theme === "matrix") {
      assert.equal(series[3].applied.at(-1).color, "rgba(34, 197, 94, 0.78)");
    }
  }
});
