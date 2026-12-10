import { useEffect, useState } from "react";
import { Layout } from "./components/Layout";
import { Compare } from "./pages/Compare";
import { Dashboard } from "./pages/Dashboard";
import { SchemaDetail } from "./pages/SchemaDetail";

type Route =
  | { page: "dashboard" }
  | { page: "detail"; id: string }
  | { page: "compare"; source?: string; target?: string };

function readRoute(): Route {
  const raw = window.location.hash.replace(/^#\/?/, "");
  const [path, query = ""] = raw.split("?");
  const params = new URLSearchParams(query);

  if (path.startsWith("schemas/")) {
    let id = path.slice("schemas/".length);
    try {
      id = decodeURIComponent(id);
    } catch {
      // Keep the raw id if the hash was malformed; the API will report it.
    }
    return { page: "detail", id };
  }
  if (path === "compare") {
    return {
      page: "compare",
      source: params.get("source") ?? undefined,
      target: params.get("target") ?? undefined,
    };
  }
  return { page: "dashboard" };
}

export function App() {
  const [route, setRoute] = useState<Route>(readRoute);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(readRoute());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  return (
    <Layout>
      {route.page === "dashboard" && <Dashboard />}
      {route.page === "detail" && <SchemaDetail id={route.id} />}
      {route.page === "compare" && <Compare initialSource={route.source} initialTarget={route.target} />}
    </Layout>
  );
}
