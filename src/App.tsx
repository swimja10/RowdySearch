import { useEffect } from "react";
import { AnalyticsMode } from "./components/analytics/AnalyticsMode.tsx";
import { Button } from "./components/Button.tsx";
import { ClassPage } from "./components/ClassPage.tsx";
import { CoursePage } from "./components/CoursePage.tsx";
import { ErrorBoundary } from "./components/ErrorBoundary.tsx";
import { Footer } from "./components/Footer.tsx";
import { Header } from "./components/Header.tsx";
import { ProfessorPage } from "./components/ProfessorPage.tsx";
import { SearchPage } from "./components/SearchPage.tsx";
import { Problem, ReloadLink, StatusScreen } from "./components/StatusScreen.tsx";
import { LookupProvider } from "./context/LookupProvider.tsx";
import { useLookup } from "./context/useLookup.ts";
import { useGradeData } from "./hooks/useGradeData.ts";
import { askPageForFullScreen } from "./utils/hostPage.ts";

export default function App() {
  const { state, tryAgain } = useGradeData();

  if (state.status === "loading") {
    return (
      <StatusScreen>
        <h1>Loading professors...</h1>
        {state.isSlow && (
          <>
            <p className="text-sm">This is taking longer than usual.</p>
            <Button onClick={tryAgain}>Try again</Button>
          </>
        )}
      </StatusScreen>
    );
  }

  if (state.status === "failed") {
    // A reload is offered only after Try again was clicked and the load failed again.
    return (
      <StatusScreen>
        <Problem
          message="RowdySearch couldn't load its professor data."
          onRetry={tryAgain}
          offerReload={state.triedByHand}
        />
      </StatusScreen>
    );
  }

  return (
    <LookupProvider gradeData={state.gradeData}>
      <CurrentScreen />
    </LookupProvider>
  );
}

function CurrentScreen() {
  const { page, isAnalyticsOpen } = useLookup();

  // No Try again here: AnalyticsCrashed's button closes Analytical Mode, which takes this
  // ErrorBoundary (and the crash it caught) away.
  if (isAnalyticsOpen) {
    return (
      <ErrorBoundary name="Analytical Mode" fallback={() => <AnalyticsCrashed />}>
        <AnalyticsMode />
      </ErrorBoundary>
    );
  }

  // If a page crashes, the header stays, so Back and Home still work. Going to another page clears
  // the error: `page` is a new object after every move, and a new resetKey makes the ErrorBoundary
  // forget the crash. (The one exception is pressing Home on the untouched home page: goHome puts
  // back LookupProvider's one HOME_PAGE object, so the key is the same and Try again is the way
  // out.)
  return (
    <div className="flex min-h-screen flex-col gap-4 bg-zinc-900 p-4">
      <Header />
      <ErrorBoundary
        name={`the ${page.type} page`}
        resetKey={page}
        fallback={(retry) => (
          <Problem message="Something went wrong showing this page." onRetry={retry} />
        )}>
        <CurrentPage />
      </ErrorBoundary>
      <Footer />
    </div>
  );
}

// Analytical Mode crashed, maybe while stretched across the page. Shrink back to the sidebar
// so the page underneath can be used again, and offer a way back.
function AnalyticsCrashed() {
  const { closeAnalytics } = useLookup();

  useEffect(() => {
    askPageForFullScreen(false);
  }, []);

  return (
    <StatusScreen>
      <p>Something went wrong in Analytical Mode.</p>
      <Button onClick={closeAnalytics}>Back to the sidebar</Button>
      <ReloadLink />
    </StatusScreen>
  );
}

function CurrentPage() {
  const { page } = useLookup();

  switch (page.type) {
    case "search":
      return <SearchPage query={page.query} />;
    case "professor":
      return <ProfessorPage professorName={page.professorName} />;
    case "class":
      return <ClassPage professorName={page.professorName} courseCode={page.courseCode} />;
    case "course":
      return <CoursePage courseCode={page.courseCode} />;

    // `satisfies never` only matters to TypeScript: it complains here if a new page type has no
    // case above.
    default:
      throw new Error(`Invalid page: ${page satisfies never}`);
  }
}
