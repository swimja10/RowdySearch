// What the sidebar shows while it loads and when something went wrong. StatusScreen and CrashScreen
// fill the whole sidebar. Problem is a smaller box, also used inside pages and sections and on the
// website's compare page. ReloadLink is also used when Analytical Mode crashes (App.tsx).
import { useEffect, type ReactNode } from "react";
import { Button } from "./Button.tsx";
import { askPageForFullScreen } from "../utils/hostPage.ts";

type StatusScreenProps = {
  children: ReactNode;
};

export function StatusScreen({ children }: StatusScreenProps) {
  return (
    <div className="flex min-h-screen flex-col items-center gap-3 bg-zinc-900 px-4 py-12 text-center text-zinc-400">
      {children}
    </div>
  );
}

type ProblemProps = {
  message: string;
  onRetry: () => void;
  // Reloading starts the sidebar over, so it's only offered once trying again hasn't worked.
  offerReload?: boolean;
};

export function Problem({ message, onRetry, offerReload = false }: ProblemProps) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl bg-zinc-800 p-6 text-center text-sm text-zinc-300">
      <p>{message}</p>
      <Button onClick={onRetry}>Try again</Button>
      {offerReload && <ReloadLink />}
    </div>
  );
}

// The last resort: start the sidebar over. index.html is the sidebar's own page, so this link
// reloads only the sidebar, not the website it sits on.
export function ReloadLink() {
  return (
    <p className="text-xs text-zinc-500">
      Still not working?{" "}
      <a href="index.html" className="text-orange-400 hover:underline">
        Reload RowdySearch
      </a>
    </p>
  );
}

type CrashScreenProps = {
  onRetry: () => void;
};

// Shown in place of the whole sidebar when it crashed and nothing closer caught it (see main.tsx).
// If it crashed in Analytical Mode, the sidebar may still be stretched across the page, so it
// shrinks back first (as AnalyticsCrashed in App.tsx does) and the page can be used again.
export function CrashScreen({ onRetry }: CrashScreenProps) {
  useEffect(() => {
    askPageForFullScreen(false);
  }, []);

  return (
    <StatusScreen>
      <Problem message="Something went wrong in RowdySearch." onRetry={onRetry} offerReload />
    </StatusScreen>
  );
}
