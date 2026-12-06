import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
class AppBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error)
      return (
        <main className="load-failure">
          <h1>GeoMine could not render this view</h1>
          <p role="alert">{this.state.error.message}</p>
          <button
            className="button primary"
            onClick={() => window.location.reload()}
          >
            Reload the app
          </button>
        </main>
      );
    return this.props.children;
  }
}
ReactDOM.createRoot(document.getElementById("root")!).render(
  <AppBoundary>
    <App />
  </AppBoundary>,
);
