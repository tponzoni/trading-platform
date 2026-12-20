import type { HistoricalPrice } from "../../market/types";

export type TechnicalSignalKind = "buy" | "sell";

export interface TechnicalSignal {
  time: string;
  kind: TechnicalSignalKind;
  reason: string;
  fastSma: number;
  slowSma: number;
  rsi: number;
  volumeRatio: number;
}

const FAST_PERIOD = 20;
const SLOW_PERIOD = 50;
const RSI_PERIOD = 14;
const VOLUME_PERIOD = 20;

function average(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function calculateTechnicalSignals(
  history: readonly HistoricalPrice[],
): TechnicalSignal[] {
  const completed = history.filter(candle =>
    !candle.isProvisional &&
    candle.close > 0 &&
    candle.volume > 0
  );
  if (completed.length < SLOW_PERIOD + 1) return [];

  const fast = completed.map((_, index) =>
    index + 1 < FAST_PERIOD ? undefined :
      average(completed.slice(index - FAST_PERIOD + 1, index + 1).map(candle => candle.close)));
  const slow = completed.map((_, index) =>
    index + 1 < SLOW_PERIOD ? undefined :
      average(completed.slice(index - SLOW_PERIOD + 1, index + 1).map(candle => candle.close)));

  const rsi = new Array<number | undefined>(completed.length);
  let averageGain = 0;
  let averageLoss = 0;
  for (let index = 1; index <= RSI_PERIOD; index++) {
    const difference = completed[index].close - completed[index - 1].close;
    averageGain += Math.max(difference, 0);
    averageLoss += Math.max(-difference, 0);
  }
  averageGain /= RSI_PERIOD;
  averageLoss /= RSI_PERIOD;
  rsi[RSI_PERIOD] = averageLoss === 0 ? 100 : 100 - 100 / (1 + averageGain / averageLoss);
  for (let index = RSI_PERIOD + 1; index < completed.length; index++) {
    const difference = completed[index].close - completed[index - 1].close;
    averageGain = (averageGain * (RSI_PERIOD - 1) + Math.max(difference, 0)) / RSI_PERIOD;
    averageLoss = (averageLoss * (RSI_PERIOD - 1) + Math.max(-difference, 0)) / RSI_PERIOD;
    rsi[index] = averageLoss === 0 ? 100 : 100 - 100 / (1 + averageGain / averageLoss);
  }

  const signals: TechnicalSignal[] = [];
  for (let index = SLOW_PERIOD; index < completed.length; index++) {
    const currentFast = fast[index];
    const currentSlow = slow[index];
    const previousFast = fast[index - 1];
    const previousSlow = slow[index - 1];
    const currentRsi = rsi[index];
    if (
      currentFast === undefined || currentSlow === undefined ||
      previousFast === undefined || previousSlow === undefined ||
      currentRsi === undefined
    ) continue;

    const previousVolumes = completed
      .slice(Math.max(0, index - VOLUME_PERIOD), index)
      .map(candle => candle.volume);
    if (previousVolumes.length < VOLUME_PERIOD) continue;
    const averageVolume = average(previousVolumes);
    const volumeRatio = averageVolume > 0 ? completed[index].volume / averageVolume : 0;
    const common = {
      time: completed[index].time,
      fastSma: currentFast,
      slowSma: currentSlow,
      rsi: currentRsi,
      volumeRatio,
    };

    if (
      previousFast <= previousSlow &&
      currentFast > currentSlow &&
      currentRsi >= 50 &&
      currentRsi < 70
    ) {
      signals.push({
        ...common,
        kind: "buy",
        reason: `20 SMA crossed above 50 SMA; RSI ${currentRsi.toFixed(1)}; volume ${volumeRatio.toFixed(1)}x${volumeRatio < 1.5 ? " (below 1.5x confirmation)" : ""}`,
      });
    } else if (
      previousFast >= previousSlow &&
      currentFast < currentSlow &&
      currentRsi < 50
    ) {
      signals.push({
        ...common,
        kind: "sell",
        reason: `20 SMA crossed below 50 SMA; RSI ${currentRsi.toFixed(1)}`,
      });
    }
  }

  return signals;
}
