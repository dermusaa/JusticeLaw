import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, HashRouter } from "react-router-dom";

import App from "./App.jsx";
import { StoreProvider } from "./data/store.jsx";
import { AuthProvider } from "./data/auth.jsx";
import { LivePublicStore } from "./data/liveStore.jsx";
import { apiEnabled } from "./api/client.js";
import { initMotion } from "./motion.js";

import "./styles/tokens.css";
import "./styles/site.css";

// Preserve legacy deep links and keep emailed tokens in the fragment.
const Router = import.meta.env.VITE_SAME_ORIGIN === "true" && !location.hash.startsWith("#/")
  ? BrowserRouter : HashRouter;
class AppBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return <main className="section page"><div className="container narrow">
      <h1 className="h1">Unable to display this page</h1>
      <p role="alert">Check your connection and reload the page.</p>
      <button className="btn btn-gold" onClick={() => window.location.reload()}>Reload</button>
    </div></main>;
  }
}

const root = createRoot(document.getElementById("root"));
const DataProvider = apiEnabled ? LivePublicStore : StoreProvider;

root.render(
  <React.StrictMode>
    <Router>
      <DataProvider>
        <AuthProvider>
          <AppBoundary><App /></AppBoundary>
        </AuthProvider>
      </DataProvider>
    </Router>
  </React.StrictMode>,
);

const cleanupMotion = initMotion();

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    cleanupMotion?.();
  });
}
