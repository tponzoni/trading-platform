import { useState } from "react";
import type { Position } from "../types";

type PositionEditorProps = {
  symbol: string;
  position: Position | undefined;
  onSave(position: Position): void;
  onRemove(): void;
  onClose(): void;
};

export function PositionEditor({
  symbol,
  position,
  onSave,
  onRemove,
  onClose,
}: PositionEditorProps) {
  const [quantity, setQuantity] = useState(position?.quantity.toString() ?? "");
  const [averagePrice, setAveragePrice] = useState(position?.averagePrice.toString() ?? "");
  const quantityNumber = Number(quantity);
  const averagePriceNumber = Number(averagePrice);
  const valid = Number.isFinite(quantityNumber) && quantityNumber > 0 &&
    Number.isFinite(averagePriceNumber) && averagePriceNumber > 0;

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <form
        aria-label={`${position ? "Edit" : "Add"} ${symbol} position`}
        className="w-full max-w-xs rounded-lg border border-gray-200 bg-white p-4 shadow-xl"
        onSubmit={event => {
          event.preventDefault();
          if (!valid) return;
          onSave({
            symbol,
            quantity: quantityNumber,
            averagePrice: averagePriceNumber,
          });
        }}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">{symbol} holdings</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="px-1 text-gray-500 hover:text-gray-900">×</button>
        </div>
        <label className="mb-3 block text-sm">
          Shares
          <input
            autoFocus
            required
            min="0.000001"
            step="any"
            type="number"
            value={quantity}
            onChange={event => setQuantity(event.target.value)}
            className="mt-1 block w-full rounded border border-gray-300 px-2 py-1"
          />
        </label>
        <label className="block text-sm">
          Average entry price
          <input
            required
            min="0.000001"
            step="any"
            type="number"
            value={averagePrice}
            onChange={event => setAveragePrice(event.target.value)}
            className="mt-1 block w-full rounded border border-gray-300 px-2 py-1"
          />
        </label>
        <div className="mt-4 flex items-center justify-between gap-2">
          {position ? (
            <button type="button" onClick={onRemove} className="text-xs text-red-600 hover:underline">
              Remove holding
            </button>
          ) : <span />}
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="rounded px-3 py-1 text-sm hover:bg-gray-100">Cancel</button>
            <button type="submit" disabled={!valid} className="rounded bg-blue-600 px-3 py-1 text-sm text-white disabled:opacity-50">Save</button>
          </div>
        </div>
      </form>
    </div>
  );
}
