/*
  App: decides which screen to show.
  We use simple page state instead of a routing library,
  to keep the app small and simple.
*/

import { useState } from "react";
import { Home } from "./screens/Home";
import { ComingSoon } from "./screens/ComingSoon";
import { Selling } from "./screens/Selling";
import { Ordering } from "./screens/Ordering";
import { Accounts } from "./screens/Accounts";

type Page = "home" | "selling" | "ordering" | "accounts" | "settings";

export default function App() {
  const [page, setPage] = useState<Page>("home");
  const goHome = () => setPage("home");

  switch (page) {
    case "selling":
      return <Selling goHome={goHome} />;
    case "ordering":
      return <Ordering goHome={goHome} />;
    case "accounts":
      return <Accounts goHome={goHome} />;
    case "settings":
      return <ComingSoon title="Settings" goHome={goHome} />;
    default:
      return <Home go={setPage} />;
  }
}
