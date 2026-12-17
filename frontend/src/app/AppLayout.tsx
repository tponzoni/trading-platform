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

export function AppLayout() {
  return (
    <div className="flex h-screen flex-col">

      <Header />

      <Workspace />

      <LearningVideos />

      <StatusBar />

    </div>
  );
}