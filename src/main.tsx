/*
  App entry: renders the React tree.

  Also registers the ONE storage-error message: a banner at the top of
  the screen shown only if saving fails (for example storage full), so
  sales keep being counted in memory and the user knows records were
  not saved. It uses the SAME style as the unreadable-data banner
  (data-banner CSS class: cream fill, maroon border and text).
*/

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { setStorageErrorHandler } from "./storage";
import "./index.css";
import App from "./App";

// Plain, neutral message — never blaming anyone.
setStorageErrorHandler(() => {
  const existing = document.getElementById("storage-error-banner");
  if (existing) return; // already showing
  const banner = document.createElement("div");
  banner.id = "storage-error-banner";
  banner.className = "data-banner"; // same style as the unreadable-data banner
  const text = document.createElement("p");
  text.className = "data-banner-text";
  text.textContent =
    "Could not save. Your device's storage may be full — records after this point are not saved.";
  banner.appendChild(text);
  document.body.appendChild(banner);
  // Keep it visible: clearing it would suggest the problem went away.
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
