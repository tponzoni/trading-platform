import type { Workspace }
  from "../../../features/workspace/types";

import {
  DEFAULT_WORKSPACE,
} from "../../../features/workspace/defaults";

const STORAGE_KEY = "workspace";
const RECOVERY_KEY = "workspaceRecoveryBackup";

export function loadWorkspace(): Workspace {

  const json =
    localStorage.getItem(STORAGE_KEY);

  if (!json) {

    return DEFAULT_WORKSPACE;

  }

  try {
    const workspace = JSON.parse(json) as Partial<Workspace>;
    if (
      !Array.isArray(workspace.portfolios) ||
      workspace.portfolios.length === 0 ||
      typeof workspace.portfolioId !== "string"
    ) {
      throw new Error("Invalid workspace shape.");
    }

    return {
      ...DEFAULT_WORKSPACE,
      ...workspace,
      portfolios: workspace.portfolios,
      symbolNotes: Array.isArray(workspace.symbolNotes)
        ? workspace.symbolNotes
        : [],
    } as Workspace;
  } catch (error) {
    localStorage.setItem(RECOVERY_KEY, JSON.stringify({
      savedAt: new Date().toISOString(),
      original: json,
    }));
    console.error(
      "Unable to parse saved workspace; the original value was preserved in workspaceRecoveryBackup.",
      error,
    );

    const recoveredSymbols: string[] = [];
    try {
      const stopLosses = JSON.parse(localStorage.getItem("stopLosses") ?? "{}") as Record<
        string,
        Record<string, string>
      >;
      recoveredSymbols.push(...Object.keys(stopLosses[DEFAULT_WORKSPACE.portfolioId] ?? {}));
    } catch {
      // The workspace remains recoverable from workspaceRecoveryBackup.
    }

    const recovered = {
      ...DEFAULT_WORKSPACE,
      portfolios: DEFAULT_WORKSPACE.portfolios.map((portfolio, index) =>
        index === 0
          ? {
              ...portfolio,
              symbols: [...new Set([...portfolio.symbols, ...recoveredSymbols])],
              symbolOrder: [
                ...portfolio.symbolOrder ?? [],
                ...recoveredSymbols.filter(symbol =>
                  !portfolio.symbolOrder?.includes(symbol)),
              ],
            }
          : portfolio),
    };
    return recovered;
  }

}

export function saveWorkspace(
  workspace: Workspace
): void {

  localStorage.setItem(

    STORAGE_KEY,

    JSON.stringify(workspace)

  );

}

// export function updateWorkspace(
//   updates: Partial<Workspace>
// ): void {

//   const workspace = loadWorkspace();

//   saveWorkspace({
//     ...workspace,
//     ...updates,
//   });
// }