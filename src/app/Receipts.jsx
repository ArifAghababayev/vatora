import { Printer, Check, RotateCcw } from "lucide-react";
import { useApp } from "../store.jsx";
import { Button, Panel, TypeIcon } from "../ui.jsx";
import { TYPE_COLOR } from "../core/solutions.js";
import Kpis from "./Kpis.jsx";

export default function Receipts({ sub }) {
  const { t, fmt, R, isOpen, cfg, lang } = useApp();

  if (sub === 2) {
    const roles = {};
    for (const f of R.findings) { const o = t.T[f.type].o; (roles[o] = roles[o] || []).push(f); }
    const chain = { az: ["Operator", "Baş mühəndis", "Təsərrüfat müdiri", "Qurum rəhbəri"], en: ["Operator", "Chief engineer", "Facilities head", "Agency head"], ru: ["Оператор", "Главный инженер", "Завхоз", "Руководитель"] }[lang];
    const cols = ["#0B3B4F", "#B83A22", "#1E7A4F", "#8A6A00", "#5B4BB2"];
    return (
      <div className="space-y-5">
        <Kpis />
        <Panel title={t.owners_title} sub={t.owners_sub}>
          <ul>
            {Object.entries(roles).map(([o, fs], i) => {
              const k = fs.reduce((a, f) => a + f.excess, 0), op = fs.filter(isOpen).length;
              return (
                <li key={o} className="grid grid-cols-[44px_minmax(0,1fr)] items-start gap-4 border-t border-line-soft py-4 sm:grid-cols-[44px_minmax(0,1fr)_auto]">
                  <span className="grid h-11 w-11 place-items-center rounded-full font-mono text-[13px] text-white" style={{ background: cols[i % 5] }}>{o.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase()}</span>
                  <div className="min-w-0">
                    <div className="font-medium">{o}</div>
                    <div className="mt-0.5 font-mono text-[11.5px] text-muted">{fs.map((f) => f.id).join(", ")} · {op} {t.r_open.toLowerCase()}</div>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[12px] text-muted">{t.esc}:
                      {chain.map((c, j) => <span key={j} className={`inline-flex items-center gap-1.5 ${j === 0 ? "font-medium text-ink" : ""}`}>{j > 0 && <span className="text-faint">→</span>}{c}</span>)}
                    </div>
                  </div>
                  <div className="col-start-2 sm:col-start-auto sm:text-right"><div className="display num text-[24px] leading-none">{fmt.azn(k * cfg.tariff)}</div><div className="mt-1 font-mono text-[11.5px] text-muted">{fmt.kwh(k)}</div></div>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>
    );
  }

  const list = R.findings.filter((f) => (sub === 0 ? isOpen(f) : !isOpen(f)));
  return (
    <div className="space-y-5">
      <Kpis />
      {list.length ? (
        <div className="grid gap-5 xl:grid-cols-2">{list.map((f) => <ReceiptCard key={f.id} f={f} />)}</div>
      ) : <Panel><p className="text-muted">{t.r_none}</p></Panel>}
      {R.gas.m3 > 0 && <p className="text-[12.5px] text-muted">{t.gas_line(fmt.nf(R.gas.m3))}</p>}
    </div>
  );
}

export function ReceiptCard({ f }) {
  const { t, fmt, R, isOpen, toggleStatus, cfg, exports } = useApp();
  const T = t.T[f.type], open = isOpen(f);
  const daysOpen = Math.max(0, Math.round((Date.parse(R.period.to) - Date.parse(f.detectDay)) / 864e5));
  const mx = f.twin ? Math.max(f.peak.kwh, f.twin.kwh) : 1;
  return (
    <article id={"r-" + f.id} className={`relative flex flex-col overflow-hidden rounded-sm border border-line bg-raised transition-shadow duration-500 hover:shadow-[0_24px_50px_-30px_rgba(11,59,79,.35)] ${open ? "" : "opacity-90"}`}>
      <div className="h-[3px]" style={{ background: TYPE_COLOR[f.type] }} />
      <header className="flex flex-wrap items-start gap-4 p-5 sm:p-6">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md border border-line" style={{ color: TYPE_COLOR[f.type] }}><TypeIcon type={f.type} /></span>
        <div className="min-w-0 flex-1">
          <div className="kicker">{t.r_receipt} · {f.id}</div>
          <h3 className="display mt-1.5 text-[22px] leading-snug">{T.t}</h3>
        </div>
        <div className="text-right">
          <div className="display num text-[38px] leading-none text-waste">{fmt.nf(f.excess * cfg.tariff)}</div>
          <div className="mt-1 font-mono text-[11.5px] text-muted">AZN · {fmt.kwh(f.excess)}</div>
        </div>
      </header>
      <div className="dash-line mx-5 sm:mx-6" />
      <dl className="grid grid-cols-1 gap-x-6 gap-y-3 p-5 text-[13.5px] sm:grid-cols-[150px_minmax(0,1fr)] sm:p-6">
        <dt className="text-muted">{t.r_period}</dt>
        <dd>{f.kind === "nonwork" ? `${f.days} ${t.nonwork_days} (${fmt.dfmt(f.start)} – ${fmt.dfmt(f.end)})` : `${fmt.dfmt(f.start)} – ${fmt.dfmt(f.end)} · ${f.workdays} ${t.workdays}`}</dd>
        <dt className="text-muted">{t.r_cause}</dt><dd className="leading-relaxed">{T.c(f)}</dd>
        <dt className="text-muted">{t.r_owner}</dt><dd className="font-medium">{T.o}</dd>
        <dt className="text-muted">{t.r_action}</dt><dd className="leading-relaxed">{T.a}</dd>
        <dt className="text-muted">{t.r_detect}</dt><dd className="font-mono text-[12.5px]">{fmt.dfmt(f.detectDay)} · +{fmt.pct(f.pct)}</dd>
      </dl>
      <div className="mx-5 mb-5 rounded-md border border-line-soft bg-paper/60 p-4 sm:mx-6">
        <div className="text-[12.5px] font-medium">{t.r_evidence}</div>
        {f.twin ? (
          <>
            {[[f.peak, "#E4572E"], [f.twin, "#A9B8C4"]].map(([d, c], k) => (
              <div key={k} className="mt-2.5 grid grid-cols-[86px_minmax(0,1fr)_auto] items-center gap-3 text-[12.5px]">
                <span className="font-mono text-muted">{fmt.dfmt(d.day)}</span>
                <span className="h-2.5 transition-[width] duration-1000 ease-out-expo" style={{ width: `${(d.kwh / mx) * 100}%`, background: c }} />
                <b className="num">{fmt.nf(d.kwh)}</b>
              </div>
            ))}
            <div className="mt-2 text-[12px] text-muted">{fmt.nf(f.peak.t, 1)} °C / {fmt.nf(f.twin.t, 1)} °C · {fmt.nf(f.peak.occ)} / {fmt.nf(f.twin.occ)} {t.z_people}</div>
          </>
        ) : <div className="mt-2 text-[12.5px] text-muted">{fmt.u.kw}: +{fmt.nf(f.avgKw, 1)} · ~{fmt.nf(f.occ)} {t.z_people} · {t.nonwork_days}: {f.days}</div>}
      </div>
      <footer className="mt-auto flex flex-wrap items-center gap-2 border-t border-line px-5 py-3.5 sm:px-6">
        <span className={`inline-flex items-center gap-2 text-[12.5px] ${open ? "text-waste" : "text-ok"}`}>
          <span className={`h-2 w-2 rounded-full ${open ? "bg-waste-fill" : "bg-ok"}`} />{open ? `${t.r_open} · ${daysOpen} ${t.r_days_open}` : t.r_closed}
        </span>
        <Button size="sm" variant="ghost" className="ml-auto" onClick={() => exports().receipts([f])}><Printer size={13} />{t.r_print}</Button>
        <Button size="sm" variant={open ? "primary" : "ghost"} onClick={() => toggleStatus(f)}>{open ? <Check size={13} /> : <RotateCcw size={13} />}{open ? t.r_close : t.r_reopen}</Button>
      </footer>
      {!open && <div className="pointer-events-none absolute right-6 top-24 rotate-[-12deg] rounded-sm border-2 border-ok px-3 py-1 font-mono text-[13px] font-semibold tracking-[0.2em] text-ok/80">{t.r_closed.toUpperCase()}</div>}
    </article>
  );
}
