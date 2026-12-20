import type { TradeNote } from "../research/types";

export interface Deposit {
  timestampUtc: string;
  amount: number;
  description: string;
}

export interface Portfolio {
  id: string;
  name: string;
  currency: string;
  selectedSymbol: string;
  symbols: string[];
  symbolOrder?: string[];
  deposits: Deposit[];
  tradeNotes: TradeNote[];
  riskPercent: number;
  stopLossPercent: number;
  positions?: Position[];
}

export interface Trade {
  id: string;
  symbol: string;
  side: "BUY" | "SELL";
  quantity: number;
  price: number;
  timestamp: string;
}

export interface Position {
  symbol: string;
  quantity: number;
  averagePrice: number;
}