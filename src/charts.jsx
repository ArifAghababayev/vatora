/* Charts. Same data and maths as the original app, redrawn in the ledger style. */
import { useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "./store.jsx";
import { niceMax } from "./core/format.js";
import { useSize, Tip } from "./ui.jsx";

const C = { ink: "#14212C", petrol: "#0B3B4F", grid: "#E3DCCF", axis: "#6B7782", exp: "#8A96A1", waste: "#E4572E", wasteText: "#B83A22", norm: "#C9D3DB", ok: "#1E7A4F" };
const AXIS = { fontSize: 11, fill: C.axis, fontFamily: "var(--font-mono)" };

/* ───────── Isometric building (brand illustration) ───────── */
export function buildingSvg(states, opt = {}) {
  const F = states.length, W = 9, D = 5, H = 1.25, S2 = opt.scale || 26;
  const P = (x, y, z) => [(x - y) * 0.866 * S2, (x + y) * 0.5 * S2 - z * S2];
  const pts = (a) => a.map((p) => P(...p).map((v) => v.toFixed(1)).join(",")).join(" ");
  const col = { lit: "#F7D873", dim: "#C9D3DB", waste: "#E4572E", eco: "#9FD3B6", dark: "#2F4655" };
  const front = opt.dark ? "#E9EEF1" : "#FFFFFF", side = opt.dark ? "#C3D0D8" : "#DCE4E9", stroke = "#AFBFC9";
  let s = `<polygon points="${pts([[-1, -1, 0], [W + 2, -1, 0], [W + 2, D + 2, 0], [-1, D + 2, 0]])}" fill="rgba(11,59,79,.08)"/>`;
  for (let f = 0; f < F; f++) {
    const z0 = f * H, z1 = z0 + H, st = states[f];
    s += `<polygon points="${pts([[0, D, z0], [W, D, z0], [W, D, z1], [0, D, z1]])}" fill="${front}" stroke="${stroke}" stroke-width=".7"/>`;
    s += `<polygon points="${pts([[W, 0, z0], [W, D, z0], [W, D, z1], [W, 0, z1]])}" fill="${side}" stroke="${stroke}" stroke-width=".7"/>`;
    for (let i = 0; i < 7; i++) { const x = 0.45 + i * 1.22, c = typeof st === "string" ? col[st] : col[st[i % st.length]]; s += `<polygon points="${pts([[x, D, z0 + 0.3], [x + 0.78, D, z0 + 0.3], [x + 0.78, D, z0 + 0.95], [x, D, z0 + 0.95]])}" fill="${c}"/>`; }
    for (let i = 0; i < 4; i++) { const y = 0.45 + i * 1.12, c = typeof st === "string" ? col[st] : col[st[(i + 3) % st.length]]; s += `<polygon points="${pts([[W, y, z0 + 0.3], [W, y + 0.7, z0 + 0.3], [W, y + 0.7, z0 + 0.95], [W, y, z0 + 0.95]])}" fill="${c}" opacity=".85"/>`; }
  }
  const zt = F * H;
  s += `<polygon points="${pts([[0, 0, zt], [W, 0, zt], [W, D, zt], [0, D, zt]])}" fill="#F4F0E8" stroke="${stroke}" stroke-width=".7"/>`;
  s += `<polygon points="${pts([[6.2, 1, zt], [8.2, 1, zt], [8.2, 3, zt], [6.2, 3, zt]])}" fill="#D4DDE3"/><polygon points="${pts([[6.2, 3, zt], [8.2, 3, zt], [8.2, 3, zt + 0.6], [6.2, 3, zt + 0.6]])}" fill="#C0CDD5"/><polygon points="${pts([[8.2, 1, zt], [8.2, 3, zt], [8.2, 3, zt + 0.6], [8.2, 1, zt + 0.6]])}" fill="#AEBEC8"/><polygon points="${pts([[6.2, 1, zt + 0.6], [8.2, 1, zt + 0.6], [8.2, 3, zt + 0.6], [6.2, 3, zt + 0.6]])}" fill="#E2E9ED"/>`;
  const a = P(1, 2.5, zt);
  s += `<path d="M${a[0]} ${a[1]} l20 -10 l8 10 l10 -26 l12 36 l8 -14 l14 0" fill="none" stroke="${opt.pulse || "#F2B705"}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><animate attributeName="stroke-dasharray" values="0 300;300 0" dur="2.6s" repeatCount="indefinite"/></path>`;
  const minX = P(0, D + 2, 0)[0] - 20, maxX = P(W + 2, -1, 0)[0] + 20, minY = P(0, 0, zt + 2)[1] - 20, maxY = P(W + 2, D + 2, 0)[1] + 10;
  return `<svg viewBox="${minX} ${minY} ${maxX - minX} ${maxY - minY}" width="100%" height="100%" role="img" aria-label="Building">${s}</svg>`;
}
export function Building({ states, className = "", ...opt }) {
  const html = useMemo(() => buildingSvg(states, opt), [JSON.stringify(states), opt.scale, opt.dark, opt.pulse]); // eslint-disable-line
  return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}
/* which floors light up as waste, from open findings */
export function floorStates(R, isOpen) {
  const types = new Set(R.findings.filter(isOpen).map((f) => f.type));
  return [types.has("heaters") ? ["lit", "waste", "lit"] : "lit", types.has("clash") ? ["lit", "lit", "waste", "lit"] : ["lit", "dim", "lit"], types.has("ahu") ? ["waste", "lit", "lit"] : "lit", types.has("chiller") ? ["lit", "lit", "waste"] : ["dim", "lit"], types.has("nonwork") ? ["waste", "dim", "dim"] : ["eco", "dim"]];
}

/* ───────── Actual vs energy twin ───────── */
export function TwinChart({ R, zoom, onZoom, height = 340, range, animate = true }) {
  const { t, fmt } = useApp();
  const ref = useRef(null), { w } = useSize(ref);
  const [tip, setTip] = useState(null);
  const W = Math.max(320, w), H = height, m = { l: 58, r: 14, t: 34, b: 30 };
  const model = useMemo(() => {
    let pts, hourly = false;
    if (zoom || range) {
      let a, b;
      if (range) { [a, b] = range; }
      else {
        const f = R.findings.find((x) => x.id === zoom);
        a = Date.parse(f.start) - 3 * 864e5; b = Date.parse(f.end) + 4 * 864e5;
        if (f.recurring) { const best = [...R.days].filter((d) => !d.work).sort((x, y) => y.res - x.res)[0]; a = Date.parse(best.day) - 6 * 864e5; b = a + 14 * 864e5; }
      }
      pts = R.rows.filter((r) => r.ts >= a && r.ts < b).map((r) => ({ x: r.ts, a: r.kwh, e: r.exp, d: r.day, h: r.h }));
      hourly = true;
    } else pts = R.days.map((d) => ({ x: Date.parse(d.day), a: d.kwh, e: d.exp, d: d.day }));
    return { pts, hourly, x0: pts[0].x, x1: pts[pts.length - 1].x, ymax: niceMax(Math.max(...pts.map((p) => Math.max(p.a, p.e))) * 1.05) };
  }, [R, zoom, range]);
  const { pts, hourly, x0, x1, ymax } = model;
  const X = (x) => m.l + ((x - x0) / (x1 - x0 || 1)) * (W - m.l - m.r);
  const Y = (y) => H - m.b - (y / ymax) * (H - m.t - m.b);
  const line = (k) => pts.map((p, i) => (i ? "L" : "M") + X(p.x).toFixed(1) + " " + Y(p[k]).toFixed(1)).join("");
  let area = "";
  for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1]; if (p.a > p.e || q.a > q.e) area += `M${X(p.x)} ${Y(Math.max(p.a, p.e))}L${X(q.x)} ${Y(Math.max(q.a, q.e))}L${X(q.x)} ${Y(q.e)}L${X(p.x)} ${Y(p.e)}Z`; }
  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect(), mx = ((e.clientX - r.left) / r.width) * W;
    const xv = x0 + ((mx - m.l) / (W - m.l - m.r)) * (x1 - x0);
    let best = pts[0]; for (const p of pts) if (Math.abs(p.x - xv) < Math.abs(best.x - xv)) best = p;
    const diff = best.a - best.e;
    setTip({ x: (X(best.x) / W) * r.width, y: (Y(best.a) / H) * r.height, px: X(best.x), content: (
      <>
        <b className="font-mono">{fmt.dfmt(best.d)}{hourly ? " · " + fmt.hh(best.h) : ""}</b><br />
        {t.actual}: {fmt.kwh(best.a)}<br />{t.expected.split(" (")[0]}: {fmt.kwh(best.e)}<br />
        <span style={{ color: diff > 0 ? "#FF9C80" : "#9FE0BE" }}>{diff > 0 ? "+" : ""}{fmt.nf(diff)} ({fmt.pct(diff / Math.max(1, best.e))})</span>
      </>) });
  };
  const days = hourly ? [...new Set(pts.map((p) => p.d))] : [];
  return (
    <div ref={ref} className="relative w-full" style={{ height: H }}>
      {w > 0 && (
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} onMouseMove={onMove} onMouseLeave={() => setTip(null)} className="block select-none">
          {[0, 1, 2, 3, 4].map((i) => { const v = (ymax / 4) * i; return <g key={i}><line x1={m.l} x2={W - m.r} y1={Y(v)} y2={Y(v)} stroke={C.grid} strokeDasharray={i ? "2 4" : ""} /><text x={m.l - 8} y={Y(v) + 4} textAnchor="end" {...AXIS}>{fmt.nf(v)}</text></g>; })}
          {!hourly && t.months.map((mo, i) => { const d = Date.UTC(new Date(x0).getUTCFullYear(), i, 15); return d >= x0 && d <= x1 ? <text key={i} x={X(d)} y={H - 8} textAnchor="middle" {...AXIS}>{mo}</text> : null; })}
          {!hourly && R.findings.filter((f) => !f.recurring).map((f) => { const a = X(Date.parse(f.start)) - 3, b = X(Date.parse(f.end)) + 3; return (
            <g key={f.id} onClick={() => onZoom && onZoom(f.id)} className={onZoom ? "cursor-zoom-in" : ""}>
              <rect x={a} y={m.t - 6} width={b - a} height={H - m.t - m.b + 6} fill={C.waste} fillOpacity=".08" />
              <line x1={a} x2={a} y1={m.t - 6} y2={H - m.b} stroke={C.waste} strokeOpacity=".35" />
              <text x={(a + b) / 2} y={m.t - 12} textAnchor="middle" fontSize="10.5" fontWeight="600" fill={C.wasteText} fontFamily="var(--font-mono)">{f.id}</text>
            </g>); })}
          {hourly && days.map((d, i) => { const xx = X(Date.parse(d)), dd = R.days.find((q) => q.day === d); return (
            <g key={d}>
              {dd && !dd.work && <rect x={xx} y={m.t} width={Math.max(0, X(Date.parse(d) + 864e5) - xx)} height={H - m.t - m.b} fill={C.petrol} fillOpacity=".05" />}
              <line x1={xx} x2={xx} y1={m.t} y2={H - m.b} stroke={C.grid} />
              {i % Math.ceil(days.length / 10) === 0 && <text x={xx + 3} y={H - 8} {...AXIS} fontSize="10.5">{fmt.dshort(d)}</text>}
            </g>); })}
          <path d={area} fill={C.waste} fillOpacity=".55" pointerEvents="none" />
          <path d={line("e")} fill="none" stroke={C.exp} strokeWidth="1.5" strokeDasharray="5 4" pointerEvents="none" />
          <path d={line("a")} fill="none" stroke={C.petrol} strokeWidth={hourly ? 1.3 : 1.7} pointerEvents="none" pathLength="1" className={animate ? "draw" : ""} style={{ "--len": 1 }} />
          {tip && <line x1={tip.px} x2={tip.px} y1={m.t} y2={H - m.b} stroke={C.ink} strokeOpacity=".35" pointerEvents="none" />}
          <text x="2" y="12" {...AXIS}>{hourly ? fmt.u.kwh + " / h" : fmt.u.kwh + " / " + fmt.u.day}</text>
        </svg>
      )}
      <Tip tip={tip} />
    </div>
  );
}

/* ───────── Hour × day heatmap (canvas: 8760 cells) ───────── */
export function Heatmap({ R, height = 340 }) {
  const { t, fmt } = useApp();
  const ref = useRef(null), cv = useRef(null), { w } = useSize(ref);
  const [tip, setTip] = useState(null);
  const W = Math.max(320, w), H = height, m = { l: 46, r: 8, t: 8, b: 26 };
  useEffect(() => {
    const c = cv.current; if (!c || !w) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    c.width = W * dpr; c.height = H * dpr;
    const g = c.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const days = R.days, cw = (W - m.l - m.r) / days.length, chh = (H - m.t - m.b) / 24;
    const peak = Math.max(...R.rows.map((r) => r.kwh));
    days.forEach((d, i) => d.rows.forEach((r) => {
      const v = r.res / Math.max(5, r.exp); let col;
      if (v > 0.06) { const k = Math.min(1, (v - 0.06) / 0.35); col = `rgb(${Math.round(247 - 19 * k)},${Math.round(196 - 109 * k)},${Math.round(150 - 104 * k)})`; }
      else { const k = r.kwh / peak; col = `rgb(${Math.round(242 - 231 * k)},${Math.round(238 - 179 * k)},${Math.round(230 - 151 * k)})`; }
      g.fillStyle = col; g.fillRect(m.l + i * cw, m.t + r.h * chh, Math.ceil(cw) + 0.3, Math.ceil(chh) + 0.3);
    }));
    g.fillStyle = C.axis; g.font = "11px 'JetBrains Mono Variable', monospace"; g.textAlign = "right";
    for (let hh = 0; hh < 24; hh += 3) g.fillText(String(hh).padStart(2, "0") + ":00", m.l - 6, m.t + hh * chh + chh);
    g.textAlign = "center";
    for (let mo = 0; mo < 12; mo++) { const i = days.findIndex((d) => +d.day.slice(5, 7) === mo + 1 && +d.day.slice(8) === 15); if (i >= 0) g.fillText(t.months[mo], m.l + i * cw, H - 8); }
  }, [R, W, H, w, t]); // eslint-disable-line
  const onMove = (e) => {
    const r = cv.current.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * H;
    const cw = (W - m.l - m.r) / R.days.length, chh = (H - m.t - m.b) / 24, i = Math.floor((x - m.l) / cw), hh = Math.floor((y - m.t) / chh), d = R.days[i];
    if (!d || hh < 0 || hh > 23) return setTip(null);
    const row = d.rows.find((q) => q.h === hh); if (!row) return;
    setTip({ x: e.clientX - r.left, y: e.clientY - r.top, content: <><b className="font-mono">{fmt.dfmt(d.day)} · {fmt.hh(hh)}</b><br />{t.actual}: {fmt.kwh(row.kwh)}<br />{t.expected.split(" (")[0]}: {fmt.kwh(row.exp)}<br />{fmt.nf(row.temp, 1)} °C · {fmt.nf(row.occ)}</> });
  };
  return (
    <div ref={ref} className="relative w-full" style={{ height: H }}>
      <canvas ref={cv} style={{ width: "100%", height: H }} onMouseMove={onMove} onMouseLeave={() => setTip(null)} />
      <Tip tip={tip} />
    </div>
  );
}

/* ───────── Months: expected vs actual (normal + waste) ───────── */
export function MonthsChart({ R, height = 340 }) {
  const { t, fmt, cfg } = useApp();
  const ref = useRef(null), { w } = useSize(ref);
  const W = Math.max(320, w), H = height, m = { l: 52, r: 10, t: 24, b: 30 };
  const ymax = niceMax(Math.max(...R.months.map((x) => Math.max(x.kwh, x.exp))) * 1.08);
  const bw = (W - m.l - m.r) / 12, Y = (v) => H - m.b - (v / ymax) * (H - m.t - m.b);
  return (
    <div ref={ref} className="w-full" style={{ height: H }}>
      {w > 0 && <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H}>
        {[0, 1, 2, 3, 4].map((i) => { const v = (ymax / 4) * i; return <g key={i}><line x1={m.l} x2={W - m.r} y1={Y(v)} y2={Y(v)} stroke={C.grid} strokeDasharray={i ? "2 4" : ""} /><text x={m.l - 8} y={Y(v) + 4} textAnchor="end" {...AXIS}>{fmt.nf(v / 1000)}k</text></g>; })}
        {R.months.map((mo, i) => {
          const x = m.l + i * bw, normal = mo.kwh - mo.waste;
          return <g key={i}>
            <rect x={x + bw * 0.16} y={Y(mo.exp)} width={bw * 0.3} height={H - m.b - Y(mo.exp)} fill={C.norm} />
            <rect x={x + bw * 0.5} y={Y(normal)} width={bw * 0.34} height={H - m.b - Y(normal)} fill={C.petrol} />
            {mo.waste > 0 && <><rect x={x + bw * 0.5} y={Y(mo.kwh)} width={bw * 0.34} height={Y(normal) - Y(mo.kwh)} fill={C.waste} />
              {bw > 40 && <text x={x + bw * 0.67} y={Y(mo.kwh) - 6} textAnchor="middle" fontSize="10.5" fontWeight="600" fill={C.wasteText} fontFamily="var(--font-sans)">{fmt.nf(mo.waste * cfg.tariff)}₼</text>}</>}
            <text x={x + bw / 2} y={H - 9} textAnchor="middle" {...AXIS}>{t.months[i]}</text>
          </g>;
        })}
      </svg>}
    </div>
  );
}

/* ───────── Equipment groups: normal vs waste ───────── */
export function EquipChart({ R, height = 380 }) {
  const { fmt } = useApp();
  const ref = useRef(null), { w } = useSize(ref);
  const G = R.groups, W = Math.max(320, w), H = height, m = { l: 52, r: 10, t: 46, b: 58 };
  const ymax = niceMax(Math.max(...G.map((g) => g.kwh)) * 1.12), bw = (W - m.l - m.r) / G.length, Y = (v) => H - m.b - (v / ymax) * (H - m.t - m.b);
  const small = bw < 110;
  return (
    <div ref={ref} className="w-full" style={{ height: H }}>
      {w > 0 && <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H}>
        {[0, 1, 2, 3, 4].map((i) => { const v = (ymax / 4) * i; return <g key={i}><line x1={m.l} x2={W - m.r} y1={Y(v)} y2={Y(v)} stroke={C.grid} strokeDasharray={i ? "2 4" : ""} /><text x={m.l - 8} y={Y(v) + 4} textAnchor="end" {...AXIS}>{fmt.nf(v / 1000)}k</text></g>; })}
        {G.map((g, i) => {
          const x = m.l + i * bw + bw * 0.24, wd = bw * 0.52;
          const words = g.name.split(" "); let l1 = "", l2 = ""; for (const wdd of words) ((l1 + " " + wdd).length < (small ? 11 : 18) && !l2 ? (l1 += " " + wdd) : (l2 += " " + wdd));
          return <g key={i}>
            <rect x={x} y={Y(g.normal)} width={wd} height={H - m.b - Y(g.normal)} fill={C.norm} />
            {g.waste > 0 && <rect x={x} y={Y(g.kwh)} width={wd} height={Y(g.normal) - Y(g.kwh)} fill="#3A86C8" />}
            <line x1={x - 8} x2={x + wd + 8} y1={Y(g.normal)} y2={Y(g.normal)} stroke={C.ink} strokeWidth="1.3" strokeDasharray="4 3" />
            <line x1={x - 8} x2={x + wd + 8} y1={Y(g.kwh)} y2={Y(g.kwh)} stroke={C.ink} strokeWidth="1.6" />
            <text x={x + wd / 2} y={Y(g.kwh) - 22} textAnchor="middle" fontSize="13" fontWeight="600" fill={g.waste > 0 ? C.wasteText : C.ok}>{g.waste > 0 ? "+" + fmt.pct(g.pct) : "0%"}</text>
            {!small && <text x={x + wd / 2} y={Y(g.kwh) - 8} textAnchor="middle" {...AXIS}>{g.waste > 0 ? fmt.nf(g.waste) + " " + fmt.u.kwh : "—"}</text>}
            <text x={x + wd / 2} y={H - m.b + 18} textAnchor="middle" fontSize="11.5" fill={C.ink}>{l1.trim()}</text>
            <text x={x + wd / 2} y={H - m.b + 33} textAnchor="middle" fontSize="11.5" fill={C.ink}>{l2.trim()}</text>
          </g>;
        })}
      </svg>}
    </div>
  );
}

/* ───────── 24-hour fingerprint of a finding ───────── */
export function Fingerprint({ f, workHours, height = 96, color = C.waste }) {
  const mx = Math.max(1, ...f.profile.map(Math.abs)), base = height - 18;
  return (
    <svg viewBox={`0 0 240 ${height}`} width="100%" className="block" role="img" aria-label="24h profile">
      {f.profile.map((v, hh) => <rect key={hh} x={hh * 10 + 1} y={v > 0 ? base - (v / mx) * (base - 6) : base} width="8" height={Math.max(1, (Math.abs(v) / mx) * (base - 6))} fill={color} fillOpacity={workHours[hh] ? 1 : 0.35} />)}
      <line x1="0" x2="240" y1={base} y2={base} stroke="#D8D1C4" />
      {[0, 6, 12, 18].map((hh) => <text key={hh} x={hh * 10} y={height - 3} fontSize="9" fill={C.axis} fontFamily="var(--font-mono)">{String(hh).padStart(2, "0")}</text>)}
    </svg>
  );
}

export const CHART_COLORS = C;
