import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { ErrorBoundary } from "./components/ErrorBoundary.tsx";
import { CrashScreen } from "./components/StatusScreen.tsx";
import "./index.css";

// Where the sidebar starts: index.html loads this file, which draws <App /> into its #root element.
// (The "!" tells TypeScript a value is never null. index.html always has #root.)
// This ErrorBoundary is the last line of defense: a crash that nothing closer caught shows
// CrashScreen, not an empty sidebar. ErrorBoundary calls `fallback` with its own retry function.
// StrictMode only does something during `npm run dev`: it runs every effect twice, to catch ones
// that don't clean up after themselves.
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary name="the sidebar" fallback={(retry) => <CrashScreen onRetry={retry} />}>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
