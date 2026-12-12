import {
    TIMEFRAMES,
    type Timeframe,
} from "../types";

type TimeframeSelectorProps = {
    selected: Timeframe;
    onSelect: (
        timeframe: Timeframe
    ) => void;
};

export function TimeframeSelector({
    selected,
    onSelect,
}: TimeframeSelectorProps) {
    return (
        <div className="flex items-center gap-0.5">
            {TIMEFRAMES.map((timeframe) => (
                <button
                    key={timeframe}
                    type="button"
                    onClick={() => onSelect(timeframe)}
                    className={
                        selected === timeframe
                            ? "rounded bg-blue-600 px-1 py-0.5 text-[10px] font-medium text-white"
                            : "rounded px-1 py-0.5 text-[10px] hover:bg-gray-100"
                    }
                >
                    {timeframe}
                </button>
            ))}
        </div>
    );
}