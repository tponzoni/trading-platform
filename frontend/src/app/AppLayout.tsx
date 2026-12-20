// export function AppLayout() {
//   return (
//     <>
//       <h1>Bullly - Trading Platform</h1>
//       <p>Application Layout di tschesse</p>
//     </>
//   );
// }

import { Header } from "./Header/Header";
import { Workspace } from "./Workspace/Workspace";
import { StatusBar } from "./StatusBar/StatusBar";
import { LearningVideos } from "../features/decision-support/ui/LearningVideos";
import { useEffect } from "react";
import { loadUserPreferences } from "../shared/services/storage/userPreferencesService";

export function AppLayout() {
  useEffect(() => {
    document.documentElement.classList.toggle(
      "dark",
      loadUserPreferences().darkTheme,
    );
  }, []);

  return (
    <div className="flex h-screen flex-col bg-gray-50 text-gray-900">

      <Header />

      <Workspace />

      <LearningVideos />

      <StatusBar />

    </div>
  );
}