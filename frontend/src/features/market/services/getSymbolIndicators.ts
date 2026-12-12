import type { Timeframe } from "../../simulator/types";

import {
  getCachedMarketData,
} from "./marketDataCache";

import {
  getSeedHistory,
} from "./marketSeed";

import {
  mergeHistory,
} from "./historyMerge";

const RANGE_CANDLE_COUNTS: Partial<Record<Timeframe, number>> = {
  "1Y": 252,
  "2Y": 504,
  "5Y": 1260,
  "10Y": 2520,
};

const RECENT_VOLUME_SESSIONS = 5;
const BASELINE_VOLUME_SESSIONS = 20;
const WEEKLY_VOLUME_THRESHOLD = 1.5;
const DAILY_VOLUME_SPIKE_THRESHOLD = 2;

export interface VolumeActivity {
  recentFiveDayRatio: number;
  latestDayRatio: number;
}

export interface SymbolIndicators {
  symbolsAtRangeHigh: Set<string>;
  volumeActivityBySymbol: Map<string, VolumeActivity>;
}

function average(values: number[]): number {
  return values.reduce((total, value) => total + value, 0) / values.length;
}

function getVolumeActivity(
  volumes: number[],
): VolumeActivity | undefined {
  const requiredSessions =
    RECENT_VOLUME_SESSIONS + BASELINE_VOLUME_SESSIONS;

  if (volumes.length < requiredSessions) {
    return undefined;
  }

  const recentVolumes = volumes.slice(-RECENT_VOLUME_SESSIONS);
  const baselineVolumes = volumes.slice(
    -requiredSessions,
    -RECENT_VOLUME_SESSIONS,
  );
  const baselineAverage = average(baselineVolumes);

  if (!Number.isFinite(baselineAverage) || baselineAverage <= 0) {
    return undefined;
  }

  const recentAverage = average(recentVolumes);
  const latestVolume = recentVolumes.at(-1);

  if (latestVolume === undefined) {
    return undefined;
  }

  const activity = {
    recentFiveDayRatio: recentAverage / baselineAverage,
    latestDayRatio: latestVolume / baselineAverage,
  };

  if (
    activity.recentFiveDayRatio >= WEEKLY_VOLUME_THRESHOLD ||
    activity.latestDayRatio >= DAILY_VOLUME_SPIKE_THRESHOLD
  ) {
    return activity;
  }

  return undefined;
}

export function getSymbolIndicators(
  symbols: readonly string[],
  timeframe: Timeframe,
): SymbolIndicators {
  const symbolsAtRangeHigh = new Set<string>();
  const volumeActivityBySymbol = new Map<string, VolumeActivity>();
  const hasRangeHighTimeframe =
    timeframe === "1Y" ||
    timeframe === "2Y" ||
    timeframe === "5Y" ||
    timeframe === "10Y" ||
    timeframe === "MAX";

  for (const symbol of symbols) {
    const normalizedSymbol = symbol.trim().toUpperCase();

    if (!normalizedSymbol) {
      continue;
    }

    const seedHistory = getSeedHistory(normalizedSymbol);
    const cachedMarketData = getCachedMarketData(normalizedSymbol);
    const history = mergeHistory(
      seedHistory,
      cachedMarketData?.history ?? [],
    );

    const volumeActivity = getVolumeActivity(
      history.map(candle => candle.volume),
    );

    if (volumeActivity) {
      volumeActivityBySymbol.set(normalizedSymbol, volumeActivity);
    }

    if (!hasRangeHighTimeframe || history.length === 0) {
      continue;
    }

    const candleCount = RANGE_CANDLE_COUNTS[timeframe];
    const rangeHistory =
      timeframe === "MAX"
        ? history
        : history.slice(-(candleCount ?? 0));
    const latestCandle = rangeHistory.at(-1);

    if (!latestCandle || rangeHistory.length === 0) {
      continue;
    }

    let highestClose = Number.NEGATIVE_INFINITY;
    let highestHigh = Number.NEGATIVE_INFINITY;

    for (const candle of rangeHistory) {
      highestClose = Math.max(highestClose, candle.close);
      highestHigh = Math.max(highestHigh, candle.high);
    }

    if (
      latestCandle.close === highestClose ||
      latestCandle.high === highestHigh
    ) {
      symbolsAtRangeHigh.add(normalizedSymbol);
    }
  }

  return {
    symbolsAtRangeHigh,
    volumeActivityBySymbol,
  };
}