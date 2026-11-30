import { useMemo, useState } from "react";
import { Check, Plus, Download } from "lucide-react";
import { useApp } from "../store.jsx";
import { Button, Panel, Legend, Seg, TypeIcon } from "../ui.jsx";
import { Building } from "../charts.jsx";
import { niceMax } from "../core/format.js";
import { TYPE_COLOR, TYPE_ROLES, MEASURES, WD, FLOORS_FOR, costOf, effFor, mSave, planResult, pbText, whereWhen, hrRange } from "../core/solutions.js";

const DCOL = { 1: "#1E7A4F", 2: "#D99A00", 3: "#C8432B" };

export default function Solutions({ sub }) {
  if (sub === 0) return <WhereWhen />;
  if (sub === 1) return <Prevent />;
  return <Compare />;
}

function Difficulty({ d }) {
  const { s } = useApp();
  return <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[12px]"><span className="flex gap-0.5">{[1, 2, 3].map((k) => <i key={k} className="block h-2.5 w-1.5" style={{ background: k <= d ? DCOL[d] : "#E3DCCF" }} />)}</span>{s["d" + d]}</span>;
}
const weeks = (m, s, lang) => (m.wk < 1 ? Math.round(m.wk * 7) + " " + { az: "gün", en: "d", ru: "дн." }[lang] : m.wk + " " + s.wk);

/* ───────── Where & when ───────── */
function WhereWhen() {
  const { t, s, fmt, R, cfg, lang } = useApp();
  const year = +R.period.from.slice(0, 4);
  const byDay = useMemo(() => {
    const m = new Map();
    for (const f of R.findings) for (const d of R.days) if ((f.kind === "nonwork" ? !d.work : d.work) && d.day >= f.start && d.day <= f.end && d.res > 0) { const p = m.get(d.day); if (!p || p.v < d.res) m.set(d.day, { f, v: d.res, r: d.ratio }); }
    return m;
  }, [R]);
  const dayMap = useMemo(() => new Map(R.days.map((d) => [d.day, d])), [R]);
  const mat = useMemo(() => {
    const M = Array.from({ length: 7 }, () => Array(24).fill(0));
    for (const f of R.findings) for (const d of R.days) if ((f.kind === "nonwork" ? !d.work : d.work) && d.day >= f.start && d.day <= f.end) for (const r of d.rows) if (r.res > 0) M[d.wd][r.h] += r.res;
    return M;
  }, [R]);
  const mmax = Math.max(1, ...mat.flat());
  const cell = 15, gap = 2, left = 40, top = 22, W = left + 31 * (cell + gap), H = top + 12 * (cell + gap);
  const [hover, setHover] = useState(null);

  return (
    <div className="space-y-5">
      <div className="grid gap-5 xl:grid-cols-[1.25fr_1fr]">
        <Panel title={s.where_title} sub={s.where_sub}>
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full" onMouseLeave={() => setHover(null)}>
            {Array.from({ length: 31 }, (_, d) => <text key={d} x={left + d * (cell + gap) + cell / 2} y="14" fontSize="9" textAnchor="middle" fill="#6B7782" fontFamily="var(--font-mono)">{d + 1}</text>)}
            {Array.from({ length: 12 }, (_, m) => {
              const nd = new Date(Date.UTC(year, m + 1, 0)).getUTCDate();
              return <g key={m}>
                <text x={left - 6} y={top + m * (cell + gap) + 11} fontSize="10.5" textAnchor="end" fill="#56636E">{t.months[m]}</text>
                {Array.from({ length: nd }, (_, dd) => {
                  const iso = `${year}-${String(m + 1).padStart(2, "0")}-${String(dd + 1).padStart(2, "0")}`, day = dayMap.get(iso), hit = byDay.get(iso);
                  const fill = hit ? TYPE_COLOR[hit.f.type] : day ? (day.work ? "#EDE7DB" : "#D9D1C2") : "transparent";
                  return <rect key={dd} x={left + dd * (cell + gap)} y={top + m * (cell + gap)} width={cell} height={cell} fill={fill} fillOpacity={hit ? Math.max(0.35, Math.min(1, hit.r / 0.25)) : 1}
                    onMouseEnter={() => setHover(`${fmt.dfmt(iso)}${hit ? ` · ${hit.f.id} · +${fmt.kwh(hit.v)}` : day ? ` · ${day.work ? t.workdays : t.nonwork_days}` : ""}`)} />;
                })}
              </g>;
            })}
          </svg>
          <div className="mt-3 flex min-h-5 flex-wrap items-center gap-x-5 gap-y-1">
            <Legend items={[...new Set(R.findings.map((f) => f.type))].map((ty) => [t.T[ty].t, { background: TYPE_COLOR[ty], height: 10, width: 10 }])} />
            {hover && <span className="ml-auto font-mono text-[11.5px] text-muted">{hover}</span>}
          </div>
        </Panel>
        <Panel title={s.hw_title} sub={`${t.k_waste}: ${fmt.kwh(R.waste)}`}>
          <svg viewBox="0 0 680 196" className="w-full">
            {Array.from({ length: 8 }, (_, k) => <text key={k} x={44 + k * 3 * 26 + 12} y="12" fontSize="9.5" textAnchor="middle" fill="#6B7782" fontFamily="var(--font-mono)">{String(k * 3).padStart(2, "0")}</text>)}
            {[1, 2, 3, 4, 5, 6, 0].map((w, i) => <g key={w}>
              <text x="38" y={22 + i * 24 + 15} fontSize="10.5" textAnchor="end" fill="#56636E">{WD[lang][w]}</text>
              {mat[w].map((v, h) => <rect key={h} x={44 + h * 26} y={22 + i * 24} width="24" height="22" fill={v / mmax > 0.02 ? `rgba(228,87,46,${0.12 + (v / mmax) * 0.88})` : "#EFEAE0"}><title>{`${WD[lang][w]} ${fmt.hh(h)} · ${fmt.kwh(v)}`}</title></rect>)}
            </g>)}
          </svg>
        </Panel>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        {R.findings.map((f) => {
          const w = whereWhen(f, R), wmax = Math.max(1, ...w.wd), fl = FLOORS_FOR[f.type];
          const eq = R.groups.filter((g) => TYPE_ROLES[f.type].includes(g.role)).map((g) => g.name).join(" + ") || "—";
          return (
            <Panel key={f.id}>
              <div className="flex gap-5">
                <Building className="mt-1 hidden w-[110px] shrink-0 self-start sm:block" scale={13} states={[0, 1, 2, 3, 4].map((i) => (fl.includes(i) ? ["waste", "lit", "waste"] : "dim"))} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2.5"><span className="h-2.5 w-2.5 shrink-0" style={{ background: TYPE_COLOR[f.type] }} /><b className="shrink-0 whitespace-nowrap font-mono text-[12.5px]">{f.id}</b><span className="min-w-0 truncate text-[13px] text-muted">{t.T[f.type].t}</span><b className="display num ml-auto shrink-0 text-[20px]">{fmt.azn(f.excess * cfg.tariff)}</b></div>
                  <dl className="mt-4 grid grid-cols-[110px_minmax(0,1fr)] gap-x-4 gap-y-2 text-[13px]">
                    <dt className="text-muted">{s.where_loc}</dt><dd>{s.LOC[f.type]}</dd>
                    <dt className="text-muted">{s.where_equip}</dt><dd>{eq}</dd>
                    <dt className="text-muted">{s.where_when}</dt><dd>{fmt.dfmt(f.start)} – {fmt.dfmt(f.end)} · {f.kind === "nonwork" ? `${f.days} ${t.nonwork_days}` : `${f.workdays} ${t.workdays}`}</dd>
                    <dt className="text-muted">{s.where_hours}</dt><dd className="font-mono text-[12px]">{hrRange(w.hrs)} · max {fmt.hh(w.peakH)}</dd>
                    <dt className="text-muted">{s.where_temp}</dt><dd>{fmt.nf(w.tMin, 1)} … {fmt.nf(w.tMax, 1)} °C</dd>
                    <dt className="text-muted">{s.where_per_day}</dt><dd>{fmt.kwh(w.perDay)}</dd>
                    <dt className="text-muted">{s.where_worst}</dt><dd>{w.worst ? `${fmt.dfmt(w.worst.day)} · +${fmt.kwh(w.worst.res)}` : "—"}</dd>
                  </dl>
                  <div className="mt-4 flex h-3.5 gap-[2px]">{w.prof.map((v, h) => <i key={h} title={fmt.hh(h)} className="flex-1" style={{ background: v > 0 && w.hrs.includes(h) ? TYPE_COLOR[f.type] : v > 0 ? TYPE_COLOR[f.type] + "44" : "#E8E2D6" }} />)}</div>
                  <div className="mt-1 flex justify-between font-mono text-[10.5px] text-muted"><span>00:00</span><span>12:00</span><span>24:00</span></div>
                  <div className="mt-3 flex items-end gap-3">{[1, 2, 3, 4, 5, 6, 0].map((d) => <span key={d} className="flex flex-col items-center gap-1 text-[10.5px] text-muted"><i className="block w-4" style={{ height: (w.wd[d] / wmax) * 26 + 2, background: TYPE_COLOR[f.type] }} />{WD[lang][d]}</span>)}</div>
                </div>
              </div>
            </Panel>
          );
        })}
      </div>
      <p className="text-[12.5px] text-muted">{s.where_note}</p>
    </div>
  );
}

/* ───────── Prevention ideas per finding ───────── */
function Prevent() {
  const { t, s, fmt, R, cfg, lang, plan, togglePlan, costs } = useApp();
  return (
    <div className="space-y-5">
      {R.findings.map((f) => {
        const c = s.CATCH[f.type], ms = MEASURES.filter((m) => effFor(m, f) > 0).sort((a, b) => effFor(b, f) - effFor(a, f));
        return (
          <Panel key={f.id} pad={false}>
            <div className="flex flex-wrap items-center gap-3 p-5 sm:p-6">
              <span className="grid h-10 w-10 place-items-center rounded-md border border-line" style={{ color: TYPE_COLOR[f.type] }}><TypeIcon type={f.type} /></span>
              <div className="min-w-0"><div className="display text-[21px] leading-tight"><span className="font-mono text-[13px] text-muted">{f.id}</span> {t.T[f.type].t}</div>
                <div className="mt-0.5 font-mono text-[11.5px] text-muted">{fmt.dfmt(f.start)} – {fmt.dfmt(f.end)} · {fmt.kwh(f.excess)} · {fmt.azn(f.excess * cfg.tariff)}</div></div>
            </div>
            <div className="grid border-y border-line md:grid-cols-3">
              {[[s.catch_how, <>{c[0]} <span className="text-muted">{t.r_detect}: {fmt.dfmt(f.detectDay)}</span></>], [s.catch_rule, c[1]], [s.catch_sensor, c[2]]].map(([k, v], i) => (
                <div key={i} className={`p-5 text-[13.5px] leading-relaxed sm:px-6 ${i ? "border-t border-line md:border-l md:border-t-0" : ""}`}><div className="kicker mb-2">{k}</div>{v}</div>
              ))}
            </div>
            <div className="overflow-x-auto thin-scroll">
              <table className="tbl min-w-[860px] text-[13px]">
                <thead><tr><th>{s.ideas}</th><th className="!text-right">{s.eff}</th><th className="!text-right">{s.save_y}</th><th className="!text-right">{s.capex}</th><th className="!text-right">{s.payback}</th><th>{s.time}</th><th>{s.diff}</th><th /></tr></thead>
                <tbody>{ms.map((m) => { const e = effFor(m, f), on = plan.includes(m.id); return (
                  <tr key={m.id}>
                    <td className="max-w-[380px]"><div className="font-medium"><span className="font-mono text-[11.5px] text-muted">{m.id}</span> {m.n[lang]}</div><div className="mt-0.5 text-[12.5px] text-muted">{m.t[lang]}</div></td>
                    <td className="num text-right">{fmt.pct(e, 0)}</td>
                    <td className="num text-right font-medium">{fmt.azn(f.excess * e * cfg.tariff)}</td>
                    <td className="num text-right whitespace-nowrap">{m.cost[1] ? `${fmt.nf(m.cost[0])}–${fmt.nf(m.cost[1])}` : "0"} AZN</td>
                    <td className="num text-right">{pbText(costOf(m, costs) / Math.max(1e-9, mSave(m, R.findings) * cfg.tariff), lang)}</td>
                    <td className="whitespace-nowrap">{weeks(m, s, lang)}</td>
                    <td><Difficulty d={m.d} /></td>
                    <td className="text-right"><Button size="sm" variant={on ? "primary" : "ghost"} onClick={() => togglePlan(m.id)}>{on ? <Check size={13} /> : <Plus size={13} />}{on ? s.in_plan : s.select}</Button></td>
                  </tr>); })}</tbody>
              </table>
            </div>
          </Panel>
        );
      })}
      <p className="text-[12.5px] text-muted">{s.assume}</p>
    </div>
  );
}

/* ───────── Compare ideas & plan ───────── */
function Compare() {
  const { s, fmt, R, cfg, lang, plan, togglePlan, costs, setCost, exports } = useApp();
  const [sort, setSort] = useState("pb");
  const rows = MEASURES.map((m) => { const kwh = mSave(m, R.findings), sv = kwh * cfg.tariff, c = costOf(m, costs); return { m, sv, c, kwh, pb: sv > 0 ? c / sv : Infinity, applies: R.findings.filter((f) => effFor(m, f) > 0).map((f) => f.id) }; }).filter((r) => r.kwh > 0);
  rows.sort((a, b) => (sort === "save" ? b.sv - a.sv : sort === "cost" ? a.c - b.c : a.pb - b.pb));
  const W = 760, H = 380, mg = { l: 64, r: 24, t: 20, b: 46 };
  const xmax = niceMax(Math.max(1000, ...rows.map((r) => r.c)) * 1.1), ymax = niceMax(Math.max(100, ...rows.map((r) => r.sv)) * 1.15);
  const X = (v) => mg.l + (v / xmax) * (W - mg.l - mg.r), Y = (v) => H - mg.b - (v / ymax) * (H - mg.t - mg.b);
  const lx = Math.min(xmax, ymax);
  const pr = planResult(plan, R, cfg, costs);

  return (
    <div className="space-y-5">
      <div className="grid gap-5 xl:grid-cols-[1.45fr_1fr]">
        <Panel title={s.cmp_title} sub={s.cmp_sub}>
          <Legend className="mb-2" items={[[s.d1, { background: DCOL[1], height: 10, width: 10, borderRadius: 99 }], [s.d2, { background: DCOL[2], height: 10, width: 10, borderRadius: 99 }], [s.d3, { background: DCOL[3], height: 10, width: 10, borderRadius: 99 }]]} />
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
            {[0, 1, 2, 3, 4].map((i) => <g key={i}>
              <line x1={mg.l} x2={W - mg.r} y1={Y((ymax / 4) * i)} y2={Y((ymax / 4) * i)} stroke="#E3DCCF" strokeDasharray={i ? "2 4" : ""} />
              <text x={mg.l - 8} y={Y((ymax / 4) * i) + 4} textAnchor="end" fontSize="10.5" fill="#6B7782" fontFamily="var(--font-mono)">{fmt.nf((ymax / 4) * i)}</text>
              <text x={X((xmax / 4) * i)} y={H - mg.b + 18} textAnchor="middle" fontSize="10.5" fill="#6B7782" fontFamily="var(--font-mono)">{fmt.nf((xmax / 4) * i)}</text>
            </g>)}
            <line x1={X(0)} y1={Y(0)} x2={X(lx)} y2={Y(lx)} stroke="#1E7A4F" strokeDasharray="5 4" />
            <text x={X(lx) - 4} y={Y(lx) - 6} textAnchor="end" fontSize="10.5" fill="#1E7A4F">{s.payback} = 1 {s.yr}</text>
            <text x={(W + mg.l) / 2} y={H - 6} textAnchor="middle" fontSize="11" fill="#56636E">{s.capex}, AZN</text>
            <text x="14" y={H / 2} transform={`rotate(-90 14 ${H / 2})`} textAnchor="middle" fontSize="11" fill="#56636E">{s.save_y}, AZN</text>
            {rows.map((r) => { const rad = 8 + Math.min(14, r.m.wk * 1.6), inP = plan.includes(r.m.id); return (
              <g key={r.m.id} onClick={() => togglePlan(r.m.id)} className="cursor-pointer">
                <circle cx={X(r.c)} cy={Y(r.sv)} r={rad} fill={DCOL[r.m.d]} fillOpacity={inP ? 0.9 : 0.22} stroke={DCOL[r.m.d]} strokeWidth={inP ? 2.2 : 1.2} style={{ transition: "fill-opacity .5s var(--ease)" }} />
                <text x={X(r.c)} y={Y(r.sv) + 3.5} textAnchor="middle" fontSize="10" fontWeight="600" fill={inP ? "#fff" : "#14212C"} fontFamily="var(--font-mono)">{r.m.id}</text>
                <title>{`${r.m.n[lang]} · ${fmt.azn(r.sv)} / ${s.yr} · ${fmt.azn(r.c)}`}</title>
              </g>); })}
          </svg>
        </Panel>
        <section className="relative overflow-hidden rounded-lg bg-petrol p-6 text-white sm:p-7">
          <div className="graph-paper-dark pointer-events-none absolute inset-0 opacity-80" />
          <div className="relative">
            <div className="kicker !text-white/65">{s.plan_title}</div>
            {pr.n ? (
              <>
                <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-6">
                  {[[s.plan_save, fmt.nf(pr.azn), "AZN"], [s.plan_cost, fmt.nf(pr.cost), "AZN"], [s.plan_pb, pbText(pr.pb, lang), ""], [s.plan_cover, fmt.pct(pr.kwh / Math.max(1, R.waste), 0), ""]].map(([k, v, u], i) => (
                    <div key={i} className="border-t border-white/15 pt-3"><div className="text-[12px] text-white/65">{k}</div><div className="display num mt-1 text-[30px] leading-none">{v}{u && <span className="ml-1 font-sans text-[12px] text-white/60">{u}</span>}</div></div>
                  ))}
                </div>
                <ul className="mt-6 space-y-1 text-[13px] text-white/85">{MEASURES.filter((x) => plan.includes(x.id)).map((x) => <li key={x.id}><span className="font-mono text-[11.5px] text-volt">{x.id}</span> {x.n[lang]}</li>)}</ul>
                <p className="mt-4 text-[12px] text-white/60">{s.plan_sub}</p>
                <Button variant="volt" size="sm" className="mt-5" onClick={() => exports().plan()}><Download size={13} />{s.plan_export}</Button>
              </>
            ) : <p className="mt-4 text-white/75">{s.plan_empty}</p>}
          </div>
        </section>
      </div>
      <Panel title={s.cmp_rank} right={<Seg value={sort} onChange={setSort} items={[["pb", s.by_payback], ["save", s.by_save], ["cost", s.by_cost]]} />} pad={false} className="[&>header]:p-5 [&>header]:sm:p-6 [&>header]:mb-0">
        <div className="overflow-x-auto thin-scroll">
          <table className="tbl min-w-[900px] text-[13px]">
            <thead><tr><th>#</th><th>{s.ideas}</th><th>{s.applies}</th><th className="!text-right">{s.save_y}</th><th>{s.edit_cost}</th><th className="!text-right">{s.payback}</th><th>{s.time}</th><th>{s.diff}</th><th /></tr></thead>
            <tbody>{rows.map((r, i) => { const on = plan.includes(r.m.id); return (
              <tr key={r.m.id}>
                <td className="num font-mono text-muted">{i + 1}</td>
                <td className="font-medium"><span className="font-mono text-[11.5px] text-muted">{r.m.id}</span> {r.m.n[lang]}</td>
                <td className="font-mono text-[11.5px] text-muted">{r.applies.join(", ")}</td>
                <td className="num text-right"><div className="font-medium">{fmt.azn(r.sv)}</div><div className="text-[11.5px] text-muted">{fmt.kwh(r.kwh)}</div></td>
                <td><input className="field num w-28 !py-1.5 text-right" type="number" min="0" step="50" defaultValue={Math.round(r.c)} key={Math.round(r.c)} onBlur={(e) => setCost(r.m.id, e.target.value)} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} aria-label={s.edit_cost} /></td>
                <td className="num text-right font-medium">{pbText(r.pb, lang)}</td>
                <td className="whitespace-nowrap">{weeks(r.m, s, lang)}</td>
                <td><Difficulty d={r.m.d} /></td>
                <td className="text-right"><Button size="sm" variant={on ? "primary" : "ghost"} onClick={() => togglePlan(r.m.id)} aria-label={on ? s.in_plan : s.select}>{on ? <Check size={13} /> : <Plus size={13} />}</Button></td>
              </tr>); })}</tbody>
          </table>
        </div>
        <p className="p-5 text-[12.5px] text-muted sm:px-6">{s.assume}</p>
      </Panel>
    </div>
  );
}
