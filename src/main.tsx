/*
  App entry: renders the React tree.

  Also registers the ONE storage-error message (a small banner at the
  top of the screen). It appears only if saving fails, for example when
  the device's storage is full, so sales keep being counted in memory
  and the user knows the records were not saved.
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
  const banner = document.createElement("p");
  banner.id = "storage-error-banner";
  banner.textContent =
    "Could not save. The device's storage may be full — records after this point are not saved.";
  // Simple fixed position, page colours, big readable text (Nunito inherited).
  Object.assign(banner.style, {
    position: "fixed",
    top: "0",
    left: "0",
    right: "0",
    margin: "0",
    padding: "12px 16px",
    background: "#490B0C",
    color: "#F3E5C2",
    fontSize: "16px",
    zIndex: "9999",
  });
  document.body.appendChild(banner);
  // Keep it visible: clearing it would suggest the problem went away.
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
