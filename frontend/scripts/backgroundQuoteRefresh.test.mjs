import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";

const source = await readFile(
  new URL("../src/features/market/services/marketRepository.ts", import.meta.url),
  "utf8",
);
const javascript = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

function createRepository(fetchQuote) {
  const now = Date.parse("2026-12-17T00:00:00Z");
  class FixedDate extends Date {
    constructor(...args) {
      super(...(args.length ? args : [now]));
    }

    static now() { return now; }
  }
  const cached = new Map([
    ["TEST", {
      quote: { price: 100, previousClose: 99 },
      quoteCachedAt: "2020-01-01T00:00:00.000Z",
      history: [{ time: "2026-12-15", close: 100 }],
      historyCheckedThrough: "2026-12-15",
    }],
  ]);
  let historyRequests = 0;
  const dependencies = {
    "../providers/finnhubQuoteProvider": { fetchFinnhubQuote: fetchQuote },
    "../providers/eodhdHistoryProvider": {
      fetchEodhdHistory: async () => { historyRequests++; return []; },
    },
    "../providers/eodhdQuoteProvider": { fetchEodhdQuote: async () => undefined },
    "./marketDataCache": {
      getCachedMarketData: symbol => cached.get(symbol.trim().toUpperCase()),
      saveMarketData: (symbol, value) => cached.set(symbol, value),
    },
    "./marketSeed": { getSymbolSeedHistory: async () => [] },
    "./historyMerge": { mergeHistory: (...sources) => sources.flat() },
    "./historyDates": {
      getLatestClosedTradingDate: () => "2026-12-15",
      getNextDate: () => "2026-12-16",
      getDateDaysBefore: () => "2025-12-15",
    },
    "./cachePolicy": { QUOTE_CACHE_TTL: 1000 * 60 * 60 },
    "./marketSymbol": {
      normalizeMarketSymbol: symbol => symbol.trim().toUpperCase().replace(/\.AU$/, ".AX"),
      isAsxSymbol: symbol => /\.(AX|AU)$/i.test(symbol),
    },
  };
  const exports = {};
  runInNewContext(javascript, {
    exports,
    Date: FixedDate,
    require: name => {
      if (!(name in dependencies)) throw new Error(`Unexpected dependency: ${name}`);
      return dependencies[name];
    },
  });
  return { repository: exports, cached, now, getHistoryRequests: () => historyRequests };
}

test("reuses quotes younger than one hour for startup and background refresh", async () => {
  let calls = 0;
  const { repository, cached, now } = createRepository(async () => {
    calls++;
    return { price: 110, previousClose: 100 };
  });
  cached.get("TEST").quoteCachedAt = new Date(now - 60 * 60 * 1000 + 1).toISOString();
  delete cached.get("TEST").quote.previousClose;

  assert.equal(repository.hasFreshCachedQuote(" test "), true);
  assert.equal(await repository.refreshCachedQuote("TEST"), true);
  assert.equal((await repository.getMarketRecord("TEST")).quote.price, 100);
  assert.equal(calls, 0);
});

test("refreshes quotes at one hour or with missing, invalid, or future timestamps", async () => {
  for (const timestamp of [
    new Date(Date.parse("2026-12-16T23:00:00Z")).toISOString(),
    undefined,
    "invalid",
    new Date(Date.parse("2026-12-17T00:00:01Z")).toISOString(),
  ]) {
    let calls = 0;
    const { repository, cached } = createRepository(async () => {
      calls++;
      return { price: 110, previousClose: 100 };
    });
    cached.get("TEST").quoteCachedAt = timestamp;

    assert.equal(repository.hasFreshCachedQuote("TEST"), false);
    assert.equal(await repository.refreshCachedQuote("TEST"), true);
    assert.equal(calls, 1);
    assert.equal(repository.hasFreshCachedQuote("TEST"), true);
  }
});

test("manual lookups still refresh a recent cached quote", async () => {
  let calls = 0;
  const { repository, cached, now } = createRepository(async () => {
    calls++;
    return { price: 110, previousClose: 100 };
  });
  cached.get("TEST").quoteCachedAt = new Date(now).toISOString();

  assert.equal((await repository.getMarketRecord("TEST", true)).quote.price, 110);
  assert.equal(calls, 1);
});

test("symbol lookups reuse fresh quotes and refresh them after expiry", async () => {
  let calls = 0;
  const { repository, cached, now } = createRepository(async () => {
    calls++;
    return { price: 110, previousClose: 100 };
  });
  cached.get("TEST").quoteCachedAt = new Date(now).toISOString();
  const marketDataSource = await readFile(
    new URL("../src/features/simulator/services/marketData.ts", import.meta.url),
    "utf8",
  );
  const marketDataCode = ts.transpileModule(marketDataSource, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const dependencies = {
    "../../market/services/marketRepository": repository,
    "./filterHistory": { filterHistory: history => history },
    "./provisionalCandle": { appendProvisionalCandle: history => history },
    "./technicalSignals": { calculateTechnicalSignals: () => [] },
    "../../market/services/marketSymbol": { normalizeMarketSymbol: symbol => symbol.trim().toUpperCase().replace(/\.AU$/, ".AX") },
  };
  const exports = {};
  runInNewContext(marketDataCode, {
    exports,
    console,
    require: name => {
      if (!(name in dependencies)) throw new Error(`Unexpected dependency: ${name}`);
      return dependencies[name];
    },
  });

  for (let i = 0; i < 3; i++) {
    assert.equal((await exports.getMarketData({ symbol: "TEST", timeframe: "1Y" })).quote.price, 100);
  }
  assert.equal(calls, 0);

  cached.get("TEST").quoteCachedAt = new Date(now - 60 * 60 * 1000).toISOString();
  assert.equal((await exports.getMarketData({ symbol: "TEST", timeframe: "1Y" })).quote.price, 110);
  assert.equal(calls, 1);
});

test("a background cache hit does not suppress a concurrent manual refresh", async () => {
  let calls = 0;
  const { repository, cached, now } = createRepository(async () => {
    calls++;
    return { price: 115, previousClose: 100 };
  });
  cached.get("TEST").quoteCachedAt = new Date(now).toISOString();

  const background = repository.refreshCachedQuote("TEST");
  const foreground = repository.getMarketRecord("TEST", true);
  assert.equal(await background, true);
  assert.equal((await foreground).quote.price, 115);
  assert.equal(calls, 1);
});

test("a stale startup quote is refreshed and a failure is reported", async () => {
  const { repository } = createRepository(async () => undefined);
  const result = await repository.getMarketRecord("TEST");
  assert.equal(result.quote.price, 100);
  assert.equal(result.quoteRefreshFailed, true);
});

test("refreshes only the quote and preserves cached history", async () => {
  const { repository, cached, getHistoryRequests } = createRepository(async symbol => {
    assert.equal(symbol, "TEST");
    return { price: 110, previousClose: 100 };
  });

  assert.equal(await repository.refreshCachedQuote(" test "), true);
  assert.equal(cached.get("TEST").quote.price, 110);
  assert.equal(cached.get("TEST").history[0].close, 100);
  assert.equal(cached.get("TEST").historyCheckedThrough, "2026-12-15");
  assert.equal(getHistoryRequests(), 0);
});

test("leaves the cached quote untouched when the refresh fails", async () => {
  const { repository, cached } = createRepository(async () => undefined);
  assert.equal(await repository.refreshCachedQuote("TEST"), false);
  assert.equal(cached.get("TEST").quote.price, 100);
  assert.equal(cached.get("TEST").quoteCachedAt, "2020-01-01T00:00:00.000Z");
});

test("foreground and background refreshes share an in-flight quote", async () => {
  let completeQuote;
  let calls = 0;
  const { repository, cached } = createRepository(() => {
    calls++;
    return new Promise(resolve => { completeQuote = resolve; });
  });

  const background = repository.refreshCachedQuote("TEST");
  const foreground = repository.getMarketRecord("TEST", true);
  completeQuote({ price: 120, previousClose: 100 });

  assert.equal(await background, true);
  assert.equal((await foreground).quote.price, 120);
  assert.equal(cached.get("TEST").quote.price, 120);
  assert.equal(calls, 1);
});

test("background refresh reuses an in-flight forced foreground request", async () => {
  let completeQuote;
  let calls = 0;
  let markStarted;
  const started = new Promise(resolve => { markStarted = resolve; });
  const { repository } = createRepository(() => {
    calls++;
    markStarted();
    return new Promise(resolve => { completeQuote = resolve; });
  });

  const foreground = repository.getMarketRecord("TEST", true);
  await started;
  const background = repository.refreshCachedQuote("TEST");
  completeQuote({ price: 130, previousClose: 100 });

  assert.equal((await foreground).quote.price, 130);
  assert.equal(await background, true);
  assert.equal(calls, 1);
});

test("background queue spaces requests, skips removed symbols, and cancels cleanly", async () => {
  const queueSource = await readFile(
    new URL("../src/features/simulator/services/backgroundQuoteRefresh.ts", import.meta.url),
    "utf8",
  );
  const queueCode = ts.transpileModule(queueSource, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const timers = new Map();
  const calls = [];
  let nextTimer = 0;
  let finishSecond;
  let updates = 0;
  const exports = {};
  runInNewContext(queueCode, {
    exports,
    require: () => ({
      refreshCachedQuote: symbol => {
        calls.push(symbol);
        return symbol === "B"
          ? new Promise(resolve => { finishSecond = resolve; })
          : Promise.resolve(true);
      },
    }),
    setTimeout: (callback, delay) => {
      const id = ++nextTimer;
      timers.set(id, { callback, delay });
      return id;
    },
    clearTimeout: id => timers.delete(id),
    console,
  });
  const runNext = () => {
    const [id, timer] = timers.entries().next().value;
    timers.delete(id);
    assert.equal(timer.delay, 2000);
    timer.callback();
  };
  const cancel = exports.refreshPortfolioQuotesInBackground(
    ["A", "REMOVED", "B", "C"],
    symbol => symbol !== "REMOVED",
    () => { updates++; },
  );

  assert.equal(calls.length, 0);
  runNext();
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(calls, ["A"]);
  assert.equal(updates, 1);
  runNext();
  assert.deepEqual(calls, ["A", "B"]);
  assert.equal(timers.size, 0);
  cancel();
  finishSecond(true);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(updates, 1);
  assert.equal(timers.size, 0);
});
