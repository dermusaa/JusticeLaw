import React from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router-dom";
import App from "./App.jsx";
import { StoreProvider } from "./data/store.jsx";
import { AuthProvider } from "./data/auth.jsx";
import "./styles/tokens.css";
import "./styles/site.css";

// HashRouter keeps direct links and page refresh working on GitHub Pages (no server rewrites needed).
createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <HashRouter><StoreProvider><AuthProvider><App /></AuthProvider></StoreProvider></HashRouter>
  </React.StrictMode>
);
