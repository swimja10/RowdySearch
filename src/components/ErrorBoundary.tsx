import { Component, type ErrorInfo, type ReactNode } from "react";

type ErrorBoundaryProps = {
  // What crashed, for the console: "Analytical Mode", "the Median Grade section"...
  name: string;
  // What to show instead. `retry` draws the children again.
  fallback: (retry: () => void) => ReactNode;
  // Changing this (like going to another page) draws the children again too.
  resetKey?: unknown;
  children: ReactNode;
};

type ErrorBoundaryState = {
  failed: boolean;
  resetKey: unknown;
};

// Catches a crash in whatever is drawn inside it and shows `fallback` in its place. (With nothing
// to catch it, React removes everything on screen and the sidebar is left empty.) The one closest
// to a crash catches it: there is one around the whole sidebar (main.tsx), around Analytical Mode
// and around each page (App.tsx), and around each titled part of a page (Section.tsx).
//
// It only catches crashes that happen while React is drawing what's inside (or running its
// effects). A crash in a click handler, or in code that runs later (a timer, after an `await`), is
// not caught.
//
// React can only do this with a class component. After a crash it calls, in this order:
// getDerivedStateFromError (sets failed), render (shows the fallback), componentDidCatch (logs it).
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { failed: false, resetKey: this.props.resetKey };

  // What this returns is put into `state`.
  static getDerivedStateFromError() {
    return { failed: true };
  }

  // React calls this before every draw, the one right after a crash included. Then resetKey is
  // still the one remembered, and returning null leaves `state` (and the crash) as it is. A
  // different resetKey forgets the crash. (=== on an object asks "is it the very same object?")
  static getDerivedStateFromProps(props: ErrorBoundaryProps, state: ErrorBoundaryState) {
    if (props.resetKey === state.resetKey) return null;
    return { failed: false, resetKey: props.resetKey };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error(`RowdySearch: ${this.props.name} crashed.`, error, info.componentStack);
  }

  // An arrow function, so `this` is still the ErrorBoundary when a button calls it.
  retry = () => this.setState({ failed: false });

  render() {
    return this.state.failed ? this.props.fallback(this.retry) : this.props.children;
  }
}
