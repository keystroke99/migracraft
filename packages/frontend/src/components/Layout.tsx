import type { ReactNode } from "react";

export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#/">
          <span className="brand-mark">M</span>
          <span className="brand-name">MIGRACRAFT</span>
        </a>
        <span className="brand-subtitle">Schema intelligence, local first</span>
        <nav className="topnav">
          <a href="#/">Dashboard</a>
          <a href="#/compare">Compare</a>
        </nav>
        <span className="local-badge"><span className="status-dot" /> Local instance</span>
      </header>
      <main className="main">{children}</main>
      <footer className="footer">
        MIGRACRAFT · Milestone 1 · Synthetic schemas only · No database connections
      </footer>
    </div>
  );
}
