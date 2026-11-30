import { useEffect } from "react";
import { useApp } from "./store.jsx";
import { useRoute } from "./ui.jsx";
import Landing from "./pages/Landing.jsx";
import Login from "./pages/Login.jsx";
import Shell from "./app/Shell.jsx";

export const PAGES = ["overview", "receipts", "solutions", "equipment", "zones", "reports", "data", "settings"];

export default function App() {
  const { session, lang } = useApp();
  const [path, go] = useRoute();
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useEffect(() => { scrollTo(0, 0); }, [path.split("/").slice(0, 3).join("/")]);

  if (path.startsWith("/app")) {
    if (!session) { go("/login"); return null; }
    const [, , page = "overview", sub = "0"] = path.split("/");
    return <Shell page={PAGES.includes(page) ? page : "overview"} sub={+sub || 0} />;
  }
  if (path === "/login") return <Login />;
  return <Landing />;
}
