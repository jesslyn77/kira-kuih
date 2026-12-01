/*
  "Coming soon" page for Ordering, Accounts and Settings.
  These are built in later phases (PROJECT_BRIEF.md section 7).
*/

import { TopBar } from "../components";

interface ComingSoonProps {
  title: string;
  goHome: () => void;
}

export function ComingSoon({ title, goHome }: ComingSoonProps) {
  return (
    <div className="page">
      <TopBar title={title} onHome={goHome} />
      <div className="card" style={{ padding: 40, textAlign: "center" }}>
        <div style={{ fontSize: 60, marginBottom: 12 }}>🛠️</div>
        <h2 style={{ fontSize: 30, marginBottom: 12 }}>Coming soon</h2>
        <p style={{ fontSize: 20 }}>
          This page is not ready yet. Please use the SELLING page for now.
        </p>
      </div>
    </div>
  );
}
