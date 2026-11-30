import { useEffect, useState } from "react";
import { Activity, ReceiptText, Lightbulb, Server, LayoutGrid, FileText, Database, Settings as Cog, Menu, X, LogOut, MessageSquareText } from "lucide-react";
import { useApp, lightState } from "../store.jsx";
import { Logo, LangSwitch, Tabs, StatusLight, go } from "../ui.jsx";
import Overview from "./Overview.jsx";
import Receipts from "./Receipts.jsx";
import Solutions from "./Solutions.jsx";
import Equipment from "./Equipment.jsx";
import Zones from "./Zones.jsx";
import Reports from "./Reports.jsx";
import Data from "./Data.jsx";
import Settings from "./Settings.jsx";
import Assistant from "./Assistant.jsx";

const NAV = [
  ["overview", Activity, ["s_pulse", "s_twin", "s_months"]],
  ["receipts", ReceiptText, ["s_open", "s_closed", "s_owners"]],
  ["solutions", Lightbulb, ["s_where", "s_prevent", "s_compare"]],
  ["equipment", Server, ["s_groups", "s_finger"]],
  ["zones", LayoutGrid, ["s_map", "s_duty", "s_rules"]],
  ["reports", FileText, ["s_files", "s_eis", "s_method"]],
  ["data", Database, ["s_upload", "s_columns", "s_quality"]],
];
const PAGE = { overview: Overview, receipts: Receipts, solutions: Solutions, equipment: Equipment, zones: Zones, reports: Reports, data: Data, settings: Settings };

function NavList({ page, openN, t, onPick }) {
  return (
    <nav className="flex flex-col gap-0.5" aria-label="Sections">
      {NAV.map(([k, I]) => (
        <a key={k} href={`#/app/${k}/0`} onClick={onPick} aria-current={page === k ? "page" : undefined}
          className={`group relative flex h-10 items-center gap-3 rounded-md px-3 text-[14px] transition-colors duration-300 ${page === k ? "bg-ink text-paper" : "text-muted hover:bg-ink/5 hover:text-ink"}`}>
          <I size={17} strokeWidth={1.6} aria-hidden />
          <span className="truncate">{t["p_" + k]}</span>
          {k === "receipts" && openN > 0 && <span className={`ml-auto rounded-sm px-1.5 font-mono text-[11px] ${page === k ? "bg-volt text-ink" : "bg-waste-tint text-waste"}`}>{openN}</span>}
        </a>
      ))}
    </nav>
  );
}

function Foot({ page, t, session, logout, onPick }) {
  return (
    <div className="mt-auto space-y-0.5 border-t border-line pt-3">
      <a href="#/app/settings/0" onClick={onPick} aria-current={page === "settings" ? "page" : undefined}
        className={`flex h-10 items-center gap-3 rounded-md px-3 text-[14px] transition-colors ${page === "settings" ? "bg-ink text-paper" : "text-muted hover:bg-ink/5 hover:text-ink"}`}><Cog size={17} strokeWidth={1.6} />{t.p_settings}</a>
      <button onClick={logout} className="flex h-10 w-full items-center gap-3 rounded-md px-3 text-[14px] text-muted hover:bg-ink/5 hover:text-ink"><LogOut size={17} strokeWidth={1.6} /><span className="truncate">{t.set_logout} · <span className="font-mono text-[12px]">{session?.u}</span></span></button>
    </div>
  );
}

export default function Shell({ page, sub }) {
  const { t, fmt, data, R, loadDemo, isOpen, cfg, session, signOut } = useApp();
  const [menu, setMenu] = useState(false);
  const [chat, setChat] = useState(false);
  useEffect(() => { if (!data) { const id = setTimeout(loadDemo, 20); return () => clearTimeout(id); } }, [data, loadDemo]);

  const nav = NAV.find((n) => n[0] === page);
  const Page = PAGE[page];
  const openN = R ? R.findings.filter(isOpen).length : 0;
  const st = lightState(R, isOpen);
  const stLabel = t["st_" + { g: "green", y: "yellow", r: "red" }[st]];
  const logout = () => { signOut(); go("/"); };

  return (
    <div className="grain min-h-screen lg:grid lg:grid-cols-[236px_minmax(0,1fr)]">
      {/* sidebar (desktop) */}
      <div className="hidden border-r border-line bg-surface lg:block">
      <aside className="sticky top-0 flex h-screen flex-col px-3 py-5">
        <a href="#/" className="mb-7 flex items-center gap-2.5 px-2"><Logo size={30} /><span className="display text-[22px]">Vatora</span></a>
        <NavList page={page} openN={openN} t={t} />
        <Foot page={page} t={t} session={session} logout={logout} />
      </aside>
      </div>

      {/* top bar (mobile/tablet) */}
      <div className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-paper/85 px-4 backdrop-blur-md lg:hidden">
        <a href="#/" className="flex items-center gap-2"><Logo size={26} /><span className="display text-[19px]">Vatora</span></a>
        <button onClick={() => setMenu((m) => !m)} className="ml-auto grid h-9 w-9 place-items-center rounded-md border border-line" aria-label="Menu" aria-expanded={menu}>{menu ? <X size={16} /> : <Menu size={16} />}</button>
      </div>
      {menu && (
        <div className="fixed inset-0 top-14 z-30 flex flex-col bg-surface p-4 lg:hidden fadein">
          <NavList page={page} openN={openN} t={t} onPick={() => setMenu(false)} />
          <div className="mt-4"><LangSwitch /></div>
          <Foot page={page} t={t} session={session} logout={logout} onPick={() => setMenu(false)} />
        </div>
      )}

      <main className="min-w-0 px-4 pb-24 pt-6 sm:px-6 lg:px-10 lg:pt-8">
        <header className="flex flex-wrap items-end gap-x-6 gap-y-4">
          <div className="min-w-0">
            <div className="kicker">{cfg.building}{R ? ` · ${fmt.dfmt(R.period.from)} – ${fmt.dfmt(R.period.to)}` : ""}</div>
            <h1 className="display mt-2 text-[clamp(34px,4.4vw,54px)] leading-none">{t["p_" + page]}</h1>
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2.5">
            <StatusLight state={st} label={stLabel} />
            <LangSwitch className="hidden h-9 sm:inline-flex" />
          </div>
        </header>
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-[12.5px] text-muted">
          <span className="inline-flex items-center gap-2"><span className={`h-1.5 w-1.5 rounded-full ${data?.isDemo ? "bg-volt" : "bg-ok"}`} />{data?.isDemo ? t.demo_note : t.real_note(data?.srcName || "")}</span>
          <span className="inline-flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-ok" />{t.offline_badge}</span>
        </div>
        {nav && <Tabs className="mt-6" items={nav[2].map((k) => t[k])} value={Math.min(sub, nav[2].length - 1)} onChange={(i) => go(`/app/${page}/${i}`)} />}
        <div className="mt-7">
          {R ? <div key={page + sub} className="fadein"><Page sub={Math.min(sub, (nav?.[2].length || 1) - 1)} /></div> : <Loading />}
        </div>
      </main>

      <button onClick={() => setChat((c) => !c)} aria-label={t.chat_title}
        className="fixed bottom-5 right-5 z-40 inline-flex h-12 items-center gap-2 rounded-full bg-ink pl-4 pr-5 text-[14px] text-paper shadow-[0_18px_40px_-14px_rgba(20,33,44,.6)] transition-transform duration-500 ease-out-expo hover:-translate-y-0.5">
        <MessageSquareText size={18} strokeWidth={1.6} /><span className="hidden sm:inline">{t.chat_title}</span>
      </button>
      {chat && R && <Assistant onClose={() => setChat(false)} />}
    </div>
  );
}

function Loading() {
  return (
    <div className="grid gap-4 sm:grid-cols-4">
      {[0, 1, 2, 3].map((i) => <div key={i} className="h-32 animate-pulse rounded-lg border border-line bg-surface" />)}
      <div className="h-80 animate-pulse rounded-lg border border-line bg-surface sm:col-span-4" />
    </div>
  );
}
