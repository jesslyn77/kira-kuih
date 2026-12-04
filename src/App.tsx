/*
  App: decides which screen to show.
  We use simple page state instead of a routing library,
  to keep the app small and simple.

  Phase 5: while the saved data cannot be read (storage.readFailed),
  a warning banner shows at the top of EVERY screen and saving is
  refused (see storage.ts).
*/

import { useState } from "react";
import { Home } from "./screens/Home";
import { Selling } from "./screens/Selling";
import { Ordering } from "./screens/Ordering";
import { Accounts } from "./screens/Accounts";
import { Settings } from "./screens/Settings";
import { DataBanner } from "./components/DataBanner";
import { loadData, isReadFailed } from "./storage";

type Page = "home" | "selling" | "ordering" | "accounts" | "settings";

export default function App() {
  const [page, setPage] = useState<Page>("home");
  const goHome = () => setPage("home");

  /* Checked once when the app starts (loadData sets the flag). */
  const [readFailed] = useState(() => {
    loadData();
    return isReadFailed();
  });

  const banner = readFailed ? <DataBanner /> : null;

  switch (page) {
    case "selling":
      return (
        <>
          {banner}
          <Selling goHome={goHome} />
        </>
      );
    case "ordering":
      return (
        <>
          {banner}
          <Ordering goHome={goHome} />
        </>
      );
    case "accounts":
      return (
        <>
          {banner}
          <Accounts goHome={goHome} />
        </>
      );
    case "settings":
      return (
        <>
          {banner}
          <Settings goHome={goHome} />
        </>
      );
    default:
      return (
        <>
          {banner}
          <Home go={setPage} />
        </>
      );
  }
}
