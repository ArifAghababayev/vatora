import { useState } from "react";
import { ArrowRight, Maximize2, ArrowLeft } from "lucide-react";
import { useApp } from "../store.jsx";
import { Button, Panel, Legend, Seg, Modal, TypeIcon, go } from "../ui.jsx";
import { TwinChart, Heatmap, MonthsChart, Building, floorStates } from "../charts.jsx";
import { TYPE_COLOR } from "../core/solutions.js";
import Kpis from "./Kpis.jsx";

export default function Overview({ sub }) {
  const { t, fmt, R, cfg, isOpen } = useApp();
  const [tab, setTab] = useState("twin");
  const [zoom, setZoom] = useState(null);
  const [max, setMax] = useState(false);
  const top = R.findings.slice(0, 4);

  if (sub === 2) return (
    <div className="space-y-5">
      <Kpis />
      <Panel title={t.m_title} right={<MaxBtn onClick={() => setMax(true)} />}>
        <Legend className="mb-3" items={[[t.expected, { background: "#C9D3DB", height: 10 }], [t.actual, { background: "#0B3B4F", height: 10 }], [t.waste, { background: "#E4572E", height: 10 }]]} />
        <MonthsChart R={R} />
      </Panel>
      <Modal open={max} onClose={() => setMax(false)} title={t.m_title}><MonthsChart R={R} height={Math.min(620, innerHeight - 200)} /></Modal>
    </div>
  );

  const chart = (h) => (tab === "heat" ? <Heatmap R={R} height={h} /> : <TwinChart R={R} zoom={zoom} onZoom={(id) => { setZoom(id); setMax(false); }} height={h} />);
  const chartPanel = (
    <Panel pad={false}>
      <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3 sm:px-6">
        <Seg value={tab} onChange={(k) => { setTab(k); setZoom(null); }} items={[["twin", t.tab_twin], ["heat", t.tab_heat]]} />
        {zoom && <Button size="sm" variant="ghost" onClick={() => setZoom(null)}><ArrowLeft size={13} />{t.back_year.replace("← ", "")}</Button>}
        {tab === "twin" && <Legend className="ml-1" items={[[t.actual, { background: "#0B3B4F" }], [t.expected, { background: "repeating-linear-gradient(90deg,#8A96A1 0 4px,transparent 4px 7px)" }], [t.waste, { background: "#E4572E" }]]} />}
        <MaxBtn className="ml-auto" onClick={() => setMax(true)} />
      </div>
      <div className="px-3 pb-3 pt-4 sm:px-5">{chart(360)}</div>
    </Panel>
  );

  return (
    <div className="space-y-5">
      {sub === 0 && <Statement />}
      <Kpis />
      {chartPanel}
      {sub === 0 && (
        <div className="grid gap-5 xl:grid-cols-[1.15fr_1fr]">
          <Panel title={t.top_receipts} right={<Button size="sm" variant="ghost" onClick={() => go("/app/receipts/0")}>{t.see_all}<ArrowRight size={13} /></Button>}>
            <ul className="-mx-1">
              {top.map((f) => (
                <li key={f.id}>
                  <button onClick={() => go("/app/receipts/" + (isOpen(f) ? 0 : 1))} className="grid w-full grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-4 border-t border-line-soft px-1 py-3.5 text-left transition-colors hover:bg-paper/70">
                    <span className="grid h-10 w-10 place-items-center rounded-md border border-line" style={{ color: TYPE_COLOR[f.type] }}><TypeIcon type={f.type} /></span>
                    <span className="min-w-0"><span className="block truncate text-[14.5px] font-medium">{t.T[f.type].t}</span>
                      <span className="block truncate font-mono text-[11.5px] text-muted">{f.id} · {f.recurring ? `${f.days} ${t.nonwork_days}` : `${fmt.dshort(f.start)} – ${fmt.dshort(f.end)}`} · {t.T[f.type].o}</span></span>
                    <span className="text-right"><span className="display num block text-[22px] leading-none">{fmt.nf(f.excess * cfg.tariff)}</span><span className="font-mono text-[10.5px] text-muted">AZN</span></span>
                  </button>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title={t.delay_title} sub={t.delay_sub}>
            <div className="space-y-5">
              {top.map((f) => (
                <div key={f.id}>
                  <div className="flex items-baseline gap-2 text-[13px]"><b className="shrink-0 whitespace-nowrap font-mono text-[12px]">{f.id}</b><span className="min-w-0 truncate">{t.T[f.type].t}</span><span className="ml-auto shrink-0 font-mono text-[11.5px] text-muted">{fmt.kwh(f.excess)}</span></div>
                  <div className="mt-2 flex h-2.5 w-full overflow-hidden bg-sunk">
                    <i className="block h-full bg-waste-fill" style={{ width: `${(f.caughtLoss / f.excess) * 100}%` }} />
                    <i className="block h-full bg-ok/80" style={{ width: `${(f.avoidable / f.excess) * 100}%` }} />
                  </div>
                  <div className="mt-1.5 text-[12px] text-muted">{t.caught}: {fmt.kwh(f.caughtLoss)} · <span className="text-ok">{t.avoided}: {fmt.azn(f.avoidable * cfg.tariff)}</span></div>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      )}
      <Modal open={max} onClose={() => setMax(false)} title={tab === "heat" ? t.tab_heat : t.tab_twin}>{chart(Math.min(640, innerHeight - 200))}</Modal>
    </div>
  );
}

function MaxBtn({ onClick, className = "" }) {
  const { t } = useApp();
  return <button onClick={onClick} title={t.maximize} aria-label={t.maximize} className={`grid h-8 w-8 place-items-center rounded-md border border-line text-muted transition-colors hover:bg-raised hover:text-ink ${className}`}><Maximize2 size={14} /></button>;
}

/* Editorial opening statement with the building illustration */
function Statement() {
  const { t, fmt, R, isOpen } = useApp();
  const html = t.hero_line(fmt.kwh(R.waste), fmt.pct(R.waste / R.total), fmt.pct(R.avoid / Math.max(1, R.waste), 0)).replace(/<b>/g, '<b class="mark font-medium">');
  return (
    <section className="relative grid overflow-hidden rounded-lg border border-line bg-surface md:grid-cols-[1.5fr_1fr]">
      <div className="relative z-[1] flex flex-col p-6 sm:p-8">
        <div className="kicker">{t.tagline}</div>
        <p className="display mt-4 max-w-[680px] text-[clamp(22px,2.4vw,32px)] leading-[1.3]" dangerouslySetInnerHTML={{ __html: html }} />
        <div className="mt-7 flex flex-wrap gap-2.5">
          <Button size="sm" onClick={() => go("/app/receipts/0")}>{t.p_receipts}<ArrowRight size={13} /></Button>
          <Button size="sm" variant="ghost" onClick={() => go("/app/solutions/1")}>{t.p_solutions}</Button>
          <Button size="sm" variant="ghost" onClick={() => go("/app/reports/0")}>{t.p_reports}</Button>
        </div>
      </div>
      <div className="graph-paper relative hidden min-h-[230px] border-l border-line md:block">
        <Building className="absolute inset-4" states={floorStates(R, isOpen)} />
      </div>
    </section>
  );
}

export { MaxBtn };
