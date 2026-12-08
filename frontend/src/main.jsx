import React from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router-dom";

import App from "./App.jsx";
import { StoreProvider } from "./data/store.jsx";
import { AuthProvider } from "./data/auth.jsx";
import { initMotion } from "./motion.js";

import "./styles/tokens.css";
import "./styles/site.css";

const root = createRoot(document.getElementById("root"));

root.render(
  <React.StrictMode>
    <HashRouter>
      <StoreProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </StoreProvider>
    </HashRouter>
  </React.StrictMode>,
);

const cleanupMotion = initMotion();

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    cleanupMotion?.();
  });
}
