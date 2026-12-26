import type { Theme } from "./services/storage/userPreferences";

export const THEMES: readonly { value: Theme; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "futuristic", label: "Futuristic" },
  { value: "matrix", label: "Matrix" },
  { value: "christmas", label: "Christmas" },
  { value: "salesforce", label: "Salesforce" },
  { value: "dynamics", label: "Dynamics 365" },
  { value: "sap", label: "SAP" },
  { value: "cnn", label: "CNN" },
  { value: "america", label: "America" },
  { value: "brazil", label: "Brazil" },
];

export function applyTheme(theme: Theme): void {
  for (const option of THEMES) {
    document.documentElement.classList.toggle(
      option.value === "light" ? "light" : option.value,
      option.value === theme,
    );
  }
}
