import { useEffect, useMemo, useState } from "react";
import { ArrowRight, ArrowUpRight, Upload, ShieldCheck, Eye, UserCheck, FileSearch, Ruler, Menu, X } from "lucide-react";
import { useApp, analyseDemo } from "../store.jsx";
import { LANDING } from "../content/landing.js";
import { TEAM } from "../content/team.js";
import { makeFmt } from "../core/format.js";
import { TYPE_COLOR } from "../core/solutions.js";
import { Logo, LangSwitch, Button, Reveal, CountUp, Kicker, TypeIcon, go } from "../ui.jsx";
import { TwinChart, Fingerprint } from "../charts.jsx";

export default function Landing() {
  const { lang, t, session, signIn } = useApp();
  const L = LANDING[lang];
  const [demo, setDemo] = useState(null);
  useEffect(() => { const id = setTimeout(() => setDemo(analyseDemo()), 30); return () => clearTimeout(id); }, []);
  const enter = (page = "overview") => { if (!session) signIn("demo"); go(`/app/${page}/0`); };

  return (
    <div className="grain">
      <Nav L={L} enter={enter} />
      <Hero L={L} R={demo?.R} enter={enter} />
      <Ticker R={demo?.R} />
      <How L={L} demo={demo} />
      <Findings L={L} R={demo?.R} enter={enter} />
      <Safety L={L} />
      <Team L={L} />
      <Cta L={L} enter={enter} t={t} />
      <Footer L={L} />
    </div>
  );
}

/* ───────── Navigation ───────── */
function Nav({ L, enter }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => { const on = () => setScrolled(scrollY > 12); on(); addEventListener("scroll", on, { passive: true }); return () => removeEventListener("scroll", on); }, []);
  const links = [["how", L.nav.how], ["findings", L.nav.findings], ["safety", L.nav.safety], ["team", L.nav.team]];
  const jump = (id) => { setOpen(false); document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }); };
  return (
    <header className={`sticky top-0 z-40 transition-[background,border-color,backdrop-filter] duration-500 ease-out-expo ${scrolled || open ? "border-b border-line bg-paper/80 backdrop-blur-md" : "border-b border-transparent"}`}>
      <div className="mx-auto flex h-16 max-w-[1320px] items-center gap-6 px-5 sm:px-8">
        <a href="#/" className="flex items-center gap-2.5" aria-label="Vatora"><Logo size={30} /><span className="display text-[22px]">Vatora</span></a>
        <nav className="ml-6 hidden items-center gap-7 text-[14px] text-muted lg:flex">
          {links.map(([id, label]) => <button key={id} onClick={() => jump(id)} className="link-u hover:text-ink transition-colors">{label}</button>)}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          <LangSwitch className="hidden sm:inline-flex" />
          <button onClick={() => go("/login")} className="hidden text-[14px] text-muted hover:text-ink md:block">{L.nav.login}</button>
          <Button size="sm" onClick={() => enter()} className="hidden xs:inline-flex">{L.nav.demo}<ArrowRight size={14} /></Button>
          <button onClick={() => setOpen((o) => !o)} className="grid h-9 w-9 place-items-center rounded-md border border-line lg:hidden" aria-label="Menu" aria-expanded={open}>{open ? <X size={16} /> : <Menu size={16} />}</button>
        </div>
      </div>
      {open && (
        <div className="border-t border-line px-5 pb-5 pt-2 lg:hidden fadein">
          {links.map(([id, label]) => <button key={id} onClick={() => jump(id)} className="block w-full border-b border-line-soft py-3 text-left text-[15px]">{label}</button>)}
          <div className="mt-4 flex flex-wrap items-center gap-3"><LangSwitch /><Button size="sm" variant="ghost" onClick={() => go("/login")}>{L.nav.login}</Button><Button size="sm" onClick={() => enter()}>{L.nav.demo}</Button></div>
        </div>
      )}
    </header>
  );
}

/* ───────── Hero ───────── */
function Hero({ L, R, enter }) {
  const { lang, t, cfg } = useApp();
  const fmt = makeFmt(lang);
  const top = R?.findings[0];
  return (
    <section className="relative overflow-hidden">
      <div className="graph-paper fade-mask-b pointer-events-none absolute inset-0 opacity-70" />
      <div className="glow-volt pointer-events-none absolute inset-0" />
      <div className="relative mx-auto grid max-w-[1320px] grid-cols-12 gap-x-6 gap-y-12 px-5 pb-14 pt-12 sm:px-8 lg:pb-20 lg:pt-20">
        <div className="col-span-12 lg:col-span-7">
          <Kicker className="rise">{L.event}</Kicker>
          <h1 className={`display display-tight mt-7 ${lang === "ru" ? "text-[clamp(38px,5.4vw,78px)]" : "text-[clamp(42px,6.6vw,94px)]"}`}>
            <span className="rise block" style={{ animationDelay: "80ms" }}>{L.h1a}</span>
            <span className="rise block" style={{ animationDelay: "160ms" }}>{L.h1b}</span>
            <span className="rise block italic" style={{ animationDelay: "240ms" }}><span className="mark">{L.h1c}</span></span>
          </h1>
          <p className="rise mt-8 max-w-[560px] text-[17px] leading-relaxed text-muted" style={{ animationDelay: "320ms" }}>{L.lead}</p>
          <div className="rise mt-9 flex flex-wrap gap-3" style={{ animationDelay: "400ms" }}>
            <Button size="lg" magnetic onClick={() => enter()}>{L.ctaDemo}<ArrowRight size={16} /></Button>
            <Button size="lg" variant="ghost" onClick={() => enter("data")}><Upload size={16} />{L.ctaUpload}</Button>
          </div>
        </div>

        {/* receipt: the year's largest waste, computed live */}
        <div className="col-span-12 lg:col-span-5 lg:pl-6">
          <div className="rise relative mx-auto max-w-[440px]" style={{ animationDelay: "300ms" }}>
            <div className="relative lg:mt-10 rotate-[-1.2deg] rounded-sm border border-line bg-raised shadow-[0_30px_60px_-30px_rgba(11,59,79,.35)] transition-transform duration-700 ease-out-expo hover:rotate-0">
              <div className="perf absolute -top-[6px] left-0 right-0" />
              <div className="p-6 sm:p-7">
                <div className="flex items-center justify-between"><Kicker>{L.receiptKicker} · {top?.id || "—"}</Kicker><span className="font-mono text-[11px] text-muted">{R ? fmt.dfmt(R.period.to) : ""}</span></div>
                <div className="mt-2 text-[13px] text-muted">{L.receiptBiggest}</div>
                {top ? (
                  <>
                    <div className="display mt-3 text-[26px] leading-tight">{t.T[top.type].t}</div>
                    <div className="mt-5 flex items-end gap-2"><span className="display num text-[64px] leading-none text-waste">{fmt.nf(top.excess * cfg.tariff)}</span><span className="mb-2 font-mono text-[13px] text-muted">AZN</span></div>
                    <div className="mt-1 font-mono text-[12px] text-muted">{fmt.kwh(top.excess)}</div>
                    <div className="dash-line my-5" />
                    <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 text-[13px]">
                      <dt className="text-muted">{L.receiptPeriod}</dt><dd className="text-right">{top.recurring ? `${top.days} ${t.nonwork_days}` : `${fmt.dfmt(top.start)} – ${fmt.dfmt(top.end)}`}</dd>
                      <dt className="text-muted">{L.receiptOwner}</dt><dd className="text-right font-medium">{t.T[top.type].o}</dd>
                      <dt className="text-muted">{L.receiptSaved}</dt><dd className="text-right font-medium text-ok">{fmt.azn(top.avoidable * cfg.tariff)}</dd>
                    </dl>
                  </>
                ) : <div className="py-16 text-center font-mono text-[12px] text-muted">{L.computing}</div>}
              </div>
              <div className="perf absolute -bottom-[6px] left-0 right-0 rotate-180" />
            </div>
          </div>
        </div>

        {/* live stats */}
        <div className="col-span-12">
          <Kicker className="mb-4 flex items-center gap-2"><span className="pulse-ring inline-block h-2 w-2 rounded-full bg-volt" />{L.liveTag}</Kicker>
          <div className="grid grid-cols-2 border-y border-line md:grid-cols-4">
            {[
              [R?.waste, (v) => fmt.nf(v), fmt.u.kwh, L.stats.waste],
              [R ? R.waste / R.total : null, (v) => fmt.nf(v * 100, 1) + "%", "", L.stats.share],
              [R ? R.waste * cfg.tariff : null, (v) => fmt.nf(v), "AZN", L.stats.money],
              [R ? R.avoid / Math.max(1, R.waste) : null, (v) => fmt.nf(v * 100, 0) + "%", "", L.stats.caught],
            ].map(([v, f, unit, label], i) => (
              <div key={i} className={`py-6 pr-4 ${i % 2 ? "pl-5 border-l border-line" : ""} ${i >= 2 ? "border-t border-line md:border-t-0" : ""} ${i === 2 ? "md:border-l md:pl-5" : ""}`}>
                <div className="display num text-[clamp(30px,4vw,48px)] leading-none">{v == null ? "—" : <CountUp value={v} format={f} />}{unit && <span className="ml-1.5 font-sans text-[13px] text-muted">{unit}</span>}</div>
                <div className="mt-2 text-[13px] text-muted">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ───────── Ticker of findings ───────── */
function Ticker({ R }) {
  const { lang, t, cfg } = useApp();
  const fmt = makeFmt(lang);
  if (!R) return <div className="h-12 border-y border-line bg-ink" />;
  const items = R.findings.map((f) => (
    <span key={f.id} className="mx-8 inline-flex items-center gap-3 whitespace-nowrap">
      <span className="font-mono text-[12px] text-volt">{f.id}</span>
      <span className="text-[14px] text-paper/90">{t.T[f.type].t}</span>
      <span className="font-mono text-[12px] text-paper/60">{fmt.nf(f.excess * cfg.tariff)} AZN</span>
      <span className="text-paper/25">/</span>
    </span>
  ));
  return (
    <div className="overflow-hidden border-y border-ink bg-ink py-3.5" aria-hidden>
      <div className="marquee flex w-max">{items}{items}</div>
    </div>
  );
}

/* ───────── How it works ───────── */
function How({ L, demo }) {
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);
  useEffect(() => {
    if (!auto) return;
    const id = setInterval(() => setActive((a) => (a + 1) % 5), 5200);
    return () => clearInterval(id);
  }, [auto]);
  const pick = (i) => { setAuto(false); setActive(i); };
  return (
    <section id="how" className="scroll-mt-20 border-b border-line">
      <div className="mx-auto max-w-[1320px] px-5 py-20 sm:px-8 lg:py-28">
        <div className="grid grid-cols-12 gap-6">
          <Reveal className="col-span-12 lg:col-span-5">
            <Kicker>{L.howKicker}</Kicker>
            <h2 className="display mt-5 text-[clamp(34px,4.6vw,60px)] leading-[1.02]">{L.howTitle}</h2>
            <p className="mt-5 max-w-md text-muted">{L.howLead}</p>
          </Reveal>
        </div>
        <div className="mt-14 grid grid-cols-12 gap-x-6 gap-y-8">
          <ol className="col-span-12 lg:col-span-5">
            {L.steps.map(([title, body], i) => (
              <li key={i}>
                <button onClick={() => pick(i)} aria-expanded={active === i}
                  className={`group grid w-full grid-cols-[48px_1fr] border-t border-line py-5 text-left transition-colors duration-500 ${active === i ? "" : "hover:bg-surface/60"}`}>
                  <span className={`font-mono text-[12px] pt-1.5 transition-colors ${active === i ? "text-ink" : "text-faint"}`}>0{i + 1}</span>
                  <span>
                    <span className={`display block text-[22px] leading-snug transition-colors duration-500 ${active === i ? "text-ink" : "text-muted group-hover:text-ink"}`}>{title}</span>
                    <span className={`grid transition-[grid-template-rows,opacity] duration-700 ease-out-expo ${active === i ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                      <span className="overflow-hidden"><span className="block pt-2 text-[14.5px] leading-relaxed text-muted">{body}</span>
                        {active === i && auto && <span className="mt-4 block h-px w-full bg-line"><span className="block h-px bg-ink" style={{ animation: "progress 5.2s linear both" }} /></span>}
                      </span>
                    </span>
                  </span>
                </button>
              </li>
            ))}
            <style>{"@keyframes progress{from{width:0}to{width:100%}}"}</style>
          </ol>
          <div className="col-span-12 lg:col-span-7">
            <div className="lg:sticky lg:top-24">
              <div className="rounded-lg border border-line bg-surface">
                <div className="flex items-center gap-3 border-b border-line px-5 py-3"><span className="font-mono text-[11px] text-muted">0{active + 1}</span><span className="text-[13px] font-medium">{L.stepVisual[active]}</span></div>
                <div key={active} className="min-h-[360px] p-5 fadein">{demo ? <StepVisual i={active} demo={demo} /> : <div className="grid h-[320px] place-items-center font-mono text-[12px] text-muted">{L.computing}</div>}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function StepVisual({ i, demo }) {
  const { lang, t, cfg } = useApp();
  const fmt = makeFmt(lang);
  const R = demo.R;
  if (i === 0) {
    const ts = demo.det.ts, keys = ["time", "hour", "kwh", "temp", "occ", "day"];
    return (
      <table className="tbl text-[13.5px]">
        <tbody>{keys.map((k) => { const c = demo.map[k], col = ts.stats.find((s) => s.c === c); return (
          <tr key={k}><td className="w-[42%] text-muted">{t["c_" + k]}</td><td className="font-mono text-[12.5px]">{col ? col.name : "—"}</td>
            <td className="text-right font-mono text-[12px] text-muted">{c >= 0 ? (() => { const v = ts.body[10]?.[c]; return v instanceof Date ? v.toISOString().slice(0, 16).replace("T", " ") : String(v ?? ""); })() : ""}</td></tr>); })}</tbody>
      </table>
    );
  }
  if (i === 1) {
    const year = +R.period.from.slice(0, 4);
    return (
      <div>
        <svg viewBox="0 0 560 230" className="w-full">
          {Array.from({ length: 12 }, (_, m) => {
            const nd = new Date(Date.UTC(year, m + 1, 0)).getUTCDate();
            return <g key={m}><text x="34" y={16 + m * 18} fontSize="10" textAnchor="end" fill="#56636E" fontFamily="var(--font-mono)">{t.months[m]}</text>
              {Array.from({ length: nd }, (_, d) => { const iso = `${year}-${String(m + 1).padStart(2, "0")}-${String(d + 1).padStart(2, "0")}`, day = R.days.find((x) => x.day === iso); return <rect key={d} x={42 + d * 16.5} y={6 + m * 18} width="14" height="14" fill={day ? (day.work ? "#0B3B4F" : "#F2B705") : "#eee"} fillOpacity={day?.work ? 0.85 : 1} />; })}
            </g>;
          })}
        </svg>
        <div className="mt-3 flex gap-5 text-[12.5px] text-muted"><span className="inline-flex items-center gap-2"><i className="h-3 w-3 bg-petrol" />{fmt.nf(R.quality.workDays)} {t.workdays}</span><span className="inline-flex items-center gap-2"><i className="h-3 w-3 bg-volt" />{fmt.nf(R.quality.nonWorkDays)} {t.nonwork_days}</span></div>
      </div>
    );
  }
  if (i === 2) {
    const a = Date.UTC(+R.period.from.slice(0, 4), 5, 2), b = a + 7 * 864e5;
    return <><TwinChart R={R} range={[a, b]} height={300} /><p className="mt-2 text-[12.5px] text-muted">{t.q_bal}: {R.TC}° {t.q_cool} · {R.TH}° {t.q_heat} · {t.q_acc}: ±{fmt.pct(R.quality.mape)}</p></>;
  }
  if (i === 3) return <><TwinChart R={R} height={300} /><p className="mt-2 text-[12.5px] text-muted">{t.delay_sub}</p></>;
  const f = R.findings.find((x) => x.twin) || R.findings[0];
  const mx = Math.max(f.peak.kwh, f.twin.kwh);
  return (
    <div className="mx-auto max-w-md rounded-sm border border-dashed border-line bg-raised p-6">
      <Kicker>{t.r_receipt} · {f.id}</Kicker>
      <div className="display mt-2 text-[22px]">{t.T[f.type].t}</div>
      <div className="mt-3 flex items-baseline gap-2"><span className="display num text-[44px] text-waste">{fmt.nf(f.excess * cfg.tariff)}</span><span className="font-mono text-[12px] text-muted">AZN</span></div>
      <div className="dash-line my-4" />
      <div className="text-[12.5px] text-muted">{t.r_evidence}</div>
      {[[f.peak, "#E4572E"], [f.twin, "#A9B8C4"]].map(([d, c], k) => (
        <div key={k} className="mt-2 grid grid-cols-[84px_1fr_auto] items-center gap-3 text-[12.5px]"><span className="font-mono">{fmt.dfmt(d.day)}</span><span className="h-2.5" style={{ width: `${(d.kwh / mx) * 100}%`, background: c }} /><b className="num">{fmt.nf(d.kwh)}</b></div>
      ))}
      <div className="mt-3 text-[12px] text-muted">{fmt.nf(f.peak.t, 1)} °C / {fmt.nf(f.twin.t, 1)} °C</div>
      <div className="mt-4 text-[13px]"><span className="text-muted">{t.r_owner}: </span><b>{t.T[f.type].o}</b></div>
    </div>
  );
}

/* ───────── Findings showcase ───────── */
function Findings({ L, R, enter }) {
  const { lang, t, cfg } = useApp();
  const fmt = makeFmt(lang);
  const [type, setType] = useState("all");
  const [sel, setSel] = useState(0);
  const list = useMemo(() => (R ? R.findings.filter((f) => type === "all" || f.type === type) : []), [R, type]);
  const types = R ? [...new Set(R.findings.map((f) => f.type))] : [];
  const f = list[Math.min(sel, list.length - 1)];
  return (
    <section id="findings" className="scroll-mt-20 border-b border-line bg-surface">
      <div className="mx-auto max-w-[1320px] px-5 py-20 sm:px-8 lg:py-28">
        <div className="grid grid-cols-12 gap-6">
          <Reveal className="col-span-12 md:col-span-7">
            <Kicker>{L.findKicker}</Kicker>
            <h2 className="display mt-5 text-[clamp(34px,4.6vw,60px)] leading-[1.02]">{L.findTitle}</h2>
          </Reveal>
          <Reveal delay={120} className="col-span-12 self-end md:col-span-5"><p className="text-muted">{L.findLead}</p></Reveal>
        </div>
        <div className="mt-10 flex flex-wrap gap-2">
          {["all", ...types].map((k) => (
            <button key={k} onClick={() => { setType(k); setSel(0); }} aria-pressed={type === k}
              className={`inline-flex h-9 items-center gap-2 rounded-full border px-4 text-[13px] transition-all duration-500 ease-out-expo ${type === k ? "border-ink bg-ink text-paper" : "border-line text-muted hover:border-ink/40 hover:text-ink"}`}>
              {k !== "all" && <span className="h-2 w-2 rounded-full" style={{ background: TYPE_COLOR[k] }} />}{k === "all" ? L.findAll : L.typeShort[k]}
            </button>
          ))}
        </div>
        <div className="mt-8 grid grid-cols-12 gap-x-8 gap-y-8">
          <ul className="col-span-12 border-t border-line lg:col-span-5">
            {!R && <li className="py-10 font-mono text-[12px] text-muted">{L.computing}</li>}
            {list.map((x, i) => (
              <li key={x.id}>
                <button onClick={() => setSel(i)} aria-current={f === x}
                  className={`group grid w-full grid-cols-[auto_1fr_auto] items-center gap-4 border-b border-line py-4 pl-3 pr-2 text-left transition-colors duration-500 ${f === x ? "bg-paper" : "hover:bg-paper/60"}`}>
                  <span className={`h-9 w-[3px] rounded-full transition-all duration-500 ${f === x ? "" : "opacity-30"}`} style={{ background: TYPE_COLOR[x.type] }} />
                  <span className="min-w-0"><span className="font-mono text-[11px] text-muted">{x.id}</span><span className="block truncate text-[15px]">{t.T[x.type].t}</span></span>
                  <span className="text-right"><span className="display num block text-[20px]">{fmt.nf(x.excess * cfg.tariff)}</span><span className="font-mono text-[10.5px] text-muted">AZN</span></span>
                </button>
              </li>
            ))}
          </ul>
          <div className="col-span-12 lg:col-span-7">
            {f && (
              <div key={f.id} className="fadein">
                <div className="flex flex-wrap items-start gap-4">
                  <span className="grid h-11 w-11 place-items-center rounded-md text-white" style={{ background: TYPE_COLOR[f.type] }}><TypeIcon type={f.type} /></span>
                  <div className="min-w-0 flex-1">
                    <div className="font-mono text-[11.5px] text-muted">{f.id} · {f.recurring ? `${f.days} ${t.nonwork_days}` : `${fmt.dfmt(f.start)} – ${fmt.dfmt(f.end)}`}</div>
                    <h3 className="display mt-1 text-[clamp(24px,2.6vw,34px)] leading-tight">{t.T[f.type].t}</h3>
                  </div>
                </div>
                <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-muted">{t.T[f.type].c(f)}</p>
                <dl className="mt-7 grid grid-cols-2 border-y border-line sm:grid-cols-4">
                  {[[L.findExcess, fmt.kwh(f.excess)], [L.findShare, "+" + fmt.pct(f.pct)], [L.findDetected, fmt.dfmt(f.detectDay)], [t.avoided, fmt.azn(f.avoidable * cfg.tariff)]].map(([a, b], k) => (
                    <div key={k} className={`py-4 ${k ? "sm:border-l sm:border-line sm:pl-4" : ""} ${k % 2 ? "border-l border-line pl-4" : ""} ${k >= 2 ? "border-t border-line sm:border-t-0" : ""}`}><dt className="text-[12px] text-muted">{a}</dt><dd className={`num mt-1 text-[16px] font-medium ${k === 3 ? "text-ok" : ""}`}>{b}</dd></div>
                  ))}
                </dl>
                <div className="mt-7 grid gap-6 sm:grid-cols-[1.2fr_1fr]">
                  <div>
                    <Kicker>{L.findProfile}</Kicker>
                    <div className="mt-3">{f.profile ? <Fingerprint f={f} workHours={R.workHours} color={TYPE_COLOR[f.type]} /> : <NonworkEvidence f={f} fmt={fmt} t={t} />}</div>
                  </div>
                  <div>
                    <Kicker>{L.findAction}</Kicker>
                    <p className="mt-3 text-[14.5px] leading-relaxed">{t.T[f.type].a}</p>
                    <p className="mt-2 text-[13px] text-muted">{t.r_owner}: <b className="font-medium text-ink">{t.T[f.type].o}</b></p>
                    <button onClick={() => enter("receipts")} className="link-u mt-5 inline-flex items-center gap-1.5 text-[14px] font-medium">{L.findOpen}<ArrowUpRight size={15} /></button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function NonworkEvidence({ f, fmt, t }) {
  return (
    <div className="grid grid-cols-3 border border-line text-center">
      {[[fmt.u.kw, "+" + fmt.nf(f.avgKw, 1)], [t.z_people, "~" + fmt.nf(f.occ)], [t.nonwork_days, f.days]].map(([a, b], k) => (
        <div key={k} className={`py-4 ${k ? "border-l border-line" : ""}`}><div className="display num text-[26px]">{b}</div><div className="text-[11.5px] text-muted">{a}</div></div>
      ))}
    </div>
  );
}

/* ───────── Safety ───────── */
function Safety({ L }) {
  const icons = [ShieldCheck, Eye, UserCheck, FileSearch, Ruler];
  return (
    <section id="safety" className="scroll-mt-20 border-b border-line">
      <div className="mx-auto grid max-w-[1320px] grid-cols-12 gap-x-6 gap-y-10 px-5 py-20 sm:px-8 lg:py-28">
        <Reveal className="col-span-12 lg:col-span-4">
          <div className="lg:sticky lg:top-28">
            <Kicker>{L.safeKicker}</Kicker>
            <h2 className="display mt-5 text-[clamp(34px,4.2vw,56px)] leading-[1.02]">{L.safeTitle}</h2>
          </div>
        </Reveal>
        <div className="col-span-12 lg:col-span-8">
          {L.safe.map(([title, body], i) => { const I = icons[i]; return (
            <Reveal key={i} delay={i * 70} className="grid grid-cols-[44px_1fr] gap-x-5 border-t border-line py-7 sm:grid-cols-[44px_minmax(0,0.9fr)_minmax(0,1.1fr)] sm:gap-x-8">
              <I size={22} strokeWidth={1.5} className="mt-1 text-petrol" aria-hidden />
              <h3 className="display text-[22px] leading-snug">{title}</h3>
              <p className="col-start-2 mt-2 text-[14.5px] leading-relaxed text-muted sm:col-start-3 sm:mt-0">{body}</p>
            </Reveal>); })}
        </div>
      </div>
    </section>
  );
}

/* ───────── Team ───────── */
function Team({ L }) {
  const { lang } = useApp();
  return (
    <section id="team" className="scroll-mt-20 border-b border-line bg-surface">
      <div className="mx-auto max-w-[1320px] px-5 py-20 sm:px-8 lg:py-24">
        <div className="grid grid-cols-12 gap-6">
          <Reveal className="col-span-12 md:col-span-7"><Kicker>{L.teamKicker}</Kicker><h2 className="display mt-5 text-[clamp(30px,3.8vw,48px)] leading-[1.05]">{L.teamTitle}</h2></Reveal>
          <Reveal delay={100} className="col-span-12 self-end md:col-span-5"><p className="text-muted">{L.teamLead}</p></Reveal>
        </div>
        <div className="mt-12 grid grid-cols-1 border-t border-line sm:grid-cols-2 lg:grid-cols-5">
          {TEAM.map((p, i) => (
            <Reveal key={i} delay={i * 60} className={`border-b border-line py-6 sm:pr-6 ${i ? "lg:border-l lg:pl-6" : ""} ${i % 2 ? "sm:border-l sm:pl-6 lg:pl-6" : ""}`}>
              <div className={`grid h-12 w-12 place-items-center rounded-full font-mono text-[13px] ${p.role === "energy" ? "bg-volt text-ink" : "bg-petrol text-white"}`}>
                {p.name ? p.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase() : String(i + 1).padStart(2, "0")}
              </div>
              {p.name && <div className="display mt-4 text-[20px]">{p.name}</div>}
              <div className={`${p.name ? "mt-1" : "mt-4"} text-[14px] font-medium`}>{L.roles[p.role]}</div>
              <div className="mt-1 text-[13px] text-muted">{p.focus[lang]}</div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ───────── Call to action ───────── */
function Cta({ L, enter, t }) {
  return (
    <section className="relative overflow-hidden bg-petrol text-white">
      <div className="graph-paper-dark pointer-events-none absolute inset-0" style={{ maskImage: "radial-gradient(70% 90% at 80% 50%, #000 30%, transparent 80%)" }} />
      <div className="relative mx-auto grid max-w-[1320px] grid-cols-12 items-end gap-8 px-5 py-20 sm:px-8 lg:py-28">
        <Reveal className="col-span-12 lg:col-span-8">
          <h2 className="display text-[clamp(38px,5.6vw,80px)] leading-[0.98]">{L.ctaTitle}</h2>
          <p className="mt-6 max-w-xl text-[16px] leading-relaxed text-white/75">{L.ctaLead}</p>
        </Reveal>
        <Reveal delay={120} className="col-span-12 flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
          <Button size="lg" variant="volt" magnetic onClick={() => enter("data")}><Upload size={16} />{L.ctaUpload}</Button>
          <Button size="lg" variant="ghost" className="border-white/25 text-white hover:bg-white/10 hover:border-white/50" onClick={() => enter()}>{L.ctaDemo}<ArrowRight size={16} /></Button>
          <div className="mt-2 w-full font-mono text-[11px] tracking-wider text-white/60 lg:text-right">{t.offline_badge}</div>
        </Reveal>
      </div>
    </section>
  );
}

function Footer({ L }) {
  return (
    <footer className="bg-ink text-paper/70">
      <div className="mx-auto flex max-w-[1320px] flex-wrap items-center gap-x-8 gap-y-4 px-5 py-8 text-[13px] sm:px-8">
        <span className="flex items-center gap-2.5 text-paper"><Logo light size={26} /><span className="display text-[18px]">Vatora</span></span>
        <span>{L.footer}</span>
        <span className="font-mono text-[11.5px]">{L.event}</span>
        <LangSwitch dark className="ml-auto" />
      </div>
    </footer>
  );
}
