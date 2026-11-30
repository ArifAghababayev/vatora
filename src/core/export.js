/* PDF (print) and native .xlsx exports. The body is the original code, unchanged:
   `S` is a snapshot of the app state with the same field names the original used. */
import { IO } from "./io.js";
import { I18N, SOL } from "./i18n.js";
import { makeFmt } from "./format.js";
import { LOGO } from "./brand.js";
import * as Sol from "./solutions.js";

export function createExports(S) {
  const L = () => I18N[S.lang], SL = () => SOL[S.lang];
  const { nf, U, kwh, azn, pct, dfmt } = makeFmt(S.lang);
  const isOpen = (f) => S.status[f.id + f.start] !== "closed";
  const MEASURES = Sol.MEASURES, effFor = Sol.effFor, mSave = Sol.mSave, hrRange = Sol.hrRange;
  const costOf = (m) => Sol.costOf(m, S.costs);
  const planResult = (ids) => Sol.planResult(ids, S.R, S.cfg, S.costs);
  const whereWhen = (f) => Sol.whereWhen(f, S.R);
  const css = `@page{size:A4;margin:16mm}*{box-sizing:border-box}body{font-family:"Segoe UI",system-ui,Arial,sans-serif;color:#13212E;margin:0;font-size:12px}
  .pg{page-break-after:always;position:relative;min-height:260mm}.pg:last-child{page-break-after:auto}
  h1{font-family:"Palatino Linotype",Georgia,serif;font-weight:500;font-size:30px;margin:6px 0 4px}h2{font-family:"Palatino Linotype",Georgia,serif;font-weight:500;font-size:18px;margin:18px 0 8px}
  .brand{display:flex;align-items:center;gap:10px;border-bottom:2px solid #0B3B4F;padding-bottom:10px;margin-bottom:14px}.brand b{font-family:Georgia,serif;font-size:22px;color:#0B3B4F}.brand span{margin-left:auto;color:#8A96A1;font-size:11px}
  .k{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:14px 0}.k div{border:1px solid #E6E0D4;border-radius:10px;padding:10px}.k small{display:block;color:#8A96A1;text-transform:uppercase;letter-spacing:.06em;font-size:9px;font-weight:700}.k b{font-family:Georgia,serif;font-size:20px;font-weight:500}
  table{width:100%;border-collapse:collapse}th{text-align:left;font-size:9.5px;text-transform:uppercase;letter-spacing:.05em;color:#8A96A1;border-bottom:1px solid #E6E0D4;padding:6px}td{padding:6px;border-bottom:1px solid #F0EBE1;vertical-align:top}
  .r{text-align:right;font-variant-numeric:tabular-nums}.muted{color:#8A96A1}.hl{background:linear-gradient(transparent 60%,rgba(242,183,5,.45) 60%)}
  .rc{border:1.5px dashed #CFC6B5;border-radius:14px;padding:22px;margin-top:10px}.rc .amt{font-family:Georgia,serif;font-size:40px;color:#E4572E}
  dl{display:grid;grid-template-columns:150px 1fr;gap:8px 12px}dt{color:#8A96A1}dd{margin:0}
  .foot{position:absolute;bottom:0;left:0;right:0;font-size:9.5px;color:#8A96A1;border-top:1px solid #E6E0D4;padding-top:6px}
  .bar{height:12px;border-radius:6px;display:inline-block;vertical-align:middle}`;
  const logo = () => LOGO(false).replace('class="logo"', 'width="34" height="34"');
  const open = (title, body) => {
    const w = window.open("", "_blank");
    if (!w) { alert("Popup blocked"); return; }
    w.document.write(`<!doctype html><html lang="${S.lang}"><head><meta charset="utf-8"><title>${title}</title><style>${css}</style></head><body>${body}<script>setTimeout(()=>print(),400)<\/script></body></html>`);
    w.document.close();
  };
  const head = (sub) => `<div class="brand">${logo()}<b>Vatora</b><div style="color:#4A5866">${S.cfg.building}</div><span>${sub} · ${dfmt(S.R.period.from)} – ${dfmt(S.R.period.to)}</span></div>`;
  const foot = () => `<div class="foot">Vatora · Building Energy Intelligence · ${L().offline_badge} · ${new Date().toISOString().slice(0, 10)}${S.isDemo ? " · " + L().demo_note : ""}</div>`;

  function exec() {
    const t = L(), R = S.R, tf = S.cfg.tariff;
    const mx = Math.max(...R.months.map((m) => m.kwh));
    const chart = `<svg viewBox="0 0 600 140" width="100%">${R.months.map((m, i) => `<rect x="${i * 50 + 8}" y="${120 - (m.exp / mx) * 110}" width="16" height="${(m.exp / mx) * 110}" fill="#C9D3DB" rx="3"/><rect x="${i * 50 + 26}" y="${120 - ((m.kwh - m.waste) / mx) * 110}" width="16" height="${((m.kwh - m.waste) / mx) * 110}" fill="#0B3B4F"/><rect x="${i * 50 + 26}" y="${120 - (m.kwh / mx) * 110}" width="16" height="${(m.waste / mx) * 110}" fill="#E4572E"/><text x="${i * 50 + 25}" y="135" font-size="9" text-anchor="middle" fill="#8A96A1">${t.months[i]}</text>`).join("")}</svg>`;
    const body = `<div class="pg">${head(t.rep_exec)}<h1>${t.rep_exec}</h1><p style="font-size:14px;line-height:1.6;max-width:640px">${t.hero_line(kwh(R.waste), pct(R.waste / R.total), pct(R.avoid / Math.max(1, R.waste), 0)).replace(/<b>/g, '<b class="hl">')}</p>
      <div class="k"><div><small>${t.k_total}</small><b>${nf(R.total / 1000, 1)} ${U().mwh}</b></div><div><small>${t.k_waste}</small><b>${kwh(R.waste)}</b></div><div><small>${t.k_money}</small><b>${azn(R.waste * tf)}</b></div><div><small>${t.avoided}</small><b>${azn(R.avoid * tf)}</b></div></div>
      <h2>${t.m_title}</h2>${chart}
      <h2>${t.top_receipts}</h2><table><thead><tr><th>ID</th><th>${t.r_cause}</th><th>${t.r_period}</th><th>${t.r_owner}</th><th class="r">${U().kwh}</th><th class="r">AZN</th></tr></thead><tbody>${R.findings.map((f) => `<tr><td><b>${f.id}</b></td><td>${t.T[f.type].t}</td><td>${f.kind === "nonwork" ? f.days + " " + t.nonwork_days : dfmt(f.start) + " – " + dfmt(f.end)}</td><td>${t.T[f.type].o}</td><td class="r">${nf(f.excess)}</td><td class="r"><b>${nf(f.excess * tf)}</b></td></tr>`).join("")}</tbody></table>
      <h2>${t.r_action}</h2><ol>${R.findings.map((f) => `<li><b>${t.T[f.type].o}:</b> ${t.T[f.type].a}</li>`).join("")}</ol>
      ${R.gas.m3 > 0 ? `<p class="muted">${t.gas_line(nf(R.gas.m3))}</p>` : ""}<p class="muted">${t.eq_note}</p>${foot()}</div>`;
    open(t.rep_exec, body);
  }

  function receipts(list) {
    const t = L(), tf = S.cfg.tariff;
    const body = list.map((f) => { const T = t.T[f.type]; const mx = f.twin ? Math.max(f.peak.kwh, f.twin.kwh) : 1; return `<div class="pg">${head(t.r_receipt)}<div class="rc"><div style="display:flex;justify-content:space-between;align-items:flex-start"><div><div class="muted" style="font-family:monospace">${t.r_receipt.toUpperCase()} № ${f.id}</div><h1>${T.t}</h1></div><div style="text-align:right"><div class="amt">${nf(f.excess * tf)} AZN</div><div class="muted">${kwh(f.excess)} · +${pct(f.pct)}</div></div></div><hr style="border:0;border-top:1.5px dashed #CFC6B5;margin:16px 0">
      <dl><dt>${t.r_period}</dt><dd>${f.kind === "nonwork" ? f.days + " " + t.nonwork_days + " (" + dfmt(f.start) + " – " + dfmt(f.end) + ")" : dfmt(f.start) + " – " + dfmt(f.end) + " · " + f.workdays + " " + t.workdays}</dd><dt>${t.r_cause}</dt><dd>${T.c(f)}</dd><dt>${t.r_owner}</dt><dd><b>${T.o}</b></dd><dt>${t.r_action}</dt><dd>${T.a}</dd><dt>${t.r_detect}</dt><dd>${dfmt(f.detectDay)}</dd><dt>${t.caught}</dt><dd>${kwh(f.caughtLoss)}</dd><dt>${t.avoided}</dt><dd><b style="color:#2E9E6B">${azn(f.avoidable * tf)}</b></dd><dt>${t.r_status}</dt><dd>${isOpen(f) ? t.r_open : t.r_closed}</dd></dl>
      ${f.twin ? `<h2>${t.r_evidence}</h2><div style="margin:6px 0"><span style="display:inline-block;width:90px">${dfmt(f.peak.day)}</span><span class="bar" style="width:${(f.peak.kwh / mx) * 380}px;background:#E4572E"></span> <b>${kwh(f.peak.kwh)}</b> · ${nf(f.peak.t, 1)}°C · ${nf(f.peak.occ)} 👤</div><div><span style="display:inline-block;width:90px">${dfmt(f.twin.day)}</span><span class="bar" style="width:${(f.twin.kwh / mx) * 380}px;background:#A9B8C4"></span> <b>${kwh(f.twin.kwh)}</b> · ${nf(f.twin.t, 1)}°C · ${nf(f.twin.occ)} 👤</div>` : ""}
      <div style="margin-top:40px;display:flex;gap:60px"><div style="border-top:1px solid #13212E;width:220px;padding-top:4px" class="muted">${T.o}</div><div style="border-top:1px solid #13212E;width:160px;padding-top:4px" class="muted">${{ az: "Tarix", en: "Date", ru: "Дата" }[S.lang]}</div></div></div>${foot()}</div>`; }).join("");
    open(t.rep_receipts, body);
  }

  const H = (v) => ({ v, s: "h" });
  const safe = (x) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ə/g, "e").replace(/Ə/g, "E").replace(/ı/g, "i").replace(/[^A-Za-z0-9_-]+/g, "_");
  function eis() {
    const t = L(), R = S.R, tf = S.cfg.tariff, A = { az: ["Göstərici", "Dəyər"], en: ["Indicator", "Value"], ru: ["Показатель", "Значение"] }[S.lang];
    const sheets = [
      { name: t.eis_sheets[0], cols: [44, 40], rows: [[{ v: "Vatora · " + t.rep_eis, s: "t" }], [], [H(A[0]), H(A[1])], [t.set_building, S.cfg.building], [t.q_period, dfmt(R.period.from) + " – " + dfmt(R.period.to)], [t.k_total + ", " + U().kwh, Math.round(R.total)], [t.k_waste + ", " + U().kwh, Math.round(R.waste)], ["%", { v: R.waste / R.total, s: "pct" }], [t.k_money, { v: R.waste * tf, s: "azn" }], [t.avoided + ", " + U().kwh, Math.round(R.avoid)], [t.co2 + ", kg", Math.round(R.waste * S.cfg.co2)], [t.set_tariff, S.cfg.tariff], [t.q_acc, { v: R.quality.mape, s: "pct" }], [t.q_bal, R.hasT ? `${R.TC} / ${R.TH} °C` : "—"]], freeze: 3 },
      { name: t.eis_sheets[1], cols: [16, 18, 20, 16, 14], rows: [[H(t.s_months), H(t.actual + ", " + U().kwh), H(t.expected.split(" (")[0] + ", " + U().kwh), H(t.waste + ", " + U().kwh), H("AZN")], ...R.months.map((m, i) => [t.monthsFull[i], Math.round(m.kwh), Math.round(m.exp), Math.round(m.waste), { v: m.waste * tf, s: "azn" }]), [{ v: "Σ", s: "b" }, Math.round(R.total), Math.round(R.months.reduce((a, m) => a + m.exp, 0)), Math.round(R.waste), { v: R.waste * tf, s: "azn" }]] },
      { name: t.eis_sheets[2], cols: [8, 44, 13, 13, 12, 14, 14, 26], rows: [[H("ID"), H(t.r_cause), H(t.r_period), H(""), H(t.days), H(U().kwh), H("AZN"), H(t.r_owner)], ...R.findings.map((f) => [f.id, t.T[f.type].t, dfmt(f.start), dfmt(f.end), f.kind === "nonwork" ? f.days : f.workdays, Math.round(f.excess), { v: f.excess * tf, s: "azn" }, t.T[f.type].o])] },
      { name: t.eis_sheets[3], cols: [8, 30, 80, 16], rows: [[H("ID"), H(t.r_owner), H(t.r_action), H(t.avoided + ", AZN")], ...R.findings.map((f) => [f.id, t.T[f.type].o, t.T[f.type].a, { v: f.avoidable * tf, s: "azn" }])] },
      { name: t.eis_sheets[4], cols: [50, 22], rows: [[H(A[0]), H(A[1])], [t.expected + ", " + U().kwh, Math.round(R.months.reduce((a, m) => a + m.exp, 0))], [t.actual + ", " + U().kwh, Math.round(R.total)], [t.avoided + ", " + U().kwh, Math.round(R.avoid)], [t.avoided + ", AZN", { v: R.avoid * tf, s: "azn" }], [], ["IPMVP Option C: whole-building baseline model (temperature × occupancy × hour)"]] },
    ];
    IO.download(IO.writeXlsx(sheets), `Vatora_EIS_${safe(S.cfg.building)}_${R.period.from.slice(0, 4)}.xlsx`);
  }

  function findings() {
    const t = L(), R = S.R, tf = S.cfg.tariff;
    const sum = [[H("ID"), H(t.r_cause), H(t.r_period), H(""), H(U().kwh), H("%"), H("AZN"), H(t.r_owner), H(t.r_action), H(t.r_detect), H(t.avoided + ", AZN")], ...R.findings.map((f) => [f.id, t.T[f.type].t, dfmt(f.start), dfmt(f.end), Math.round(f.excess), { v: f.pct, s: "pct" }, { v: f.excess * tf, s: "azn" }, t.T[f.type].o, t.T[f.type].a, dfmt(f.detectDay), { v: f.avoidable * tf, s: "azn" }])];
    const hourly = [[H(t.c_time), H(t.actual), H(t.expected.split(" (")[0]), H(t.waste), H(t.c_temp), H(t.c_occ), H("ID")]];
    const inF = (r) => R.findings.find((f) => (f.kind === "nonwork" ? !r.isWork : r.isWork) && r.day >= f.start && r.day <= f.end);
    for (const r of R.rows) { const f = inF(r); if (!f || r.res <= 0) continue; hourly.push([new Date(r.ts).toISOString().slice(0, 16).replace("T", " "), +r.kwh.toFixed(1), +r.exp.toFixed(1), +r.res.toFixed(1), r.temp, r.occ, f.id]); }
    IO.download(IO.writeXlsx([{ name: t.rep_findings, cols: [8, 44, 12, 12, 12, 9, 13, 26, 70, 13, 14], rows: sum }, { name: "Hourly evidence", cols: [18, 12, 12, 12, 10, 10, 8], rows: hourly }]), `Vatora_findings_${R.period.from.slice(0, 4)}.xlsx`);
  }
  function plan() {
    const t = L(), s = SL(), R = S.R, tf = S.cfg.tariff;
    const sel = MEASURES.filter((m) => S.plan.includes(m.id)), pr = planResult(S.plan);
    const rows = [[{ v: "Vatora · " + s.plan_title, s: "t" }], [], [H("ID"), H(s.ideas), H(s.applies), H(s.save_y + ", " + U().kwh), H(s.save_y + ", AZN"), H(s.capex + ", AZN"), H(s.payback + ", " + s.yr), H(s.time + ", " + s.wk), H(s.diff)]];
    for (const m of sel) { const k = mSave(m, R.findings), c = costOf(m); rows.push([m.id, m.n[S.lang], R.findings.filter((f) => effFor(m, f) > 0).map((f) => f.id).join(", "), Math.round(k), { v: k * tf, s: "azn" }, { v: c, s: "azn" }, k > 0 ? +(c / (k * tf)).toFixed(2) : "—", m.wk, s["d" + m.d]]); }
    rows.push([], [{ v: s.plan_save, s: "b" }, "", "", Math.round(pr.kwh), { v: pr.azn, s: "azn" }, { v: pr.cost, s: "azn" }, isFinite(pr.pb) ? +pr.pb.toFixed(2) : "—"], [], [s.plan_sub], [s.assume]);
    const where = [[H("ID"), H(s.where_loc), H(s.where_when), H(s.where_hours), H(s.where_temp + ", °C"), H(U().kwh), H("AZN")], ...R.findings.map((f) => { const w = whereWhen(f); return [f.id, s.LOC[f.type], dfmt(f.start) + " – " + dfmt(f.end), hrRange(w.hrs), nf(w.tMin, 1) + " … " + nf(w.tMax, 1), Math.round(f.excess), { v: f.excess * tf, s: "azn" }]; })];
    IO.download(IO.writeXlsx([{ name: s.plan_title, cols: [6, 46, 22, 16, 16, 14, 12, 10, 10], rows, freeze: 3 }, { name: s.s_where, cols: [6, 60, 26, 26, 16, 12, 12], rows: where }]), `Vatora_plan_${R.period.from.slice(0, 4)}.xlsx`);
  }
  return { exec, receipts, eis, findings, plan };
}
