/* App state. Persists under the same localStorage keys as the original app ("nebz.*"),
   so saved settings, receipt statuses and plans carry over. */
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { Demo } from "./core/demo.js";
import { Detect } from "./core/detect.js";
import { Engine } from "./core/engine.js";
import { I18N, SOL } from "./core/i18n.js";
import { makeFmt } from "./core/format.js";
import { createExports } from "./core/export.js";

const MEM = {};
export const LS = {
  get(k, d) { try { const v = localStorage.getItem("nebz." + k); if (v !== null) return JSON.parse(v); } catch { /* storage blocked */ } return k in MEM ? MEM[k] : d; },
  set(k, v) { MEM[k] = v; try { localStorage.setItem("nebz." + k, JSON.stringify(v)); } catch { /* storage blocked */ } },
};

export const DEFAULT_CFG = { tariff: 0.125, co2: 0.45, cop: 3.0, boilerEff: 0.9, building: "A binası" };

/* The demo building is analysed once and shared (landing page + app). */
let demoCache = null;
export function analyseDemo(cfg = DEFAULT_CFG) {
  if (demoCache && demoCache.cfgKey === cfg.cop + "|" + cfg.boilerEff) return demoCache;
  const g = Demo.generate();
  const det = Detect.fromSheets(g.sheets);
  const rows = Detect.build(det.ts, det.map);
  const R = Engine.analyze(rows, Detect.equipment(det.eq), cfg);
  demoCache = { R, det, sheets: g.sheets, map: det.map, cfgKey: cfg.cop + "|" + cfg.boilerEff };
  return demoCache;
}

const Ctx = createContext(null);

export function AppProvider({ children }) {
  const [lang, setLangState] = useState(() => LS.get("lang", "az"));
  const [cfg, setCfgState] = useState(() => ({ ...DEFAULT_CFG, ...LS.get("cfg", {}) }));
  const [status, setStatus] = useState(() => LS.get("status", {}));
  const [plan, setPlan] = useState(() => LS.get("plan", ["M1", "M3", "M10"]));
  const [costs, setCosts] = useState(() => LS.get("costs", {}));
  const [session, setSession] = useState(() => LS.get("session", null));
  const [data, setData] = useState(null); // { R, det, sheets, map, isDemo, srcName }

  const setLang = useCallback((l) => { setLangState(l); LS.set("lang", l); document.documentElement.lang = l; }, []);

  const loadDemo = useCallback(() => {
    const d = analyseDemo(cfg);
    setData({ ...d, isDemo: true, srcName: "demo" });
  }, [cfg]);

  /* returns null on success or an error message */
  const ingest = useCallback((sheets, mapOverride, srcName) => {
    const det = Detect.fromSheets(sheets);
    if (!det.ts) return I18N[lang].up_err;
    const map = mapOverride || det.map;
    const rows = Detect.build(det.ts, map);
    if (rows.length < 200) return I18N[lang].up_err;
    let nextCfg = cfg;
    if (det.ts.meta && det.ts.meta.name && srcName !== "demo") { nextCfg = { ...cfg, building: det.ts.meta.name }; setCfgState(nextCfg); LS.set("cfg", nextCfg); }
    const R = Engine.analyze(rows, Detect.equipment(det.eq), nextCfg);
    setData({ R, det, sheets, map, isDemo: srcName === "demo", srcName: srcName || data?.srcName || "" });
    return null;
  }, [cfg, lang, data]);

  const setCfg = useCallback((patch) => {
    setCfgState((c) => {
      const next = { ...c, ...patch };
      LS.set("cfg", next);
      /* COP and boiler efficiency feed the engine's gas estimate: re-run it */
      if (("cop" in patch || "boilerEff" in patch) && data) {
        const R = Engine.analyze(data.R.rows, Detect.equipment(data.det.eq), next);
        setData((d) => ({ ...d, R }));
      }
      return next;
    });
  }, [data]);

  const toggleStatus = useCallback((f) => {
    setStatus((s) => { const k = f.id + f.start; const next = { ...s, [k]: s[k] === "closed" ? "open" : "closed" }; LS.set("status", next); return next; });
  }, []);
  const togglePlan = useCallback((id) => {
    setPlan((p) => { const next = p.includes(id) ? p.filter((x) => x !== id) : [...p, id]; LS.set("plan", next); return next; });
  }, []);
  const setCost = useCallback((id, v) => {
    setCosts((c) => { const next = { ...c, [id]: Math.max(0, +v || 0) }; LS.set("costs", next); return next; });
  }, []);
  const signIn = useCallback((u) => { const s = { u }; LS.set("session", s); setSession(s); }, []);
  const signOut = useCallback(() => { LS.set("session", null); setSession(null); }, []);

  const value = useMemo(() => {
    const t = I18N[lang], s = SOL[lang], fmt = makeFmt(lang);
    const isOpen = (f) => status[f.id + f.start] !== "closed";
    const exports = () => createExports({ lang, cfg, status, plan, costs, R: data.R, isDemo: data.isDemo });
    return { lang, setLang, t, s, fmt, cfg, setCfg, status, isOpen, toggleStatus, plan, togglePlan, costs, setCost,
      session, signIn, signOut, data, R: data?.R, loadDemo, ingest, exports };
  }, [lang, setLang, cfg, setCfg, status, toggleStatus, plan, togglePlan, costs, setCost, session, signIn, signOut, data, loadDemo, ingest]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useApp = () => useContext(Ctx);

/* Traffic-light state of the building, same rule as the original app. */
export function lightState(R, isOpen) {
  if (!R) return "g";
  const end = R.period.to;
  if (R.findings.some((f) => f.kind === "work" && isOpen(f) && (Date.parse(end) - Date.parse(f.end)) / 864e5 <= 7)) return "r";
  return R.findings.some(isOpen) ? "y" : "g";
}

export async function hashPw(u, p) {
  const data = new TextEncoder().encode("nebz|" + u.toLowerCase() + "|" + p);
  try {
    if (!(window.crypto && crypto.subtle)) throw 0;
    const b = await crypto.subtle.digest("SHA-256", data);
    return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
  } catch {
    let h1 = 2166136261; for (const c of data) { h1 ^= c; h1 = Math.imul(h1, 16777619) >>> 0; } return "f" + h1.toString(16);
  }
}
