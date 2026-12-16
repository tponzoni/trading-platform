import {
  MOVING_AVERAGE_PERIODS,
  SMA_LINE_COLOR,
  type MovingAverageConfig,
  type MovingAveragePeriod,
  type MovingAverageType,
} from "./movingAverage";

type MovingAverageSelectorProps = {
  movingAverages:
  readonly MovingAverageConfig[];
  onChange(
    type:
      MovingAverageType,
    period:
      MovingAveragePeriod | undefined,
  ): void;
};

export function MovingAverageSelector({
  movingAverages,
  onChange,
}: MovingAverageSelectorProps) {
  function getPeriod(
    type:
      MovingAverageType,
  ): MovingAveragePeriod | undefined {
    return movingAverages.find(
      average =>
        average.type ===
        type
    )?.period;
  }

  function renderSelect(
    type:
      MovingAverageType,
  ) {
    const selected =
      getPeriod(
        type
      );

    return (
      <label
        style={
          type ===
            "sma" &&
          selected
            ? {
                backgroundColor:
                  SMA_LINE_COLOR,
              }
            : undefined
        }
        className="
          flex
          items-center
          gap-0.5
          rounded
          px-1
          py-0.5
          text-[10px]
          text-gray-700
        "
      >
        {type.toUpperCase()}

        <select
          aria-label={
            `${type.toUpperCase()} period`
          }
          value={
            selected ??
            ""
          }
          onChange={event => {
            const value =
              event.target.value;

            onChange(
              type,
              value
                ? Number(
                    value
                  ) as MovingAveragePeriod
                : undefined,
            );
          }}
          className="
            rounded
            border
            border-gray-200
            bg-white
            px-1
            py-0.5
            text-[10px]
            text-gray-700
          "
        >
          <option value="">
            Off
          </option>

          {MOVING_AVERAGE_PERIODS.map(
            period =>
              <option
                key={period}
                value={period}
              >
                {period}
              </option>
          )}
        </select>
      </label>
    );
  }

  return (
    <div className="flex items-center gap-1">
      {renderSelect(
        "sma"
      )}

      {/* {renderSelect(
        "ema"
      )} */}
    </div>
  );
}
