export interface SavedStopLoss {

  price: number;

  updatedAt: string;

  isManual: boolean;

}

type SymbolStopLossMap =
  Record<string, SavedStopLoss>;

type PortfolioStopLossMap =
  Record<string, SymbolStopLossMap>;

const STORAGE_KEY =
  "stopLosses";

function normalizeSymbol(
  symbol: string
): string {

  return symbol
    .trim()
    .toUpperCase();

}

function loadStopLosses():
  PortfolioStopLossMap {

  const value =
    localStorage.getItem(
      STORAGE_KEY
    );

  if (!value) {
    return {};
  }

  try {

    return JSON.parse(
      value
    ) as PortfolioStopLossMap;

  } catch {

    return {};

  }

}

function saveStopLosses(
  stopLosses:
    PortfolioStopLossMap
): void {

  localStorage.setItem(

    STORAGE_KEY,

    JSON.stringify(
      stopLosses
    )

  );

}

export function getSavedStopLoss(
  portfolioId: string,
  symbol: string
): SavedStopLoss | undefined {

  const stopLosses =
    loadStopLosses();

  return stopLosses
    [portfolioId]
    ?.[normalizeSymbol(symbol)];

}

export function initializeStopLoss(
  portfolioId: string,
  symbol: string,
  initialPrice: number
): SavedStopLoss {

  const existingStopLoss =
    getSavedStopLoss(
      portfolioId,
      symbol
    );

  if (existingStopLoss) {
    return existingStopLoss;
  }

  return saveHigherStopLoss(
    portfolioId,
    symbol,
    initialPrice,
    false,
  );

}

export function saveHigherStopLoss(
  portfolioId: string,
  symbol: string,
  price: number,
  isManual = true,
): SavedStopLoss {

  if (
    !Number.isFinite(price) ||
    price <= 0
  ) {

    throw new Error(
      "The stop-loss price must be greater than zero."
    );

  }

  const normalizedSymbol =
    normalizeSymbol(symbol);

  const stopLosses =
    loadStopLosses();

  const existingStopLoss =
    stopLosses
      [portfolioId]
      ?.[normalizedSymbol];

  if (
    existingStopLoss &&
    price < existingStopLoss.price
  ) {

    throw new Error(
      "A saved stop-loss price cannot be lowered."
    );

  }

  const savedStopLoss:
    SavedStopLoss = {

    price,

    updatedAt:
      new Date().toISOString(),

    isManual,

  };

  saveStopLosses({

    ...stopLosses,

    [portfolioId]: {

      ...stopLosses[portfolioId],

      [normalizedSymbol]:
        savedStopLoss,

    },

  });

  return savedStopLoss;

}