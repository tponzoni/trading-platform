import { Panel } from "../../../shared/components/Panel/Panel";
import { useWorkspace } from "../../../app/providers/WorkspaceProvider";

import type { Portfolio } from "../types";

import { DEFAULT_PORTFOLIOS } from "../defaults";
import { PortfolioOverview } from "./PortfolioOverview";
import { ResearchNotes } from "../../research/ui/ResearchNotes";

import {
    exportMarketCacheSymbols,
} from "../../market/services/exportMarketCache";

export function PortfolioManager() {
    const { workspace, setWorkspace } = useWorkspace();

    const selectedPortfolio =
        workspace.portfolios.find(
            (portfolio) =>
                portfolio.id ===
                workspace.portfolioId,
        );

    const selectedSymbols =
        selectedPortfolio?.symbols ?? [];

    function handlePortfolioSelected(portfolioId: string) {
        setWorkspace((current) => ({
            ...current,
            portfolioId,
        }));
    }

    function handlePortfolioDeleted(portfolioId: string) {
        const portfolio = workspace.portfolios.find(
            (portfolio) => portfolio.id === portfolioId,
        );

        if (!portfolio) {
            return;
        }

        // Never allow deleting the Default portfolio.
        if (portfolio.id === "11111111-1111-1111-1111-111111111111") {
            alert("You cannot remove the default portfolio.");
            return;
        }

        // Never allow deleting the last portfolio.
        if (workspace?.portfolios?.length === 1) {
            alert("You cannot remove the last portfolio.");
            return;
        }

        const portfolios = workspace.portfolios.filter(
            (portfolio) => portfolio.id !== portfolioId,
        );

        const selectedPortfolio = portfolios[portfolios.length - 1];

        setWorkspace((current) => ({
            ...current,
            portfolios,
            portfolioId: selectedPortfolio.id,
        }));
    }

    function handleNewPortfolio() {
        const name = window.prompt("Portfolio name");

        if (!name) {
            return;
        }

        const trimmedName = name.trim();

        if (
            workspace.portfolios.some(
                (portfolio) =>
                    portfolio.name.toLowerCase() ===
                    trimmedName.toLowerCase(),
            )
        ) {
            alert("Portfolio already exists.");
            return;
        }

        const portfolio: Portfolio = {
            id: crypto.randomUUID(),
            name: trimmedName,
            symbols: [],
            deposits: [],
            tradeNotes: [],
            currency: "USD",
            selectedSymbol: "",
            riskPercent: 2,
            stopLossPercent: 15,
        };

        setWorkspace((current) => ({
            ...current,
            portfolioId: portfolio.id,
            portfolios: [...current.portfolios, portfolio],
        }));
    }

    return (
        <Panel title="">
            <div className="flex flex-col gap-4">
                <div className="flex flex-wrap gap-2">
                    {workspace.portfolios.map((portfolio) => (
                        <button
                            key={portfolio.id}
                            onClick={() =>
                                handlePortfolioSelected(portfolio.id)
                            }
                            onDoubleClick={() =>
                                handlePortfolioDeleted(portfolio.id)
                            }
                            className={
                                portfolio.id === workspace.portfolioId
                                    ? "rounded-md border border-blue-600 bg-blue-600 px-4 py-2 text-white"
                                    : "rounded-md border border-gray-300 bg-gray-100 px-4 py-2 hover:bg-blue-100"
                            }
                        >
                            {portfolio.id ===
                                "11111111-1111-1111-1111-111111111111"
                                ? DEFAULT_PORTFOLIOS[0].name
                                : portfolio.name}
                        </button>
                    ))}

                    <button
                        onClick={handleNewPortfolio}
                        className="rounded-md border border-blue-500 bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
                    >
                        +
                    </button>

                    <button
                        type="button"
                        onClick={() => {
                            void exportMarketCacheSymbols(
                                selectedSymbols,
                            );
                        }}
                        className="rounded border px-3 py-1 text-sm"
                    >
                        Cache
                    </button>
                </div>

                <PortfolioOverview
                    portfolio={workspace.portfolios.find(
                        (portfolio) =>
                            portfolio.id === workspace.portfolioId,
                    )}
                    quote={workspace.quote}
                />

                <ResearchNotes />
            </div>
        </Panel>
    );
}