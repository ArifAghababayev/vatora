import { useMemo, useState } from "react";
import { useApp } from "../store.jsx";
import { Panel, Seg } from "../ui.jsx";
import { Building } from "../charts.jsx";
import { Engine } from "../core/engine.js";

/* Open-space floor plan. Zone occupancy is simulated from the building's turnstile count
   (the hackathon file has no floor or zone data); the original rules are kept unchanged. */
const ZONES = [
  { k: "osA", n: { az: "Open space A", en: "Open space A", ru: "Open space A" }, x: 20, y: 20, w: 330, h: 190, share: 0.42 },
  { k: "osB", n: { az: "Open space B", en: "Open space B", ru: "Open space B" }, x: 360, y: 20, w: 260, h: 190, share: 0.32 },
  { k: "meet", n: { az: "Toplantı otağı", en: "Meeting room", ru: "Переговорная" }, x: 630, y: 20, w: 150, h: 120, share: 0.08 },
  { k: "off", n: { az: "Kabinetlər", en: "Offices", ru: "Кабинеты" }, x: 630, y: 150, w: 150, h: 170, share: 0.12 },
  { k: "lounge", n: { az: "İstirahət / mətbəx", en: "Lounge / kitchen", ru: "Отдых / кухня" }, x: 20, y: 220, w: 220, h: 100, share: 0.04 },
  { k: "print", n: { az: "Arxiv / printer", en: "Archive / print", ru: "Архив / печать" }, x: 250, y: 220, w: 370, h: 100, share: 0.02 },
];
const sampleDay = (R, work) => { const D = R.days.filter((d) => d.work === work); return D.slice().sort((a, b) => Math.abs(a.res) - Math.abs(b.res))[Math.floor(D.length * 0.1)] || D[0]; };
function zoneOcc(day, hour, floor, rule) {
  const r = day.rows.find((q) => q.h === hour) || day.rows[0], floors = 5, total = r.occ;
  return ZONES.map((z, i) => {
    if (!day.work) return rule === "nebz" ? (floor === 1 && z.k === "osA" ? total : 0) : floor === 1 && (z.k === "osA" || z.k === "off") ? Math.round(total / 2) : floor === 3 && z.k === "osB" ? Math.max(0, total - 2 * Math.round(total / 2)) : 0;
    const seed = Math.sin(floor * 12.9 + i * 78.2 + hour * 3.1) * 0.5 + 0.5;
    let n = Math.max(0, Math.round((total / floors) * z.share * (0.75 + seed * 0.5)));
    if (hour >= 19 && z.k !== "off") n = Math.max(0, n - 1);
    return n;
  });
}
function zoneMode(day, hour, n, rule) {
  if (rule === "nebz") { if (n > 0) return "comfort"; return day.work && (hour === 7 || hour === 8) ? "comfort" : "eco"; }
  if (day.work) return hour >= 7 && hour <= 19 ? "comfort" : "eco";
  return "semi";
}
const COL = { comfort: "#FBE6A6", eco: "#D6ECDF", semi: "#F6D9CF", waste: "#F2A28A" };

export default function Zones({ sub }) {
  if (sub === 1) return <Duty />;
  if (sub === 2) return <Rules />;
  return <FloorMap />;
}

function FloorMap() {
  const { t, fmt, R, cfg, lang } = useApp();
  const [floor, setFloor] = useState(1), [hour, setHour] = useState(10), [dayT, setDayT] = useState("work"), [rule, setRule] = useState("nebz");
  const day = useMemo(() => sampleDay(R, dayT === "work"), [R, dayT]);
  const occ = zoneOcc(day, hour, floor, rule);
  let wasteZones = 0;
  const zones = ZONES.map((z, i) => {
    const n = occ[i], mode = zoneMode(day, hour, n, rule), waste = (mode === "comfort" || mode === "semi") && n === 0 && !(rule === "nebz" && day.work && (hour === 7 || hour === 8));
    if (waste) wasteZones++;
    return { z, n, mode, waste };
  });
  const cap = (s) => s.replace(/^./, (c) => c.toUpperCase());
  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
      <Panel pad={false}>
        <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3.5 sm:px-6">
          <Seg value={floor} onChange={setFloor} items={[1, 2, 3, 4, 5].map((f) => [f, String(f)])} />
          <Seg value={dayT} onChange={setDayT} items={[["work", cap(t.workdays)], ["non", cap(t.nonwork_days)]]} />
          <Seg value={rule} onChange={setRule} items={[["bms", t.z_rule_now], ["nebz", t.z_rule_nebz]]} />
          <label className="flex min-w-[200px] flex-1 items-center gap-3 text-[13px]"><span className="whitespace-nowrap text-muted">{t.z_time}: <b className="font-mono text-ink">{fmt.hh(hour)}</b></span>
            <input type="range" min="0" max="23" value={hour} onChange={(e) => setHour(+e.target.value)} aria-label={t.z_time} /></label>
        </div>
        <div className="p-4 sm:p-6">
          <svg viewBox="0 0 800 340" className="w-full">
            <rect x="6" y="6" width="788" height="328" fill="#FBF9F5" stroke="#D8D1C4" />
            {zones.map(({ z, n, mode, waste }) => {
              const cols = Math.max(2, Math.floor((z.w - 30) / 46)), rowsN = Math.max(1, Math.floor((z.h - 60) / 40));
              const desks = [];
              let k = 0;
              for (let r = 0; r < rowsN; r++) for (let c = 0; c < cols; c++) { const dx = z.x + 18 + c * 46, dy = z.y + 56 + r * 40; desks.push(<g key={k}><rect x={dx} y={dy} width="34" height="20" fill="rgba(255,255,255,.8)" stroke="rgba(20,33,44,.14)" />{k < n && <circle cx={dx + 17} cy={dy + 28} r="5.5" fill="#0B3B4F" />}</g>); k++; }
              return (
                <g key={z.k}>
                  <rect x={z.x} y={z.y} width={z.w} height={z.h} fill={waste ? COL.waste : COL[mode]} stroke={waste ? "#B83A22" : "#C9C0B0"} strokeWidth={waste ? 2 : 1} style={{ transition: "fill .6s var(--ease)" }} />
                  <text x={z.x + 14} y={z.y + 24} fontSize="13" fontWeight="600" fill="#14212C">{z.n[lang]}</text>
                  <text x={z.x + 14} y={z.y + 42} fontSize="11.5" fill="#3E4A55">{n} {t.z_people} · {mode === "eco" ? t.z_eco : waste ? t.z_waste : t.z_comfort}</text>
                  {desks}
                  {n > k && <text x={z.x + z.w - 12} y={z.y + 24} textAnchor="end" fontSize="11" fontWeight="700" fill="#0B3B4F">+{n - k}</text>}
                  <circle cx={z.x + z.w - 16} cy={z.y + z.h - 16} r="7" fill={waste ? "#E4572E" : mode === "eco" ? "#2FB673" : "#F2B705"} />
                </g>
              );
            })}
          </svg>
          <p className="mt-3 text-[12.5px] text-muted"><span className="font-mono">{fmt.dfmt(day.day)}</span> · {fmt.nf(day.rows.find((q) => q.h === hour)?.temp ?? 0, 1)} °C · {t.z_note}</p>
        </div>
      </Panel>
      <Panel title={t.z_title} sub={`${cfg.building} · ${floor}`}>
        <div className="space-y-2 text-[13px]">
          {[[COL.comfort, t.z_comfort], [COL.eco, t.z_eco], [COL.waste, t.z_waste]].map(([c, l]) => <div key={l} className="flex items-center gap-2.5"><i className="h-3.5 w-3.5 border border-line" style={{ background: c }} />{l}</div>)}
        </div>
        <div className="mt-6 border-t border-line pt-4">
          <div className="kicker">{t.z_waste}</div>
          <div className={`display num mt-2 text-[56px] leading-none ${wasteZones ? "text-waste" : "text-ok"}`}>{wasteZones}<span className="ml-1 font-sans text-[14px] text-muted">/ {ZONES.length}</span></div>
        </div>
        <Building className="mt-4" scale={16} states={Array.from({ length: 5 }, (_, i) => (i + 1 === floor ? (wasteZones ? ["waste", "lit"] : "lit") : day.work && hour >= 8 && hour <= 18 ? "lit" : rule === "nebz" ? "eco" : "dim"))} />
      </Panel>
    </div>
  );
}

function Duty() {
  const { t, fmt, R, cfg } = useApp();
  const [kept, setKept] = useState(1), [share, setShare] = useState(45);
  const nf2 = R.findings.find((f) => f.kind === "nonwork");
  const nightRef = nf2 ? nf2.nightRef : Engine.median(R.rows.filter((r) => !r.isWork).map((r) => r.kwh));
  const totalZones = 5 * ZONES.length;
  const extra = R.quality.nonWorkDays * 24 * nightRef * (share / 100) * (1 - kept / totalZones) * 0.5;
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Panel title={t.z_duty_title} sub={t.z_duty_sub}>
        <div className="space-y-5">
          <label className="block text-[13px]"><span className="text-muted">{t.z_active}: <b className="text-ink">{kept}</b> / {totalZones}</span><input className="mt-2" type="range" min="1" max={totalZones} value={kept} onChange={(e) => setKept(+e.target.value)} /></label>
          <label className="block text-[13px]"><span className="text-muted">{t.z_hvac_share}: <b className="text-ink">{share}%</b></span><input className="mt-2" type="range" min="20" max="70" value={share} onChange={(e) => setShare(+e.target.value)} /></label>
        </div>
        <div className="mt-7 grid grid-cols-2 border-y border-line">
          <div className="py-4"><div className="kicker">{t.z_extra}</div><div className="display num mt-2 text-[40px] leading-none">{fmt.nf(extra)}<span className="ml-1 font-sans text-[13px] text-muted">{fmt.u.kwh}</span></div></div>
          <div className="border-l border-line py-4 pl-5"><div className="kicker">AZN</div><div className="display num mt-2 text-[40px] leading-none text-ok">{fmt.nf(extra * cfg.tariff)}</div></div>
        </div>
        <p className="mt-4 font-mono text-[11.5px] leading-relaxed text-muted">{fmt.nf(R.quality.nonWorkDays)} {t.nonwork_days} × 24 × {fmt.nf(nightRef, 1)} {fmt.u.kw} × {share}% × (1 − {kept}/{totalZones}) × 0,5</p>
        <p className="mt-2 text-[12.5px] text-muted">{t.z_note}</p>
      </Panel>
      <div className="graph-paper grid place-items-center rounded-lg border border-line bg-surface p-8">
        <Building className="w-full max-w-[460px]" scale={30} states={Array.from({ length: 5 }, (_, i) => (i === 0 ? ["lit", "eco", "eco"] : "eco"))} />
      </div>
    </div>
  );
}

function Rules() {
  const { t } = useApp();
  return (
    <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
      <Panel pad={false}>
        <ol>{t.z_rules_list.map(([a, b], i) => (
          <li key={i} className={`grid grid-cols-[40px_minmax(0,1fr)] gap-4 px-5 py-4 sm:px-6 ${i ? "border-t border-line-soft" : ""}`}>
            <span className="font-mono text-[12px] text-faint pt-0.5">{String(i + 1).padStart(2, "0")}</span>
            <div><div className="font-medium">{a}</div><div className="mt-1 text-[13.5px] leading-relaxed text-muted">{b}</div></div>
          </li>))}</ol>
      </Panel>
      <div className="graph-paper grid place-items-center rounded-lg border border-line bg-surface p-8">
        <Building className="w-full max-w-[440px]" scale={30} states={[["eco", "lit"], "eco", ["lit", "eco", "eco"], "eco", "eco"]} />
      </div>
    </div>
  );
}
