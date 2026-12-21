import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";

async function load(path, dependencies = {}) {
  const source = await readFile(new URL(path, import.meta.url), "utf8");
  const code = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  runInNewContext(code, {
    exports,
    console,
    require: name => dependencies[name],
  });
  return exports;
}

test("normalizes ASX aliases for each provider", async () => {
  const symbols = await load("../src/features/market/services/marketSymbol.ts");
  assert.equal(symbols.normalizeMarketSymbol("cba.au"), "CBA.AX");
  assert.equal(symbols.normalizeMarketSymbol("cba.ax"), "CBA.AX");
  assert.equal(symbols.toEodhdSymbol("CBA.AX"), "CBA.AU");
  assert.equal(symbols.toEodhdSymbol("AAPL"), "AAPL.US");
  assert.equal(symbols.toFinnhubSymbol("BHP.AU"), "BHP.AX");
});

test("builds provider requests with the correct exchange suffix", async () => {
  const urls = [];
  const symbols = await load("../src/features/market/services/marketSymbol.ts");
  const providerDependencies = {
    "../config/apiKeys": { FINNHUB_API_KEYS: ["token"], EODHD_API_TOKENS: ["token"] },
    "../services/apiKeyPool": {
      getNextApiKey: () => "token",
      recordApiKeyUse() {},
      temporarilyDisableApiKey() {},
    },
    "../services/safeFetch": {
      ApiRequestError: class extends Error {},
      safeFetchJson: async url => {
        urls.push(url);
        return url.includes("/quote") ? {
          c: 40, pc: 39, t: 1, h: 41, l: 38, o: 39.5,
        } : [{ date: "2026-12-18", open: 39, high: 41, low: 38, close: 40, volume: 1000 }];
      },
    },
    "../types": {},
    "../services/marketSymbol": symbols,
    "../../../shared/sounds/soundService": { playLoaded() {} },
  };
  const quote = await load("../src/features/market/providers/finnhubQuoteProvider.ts", providerDependencies);
  await quote.fetchFinnhubQuote("CBA.AU");
  assert.match(urls[0], /CBA\.AX/);
  urls.length = 0;
  const history = await load("../src/features/market/providers/eodhdHistoryProvider.ts", providerDependencies);
  await history.fetchEodhdHistory("CBA.AX", "2026-01-01", "2026-12-18");
  assert.match(urls[0], /CBA\.AU/);
  providerDependencies["../services/safeFetch"] = {
    ApiRequestError: class extends Error {},
    safeFetchJson: async url => {
      urls.push(url);
      return { close: 150.5, previousClose: 149, timestamp: 1, open: 149.5, high: 151, low: 148.5 };
    },
  };
  urls.length = 0;
  const realtime = await load("../src/features/market/providers/eodhdQuoteProvider.ts", providerDependencies);
  const quoteResult = await realtime.fetchEodhdQuote("CBE.AU");
  assert.equal(quoteResult.price, 150.5);
  assert.equal(quoteResult.symbol, "CBE.AX");
  assert.match(urls[0], /real-time\/CBE\.AU/);
  urls.length = 0;
  providerDependencies["../services/safeFetch"] = {
    ApiRequestError: class extends Error {},
    safeFetchJson: async url => {
      urls.push(url);
      return { General: { Code: "CBE", Name: "Cobre Limited", Sector: "Basic Materials", Exchange: "AU" } };
    },
  };
  const profileProvider = await load(
    "../src/features/market/providers/eodhdCompanyProfileProvider.ts",
    providerDependencies,
  );
  const profile = await profileProvider.fetchEodhdCompanyProfile("CBE.AU");
  assert.equal(profile.name, "Cobre Limited");
  assert.equal(profile.symbol, "CBE.AX");
  assert.match(urls[0], /fundamentals\/CBE\.AU/);
});

test("Sydney date logic allows an ASX quote candle and completed trading date", async () => {
  const symbols = await load("../src/features/market/services/marketSymbol.ts");
  const provisional = await load("../src/features/simulator/services/provisionalCandle.ts", {
    "../../market/services/marketSymbol": symbols,
  });
  const dates = await load("../src/features/market/services/historyDates.ts", {
    "./marketSymbol": symbols,
  });
  const quote = {
    symbol: "CBA.AX",
    price: 40,
    open: 39,
    high: 41,
    low: 38,
    timestamp: Date.parse("2026-12-18T05:00:00Z") / 1000,
  };
  assert.equal(provisional.getQuoteTradingDate(
    quote,
    Date.parse("2026-12-18T08:00:00Z"),
  ), "2026-12-18");
  assert.equal(dates.getLatestClosedTradingDate(
    new Date("2026-12-18T05:30:00Z"),
    "CBA.AX",
  ), "2026-12-18");
});
