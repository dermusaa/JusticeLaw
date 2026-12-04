import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, HashRouter } from "react-router-dom";
import App from "./App.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import "./styles/tokens.css";
import "./styles/global.css";
import "./styles/home.css";
import "./styles/pages.css";
import "./styles/responsive.css"; // keep last so breakpoints win

// GitHub Pages cannot rewrite deep links to index.html, so the static demo uses #/ URLs.
const Router = import.meta.env.VITE_STATIC_DEMO === "1" ? HashRouter : BrowserRouter;

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Router>
      <AuthProvider><App /></AuthProvider>
    </Router>
  </React.StrictMode>
);
