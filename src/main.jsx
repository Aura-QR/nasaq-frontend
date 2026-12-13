import React from "react";
import ReactDOM from "react-dom/client";
import { CssBaseline } from "@mui/material";

import App from "./App.jsx";
import "./index.css";

const CHUNK_RELOAD_KEY = "nasaq_chunk_reload_at";
const CHUNK_RELOAD_WINDOW_MS = 60_000;

window.addEventListener("vite:preloadError", (event) => {
  try {
    const lastReload = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || 0);
    if (lastReload && Date.now() - lastReload < CHUNK_RELOAD_WINDOW_MS) {
      return;
    }
    sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
  } catch {
    return;
  }
  event.preventDefault();
  window.location.reload();
});

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <CssBaseline />
    <App />
  </React.StrictMode>
);