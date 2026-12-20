import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";

const source = await readFile(
  new URL("../src/features/simulator/services/provisionalCandle.ts", import.meta.url),
  "utf8",
);
const javascript = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const { appendProvisionalCandle, getQuoteTradingDate } = await import(
  `data:text/javascript;base64,${Buffer.from(javascript).toString("base64")}`
);

const history = [{
  time: "2026-12-15",
  open: 100,
  high: 105,
  low: 98,
  close: 102,
  volume: 1000,
}];
const now = Date.parse("2026-12-17T01:00:00Z");
const quote = {
  price: 110,
  open: 103,
  high: 112,
  low: 101,
  timestamp: Date.parse("2026-12-17T00:30:00Z") / 1000,
};

test("adds a provisional New York trading-day candle without modifying history", () => {
  const result = appendProvisionalCandle(history, quote, now);
  assert.deepEqual(result[1], {
    time: "2026-12-16",
    open: 103,
    high: 112,
    low: 101,
    close: 110,
    volume: 0,
    isProvisional: true,
  });
  assert.equal(history.length, 1);
});

test("uses the quote price when OHLC data is missing or invalid", () => {
  const result = appendProvisionalCandle(history, {
    ...quote,
    open: 0,
    high: NaN,
    low: -1,
  }, now);
  assert.deepEqual(
    [result[1].open, result[1].high, result[1].low, result[1].close],
    [110, 110, 110, 110],
  );
});

test("does not replace official candles or invent a date", () => {
  assert.equal(appendProvisionalCandle(history, {
    ...quote,
    timestamp: Date.parse("2026-12-15T20:00:00Z") / 1000,
  }, now), history);
  assert.equal(appendProvisionalCandle(history, { price: 110 }, now), history);
  assert.equal(
    appendProvisionalCandle(history, { ...quote, symbol: "BHP.AU" }, now)
      .at(-1).time,
    "2026-12-17",
  );
  assert.equal(appendProvisionalCandle(history, { ...quote, timestamp: now / 1000 + 1 }, now), history);
  assert.equal(appendProvisionalCandle([], quote, now).length, 0);
});

test("rejects weekend timestamps and invalid prices", () => {
  assert.equal(getQuoteTradingDate({
    ...quote,
    timestamp: Date.parse("2026-12-19T18:00:00Z") / 1000,
  }, Date.parse("2026-12-20T00:00:00Z")), undefined);
  assert.equal(appendProvisionalCandle(history, { ...quote, price: 0 }, now), history);
});

test("manual refresh retries missing official history and keeps provisional candles out of cache", async () => {
  const repositorySource = await readFile(
    new URL("../src/features/market/services/marketRepository.ts", import.meta.url),
    "utf8",
  );
  const repositoryCode = ts.transpileModule(repositorySource, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  let cached = {
    quote: { price: 102, previousClose: 100 },
    history: [],
    quoteCachedAt: new Date().toISOString(),
  };
  let quoteRequests = 0;
  let historyRequests = 0;
  let officialAvailable = false;
  const official = { ...history[0], time: "2026-12-16", close: 109 };
  const dependencies = {
    "../providers/finnhubQuoteProvider": {
      fetchFinnhubQuote: async () => {
        quoteRequests++;
        return quote;
      },
    },
    "../providers/eodhdHistoryProvider": {
      fetchEodhdHistory: async () => {
        historyRequests++;
        return officialAvailable ? [official] : [];
      },
    },
    "./marketDataCache": {
      getCachedMarketData: () => cached,
      saveMarketData: (_symbol, value) => { cached = value; },
    },
    "./marketSeed": { getSymbolSeedHistory: async () => history },
    "./historyMerge": {
      mergeHistory: (...sources) => [...new Map(
        sources.flat().map(candle => [candle.time, candle]),
      ).values()].sort((a, b) => a.time.localeCompare(b.time)),
    },
    "./historyDates": {
      getLatestClosedTradingDate: () => "2026-12-16",
      getNextDate: () => "2026-12-16",
      getDateDaysBefore: () => "2025-12-16",
    },
    "./cachePolicy": { QUOTE_CACHE_TTL: 1000 * 60 * 60 * 5 },
    "./marketSymbol": {
      normalizeMarketSymbol: symbol => symbol.trim().toUpperCase().replace(/\.AU$/, ".AX"),
      isAsxSymbol: symbol => /\.(AX|AU)$/i.test(symbol),
    },
    "../providers/eodhdQuoteProvider": { fetchEodhdQuote: async () => undefined },
  };
  const exports = {};
  runInNewContext(repositoryCode, {
    exports,
    require: name => {
      if (!(name in dependencies)) throw new Error(`Unexpected dependency: ${name}`);
      return dependencies[name];
    },
  });

  const first = await exports.getMarketRecord("TEST", true);
  assert.equal(quoteRequests, 1);
  assert.equal(historyRequests, 1);
  assert.equal(first.quote.price, 110);
  assert.equal(appendProvisionalCandle(first.history, first.quote, now).at(-1).isProvisional, true);
  assert.equal(cached.history.length, 0);

  officialAvailable = true;
  const second = await exports.getMarketRecord("TEST", true);
  assert.equal(quoteRequests, 2);
  assert.equal(historyRequests, 2);
  assert.equal(second.history.at(-1).close, 109);
  assert.equal(appendProvisionalCandle(second.history, second.quote, now).length, 2);
  assert.equal(cached.history.at(-1).close, 109);
});
