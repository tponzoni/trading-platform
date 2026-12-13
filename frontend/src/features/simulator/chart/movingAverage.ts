import type {
  HistoricalPrice,
} from "../../market/types";

export type MovingAverageType =
  "sma" |
  "ema";

export type MovingAveragePeriod =
  9 |
  20 |
  50 |
  100 |
  200;

export interface MovingAverageConfig {
  type:
  MovingAverageType;
  period:
  MovingAveragePeriod;
}

export const MOVING_AVERAGE_PERIODS:
  readonly MovingAveragePeriod[] =
  [
    9,
    20,
    50,
    100,
    200,
  ];

export const SMA_LINE_COLOR =
  "#f59e0b";

export const EMA_LINE_COLOR =
  "#06b6d4";

export const SMA_BREAKOUT_SESSIONS =
  3;

function average(
  history:
    readonly HistoricalPrice[],
  start:
    number,
  period:
    number,
): number {
  let total =
    0;

  for (
    let index = start;
    index <
    start + period;
    index++
  ) {
    total +=
      history[index]
        .close;
  }

  return total /
    period;
}

export function calculateMovingAverage(
  history:
    readonly HistoricalPrice[],
  config:
    MovingAverageConfig,
): HistoricalPrice[] {
  const {
    type,
    period,
  } = config;

  if (
    history.length <
    period
  ) {
    return [];
  }

  const values:
    HistoricalPrice[] = [];

  if (
    type === "sma"
  ) {
    for (
      let index =
        period - 1;
      index <
      history.length;
      index++
    ) {
      values.push({
        ...history[index],
        close:
          average(
            history,
            index -
              period +
              1,
            period,
          ),
      });
    }

    return values;
  }

  const multiplier =
    2 /
    (period + 1);

  let ema =
    average(
      history,
      0,
      period,
    );

  values.push({
    ...history[
      period - 1
    ],
    close:
      ema,
  });

  for (
    let index =
      period;
    index <
    history.length;
    index++
  ) {
    ema =
      history[index]
        .close *
        multiplier +
      ema *
        (1 -
          multiplier);

    values.push({
      ...history[index],
      close:
        ema,
    });
  }

  return values;
}

export function isSmaBreakout(
  history:
    readonly HistoricalPrice[],
  period:
    MovingAveragePeriod,
): boolean {
  if (
    history.length <
    period +
      SMA_BREAKOUT_SESSIONS +
      1
  ) {
    return false;
  }

  const movingAverage =
    calculateMovingAverage(
      history,
      {
        type:
          "sma",
        period,
      },
    );

  const averageByDate =
    new Map(
      movingAverage.map(
        candle => [
          candle.time,
          candle.close,
        ]
      )
    );

  const recentSessions =
    history.slice(
      -SMA_BREAKOUT_SESSIONS
    );

  return recentSessions.every(
    candle => {
      const average =
        averageByDate.get(
          candle.time
        );

      return (
        average !== undefined &&
        candle.close >
          average
      );
    }
  );
}
