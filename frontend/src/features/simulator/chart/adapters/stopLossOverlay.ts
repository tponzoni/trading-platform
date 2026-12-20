import type {
  IChartApi,
  ISeriesApi,
} from "lightweight-charts";

export interface StopLossOptions {

  price: number | undefined;

  minimumPrice: number | undefined;
  currentPrice: number | undefined;

  onSaveRequested(
    price: number
  ): void;
  onPreviewChanged(
    price: number | undefined
  ): void;

}

export interface StopLossOverlay {

  setOptions(
    options: StopLossOptions
  ): void;

  update(): void;

  destroy(): void;

}

type PriceSeries =
  ISeriesApi<"Candlestick"> |
  ISeriesApi<"Line">;

const HANDLE_HEIGHT = 14;

function isValidPrice(
  price: number | undefined
): price is number {

  return (
    price !== undefined &&
    Number.isFinite(price) &&
    price > 0
  );

}

function getPriceTolerance(
  price: number
): number {

  return Math.max(
    price * 0.000001,
    0.000001
  );

}

export function createStopLossOverlay(
  chart: IChartApi,
  container: HTMLDivElement,
  getActiveSeries:
    () => PriceSeries,
  setDisplayedPrice:
    (
      price: number | undefined
    ) => void
): StopLossOverlay {

  const handle =
    document.createElement(
      "div"
    );

  Object.assign(
    handle.style,
    {

      position:
        "absolute",

      left:
        "0",

      right:
        "0",

      height:
        `${HANDLE_HEIGHT}px`,

      transform:
        "translateY(-50%)",

      zIndex:
        "20",

      pointerEvents:
        "auto",

      touchAction:
        "none",

      display:
        "none",

      background:
        "transparent",

    }
  );

  handle.setAttribute(
    "role",
    "slider"
  );

  handle.setAttribute(
    "aria-label",
    "Stop-loss price"
  );

  container.appendChild(
    handle
  );

  let options:
    StopLossOptions = {

      price:
        undefined,

      minimumPrice:
        undefined,
      currentPrice: undefined,

      onSaveRequested:
        () => undefined,
      onPreviewChanged:
        () => undefined,

    };

  let draftPrice:
    number | undefined;

  let isDragging =
    false;

  let pointerId:
    number | undefined;

  function getMinimumPrice():
    number | undefined {

    return isValidPrice(
      options.minimumPrice
    )

      ? options.minimumPrice

      : undefined;

  }

  function getPriceCoordinate(
    price: number
  ): number | null {

    return getActiveSeries()
      .priceToCoordinate(
        price
      );

  }

  function setCursorFromPrice(
    price: number | undefined
  ): void {

    const minimumPrice =
      getMinimumPrice();

    if (
      !isValidPrice(price) ||
      minimumPrice === undefined
    ) {

      handle.style.cursor =
        "ns-resize";

      return;

    }

    const tolerance =
      getPriceTolerance(
        minimumPrice
      );

    handle.style.cursor =
      price >
      minimumPrice +
      tolerance

        ? "ns-resize"

        : "n-resize";

  }

  function update(): void {

    if (
      !isValidPrice(
        draftPrice
      )
    ) {

      handle.style.display =
        "none";

      return;

    }

    const coordinate =
      getPriceCoordinate(
        draftPrice
      );

    if (coordinate === null) {

      handle.style.display =
        "none";

      return;

    }

    handle.style.display =
      "block";

    handle.style.top =
      `${coordinate}px`;

    const currentPrice = options.currentPrice;
    if (
      isValidPrice(currentPrice) &&
      draftPrice <= currentPrice
    ) {
      const difference = currentPrice - draftPrice;
      const percentage = difference / currentPrice * 100;
      const description = `$${difference.toFixed(2)} (${percentage.toFixed(2)}%) below current $${currentPrice.toFixed(2)}`;
      handle.title = description;
      handle.setAttribute("aria-valuetext", description);
    } else {
      handle.removeAttribute("title");
      handle.removeAttribute("aria-valuetext");
    }

    handle.setAttribute(
      "aria-valuenow",
      String(draftPrice)
    );

    setCursorFromPrice(
      draftPrice
    );

  }

  function getPriceFromPointer(
    event: PointerEvent
  ): number | undefined {

    const bounds =
      container
        .getBoundingClientRect();

    const coordinate =
      event.clientY -
      bounds.top;

    const price =
      getActiveSeries()
        .coordinateToPrice(
          coordinate
        );

    if (
      price === null ||
      !Number.isFinite(price)
    ) {
      return undefined;
    }

    return price;

  }

  function handlePointerHover(
    event: PointerEvent
  ): void {

    if (isDragging) {
      return;
    }

    const minimumPrice =
      getMinimumPrice();

    if (minimumPrice === undefined) {

      handle.style.cursor =
        "ns-resize";

      return;

    }

    const bounds =
      container
        .getBoundingClientRect();

    const pointerCoordinate =
      event.clientY -
      bounds.top;

    const minimumCoordinate =
      getPriceCoordinate(
        minimumPrice
      );

    if (minimumCoordinate === null) {

      handle.style.cursor =
        "ns-resize";

      return;

    }

    /*
     * Chart coordinates increase downward.
     *
     * Pointer above the saved floor:
     * both directions are meaningful.
     *
     * Pointer at or below the saved floor:
     * only upward movement is allowed.
     */
    handle.style.cursor =
      pointerCoordinate <
      minimumCoordinate

        ? "ns-resize"

        : "n-resize";

  }

  function handlePointerDown(
    event: PointerEvent
  ): void {

    if (
      !isValidPrice(
        draftPrice
      )
    ) {
      return;
    }

    isDragging =
      true;

    pointerId =
      event.pointerId;

    handle.setPointerCapture(
      event.pointerId
    );

    chart.applyOptions({

      handleScroll:
        false,

      handleScale:
        false,

    });

    event.preventDefault();

  }

  function handlePointerMove(
    event: PointerEvent
  ): void {

    if (!isDragging) {

      handlePointerHover(
        event
      );

      return;

    }

    if (
      pointerId !==
      event.pointerId
    ) {
      return;
    }

    const nextPrice =
      getPriceFromPointer(
        event
      );

    if (
      !isValidPrice(
        nextPrice
      )
    ) {
      return;
    }

    draftPrice =
      nextPrice;

    setDisplayedPrice(
      draftPrice
    );
    options.onPreviewChanged(draftPrice);

    setCursorFromPrice(
      draftPrice
    );

    update();

    event.preventDefault();

  }

  function restoreChartInteraction():
    void {

    chart.applyOptions({

      handleScroll:
        true,

      handleScale:
        true,

    });

  }

  function finishDragging(
    event: PointerEvent
  ): void {

    if (
      !isDragging ||
      pointerId !==
      event.pointerId
    ) {
      return;
    }

    isDragging =
      false;

    pointerId =
      undefined;

    if (
      handle.hasPointerCapture(
        event.pointerId
      )
    ) {

      handle.releasePointerCapture(
        event.pointerId
      );

    }

    restoreChartInteraction();

    const minimumPrice =
      getMinimumPrice();

    if (
      minimumPrice === undefined ||
      draftPrice === undefined
    ) {

      update();

      return;

    }

    const tolerance =
      getPriceTolerance(
        minimumPrice
      );

    const hasRaisedStop =
      draftPrice >
      minimumPrice +
      tolerance;

    if (!hasRaisedStop) {

      draftPrice =
        minimumPrice;

      setDisplayedPrice(
        minimumPrice
      );
      options.onPreviewChanged(minimumPrice);

      update();

      return;

    }

    const confirmed =
      window.confirm(
        [
          "Raise stop loss?",
          "",
          `Saved stop: ${minimumPrice.toFixed(2)}`,
          `New stop: ${draftPrice.toFixed(2)}`,
          "",
          "After saving, this stop cannot be lowered.",
        ].join("\n")
      );

    if (!confirmed) {

      draftPrice =
        minimumPrice;

      setDisplayedPrice(
        minimumPrice
      );
      options.onPreviewChanged(minimumPrice);

      update();

      return;

    }

    options.onSaveRequested(
      draftPrice
    );
    options.onPreviewChanged(draftPrice);

    options = {

      ...options,

      price:
        draftPrice,

      minimumPrice:
        draftPrice,

    };

    update();

  }

  function setOptions(
    nextOptions:
      StopLossOptions
  ): void {

    options =
      nextOptions;

    if (!isDragging) {

      draftPrice =
        nextOptions.price;

      setDisplayedPrice(
        draftPrice
      );
      nextOptions.onPreviewChanged(draftPrice);

    }

    update();

  }

  function destroy(): void {

    handle.removeEventListener(
      "pointerdown",
      handlePointerDown
    );

    handle.removeEventListener(
      "pointermove",
      handlePointerMove
    );

    handle.removeEventListener(
      "pointerup",
      finishDragging
    );

    handle.removeEventListener(
      "pointercancel",
      finishDragging
    );

    handle.remove();

  }

  handle.addEventListener(
    "pointerdown",
    handlePointerDown
  );

  handle.addEventListener(
    "pointermove",
    handlePointerMove
  );

  handle.addEventListener(
    "pointerup",
    finishDragging
  );

  handle.addEventListener(
    "pointercancel",
    finishDragging
  );

  return {

    setOptions,

    update,

    destroy,

  };

}