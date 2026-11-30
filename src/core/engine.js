/* Ported verbatim from the original Vatora single-file app. Logic unchanged. */
const Engine = (() => {
  const median = (a) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const mad = (a) => { const m = median(a); return median(a.map((x) => Math.abs(x - m))) * 1.4826 || 1e-9; };
  /* waste only pushes days upward, so the spread is learned from the lower half (robust to many anomalous days) */
  const leftSpread = (a) => { const m = median(a); const lo = a.filter((x) => x <= m).map((x) => m - x); return { m, s: Math.max(1e-4, 1.4826 * median(lo)) }; };
  /* a work day is anomalous when it is clearly high on its own, or moderately high (>1σ) in a run:
     at least 4 of 5 consecutive work days — waste lasts for days, noise does not */
  const persistent = (W, m, s) => {
    const hi = W.map((d) => d.ratio > m + s), out = W.map(() => false);
    for (let a = 0; a + 5 <= W.length; a++) { let c = 0; for (let k = a; k < a + 5; k++) c += hi[k]; if (c >= 4) for (let k = a; k < a + 5; k++) if (hi[k]) out[k] = true; }
    W.forEach((d, k) => { if (d.ratio - m > 3 * s) out[k] = true; });
    return out;
  };
  const dayKey = (ts) => new Date(ts).toISOString().slice(0, 10);

  function solve(X, y, w, lambda = 1e-3) {
    const k = X[0].length, A = Array.from({ length: k }, () => new Float64Array(k)), b = new Float64Array(k);
    for (let i = 0; i < X.length; i++) { if (!w[i]) continue; const x = X[i]; for (let p = 0; p < k; p++) { b[p] += x[p] * y[i]; for (let q = 0; q < k; q++) A[p][q] += x[p] * x[q]; } }
    for (let p = 0; p < k; p++) A[p][p] += lambda;
    for (let p = 0; p < k; p++) { let piv = p; for (let r = p + 1; r < k; r++) if (Math.abs(A[r][p]) > Math.abs(A[piv][p])) piv = r; [A[p], A[piv]] = [A[piv], A[p]]; [b[p], b[piv]] = [b[piv], b[p]]; const d = A[p][p] || 1e-9; for (let r = 0; r < k; r++) { if (r === p) continue; const f = A[r][p] / d; for (let q = p; q < k; q++) A[r][q] -= f * A[p][q]; b[r] -= f * b[p]; } }
    return Array.from(b, (v, i) => v / (A[i][i] || 1e-9));
  }

  function analyze(rows, equipIn, cfg) {
    const t0 = performance.now();
    const hasT = rows.filter((r) => r.temp !== null).length > rows.length * 0.5;
    const hasO = rows.filter((r) => r.occ !== null).length > rows.length * 0.5;
    if (hasT) { let last = 15; for (const r of rows) { if (r.temp === null) r.temp = last; else last = r.temp; } } else rows.forEach((r) => (r.temp = 15));
    if (!hasO) rows.forEach((r) => (r.occ = 0));
    rows.forEach((r) => { const d = new Date(r.ts); r.h = d.getUTCHours(); r.wd = d.getUTCDay(); r.day = dayKey(r.ts); });

    /* ---- days & work calendar (learned from occupancy when available) ---- */
    const days = new Map();
    for (const r of rows) { let d = days.get(r.day); if (!d) days.set(r.day, (d = { day: r.day, rows: [], wd: r.wd })); d.rows.push(r); }
    const D = [...days.values()].filter((d) => d.rows.length >= 20);
    D.forEach((d) => { d.kwh = d.rows.reduce((a, r) => a + r.kwh, 0); d.occMax = Math.max(...d.rows.map((r) => r.occ)); d.tMean = d.rows.reduce((a, r) => a + r.temp, 0) / d.rows.length; });
    const occRef = Math.max(1, median(D.map((d) => d.occMax).sort((a, b) => b - a).slice(0, Math.ceil(D.length * 0.3))));
    D.forEach((d) => {
      const flag = d.rows.find((r) => r.work !== null);
      if (flag) d.work = flag.work;
      else if (hasO) d.work = d.occMax > occRef * 0.25;
      else d.work = d.wd >= 1 && d.wd <= 5;
      d.rows.forEach((r) => (r.isWork = d.work));
    });
    const workHours = (() => { // hours where occupancy is above 30% of peak on work days
      const prof = Array(24).fill(0), cnt = Array(24).fill(0);
      for (const d of D) if (d.work) for (const r of d.rows) { prof[r.h] += r.occ; cnt[r.h]++; }
      const p = prof.map((v, i) => (cnt[i] ? v / cnt[i] : 0)); const mx = Math.max(...p);
      const set = p.map((v) => (hasO ? v > mx * 0.3 : false));
      if (!hasO) for (let h = 8; h <= 18; h++) set[h] = true;
      return set;
    })();

    let excluded = new Set();
    let TC = 21, TH = 15;
    /* balance temperatures are learned: every (cooling, heating) pair is tried with the full hourly model,
       the pair with the smallest error on the currently-normal work days wins */
    const workRows = rows.filter((r) => r.isWork);
    const byHour = Array.from({ length: 24 }, (_, h) => workRows.filter((r) => r.h === h));
    const learnBalance = () => {
      if (!hasT) return;
      let best = { sse: Infinity, tc: TC, th: TH };
      for (let tc = 16; tc <= 26; tc++) for (let th = 8; th <= Math.min(tc, 20); th++) {
        const dayErr = new Map();
        for (let h = 0; h < 24; h++) {
          const pts = byHour[h]; if (!pts.length) continue;
          const X = pts.map((r) => [1, Math.max(0, r.temp - tc), Math.max(0, th - r.temp), r.occ / occRef]);
          const w = pts.map((r) => (excluded.has(r.day) ? 0 : 1));
          const c = solve(X, pts.map((r) => r.kwh), w, 1);
          pts.forEach((r, i) => { if (!w[i]) return; const e = r.kwh - (c[0] + c[1] * X[i][1] + c[2] * X[i][2] + c[3] * X[i][3]); dayErr.set(r.day, (dayErr.get(r.day) || 0) + e); });
        }
        let sse = 0; for (const v of dayErr.values()) sse += v * v;
        if (sse < best.sse) best = { sse, tc, th };
      }
      TC = best.tc; TH = best.th;
    };

    const feat = (r) => [1, Math.max(0, r.temp - TC), Math.max(0, TH - r.temp), r.occ / occRef];

    /* ---- robust per-hour models; anomalous days excluded iteratively ---- */
    let models = {}, night = null;
    const fit = () => {
      models = {};
      for (let h = 0; h < 24; h++) {
        const pts = rows.filter((r) => r.isWork && r.h === h && days.get(r.day) && D.includes(days.get(r.day)));
        models[h] = solve(pts.map(feat), pts.map((r) => r.kwh), pts.map((r) => (excluded.has(r.day) ? 0 : 1)), 1);
      }
      const nightHrs = workHours.map((v, h) => !v && (h <= 5 || h >= 21));
      const npts = rows.filter((r) => r.isWork && nightHrs[r.h]);
      night = solve(npts.map((r) => [1, Math.max(0, r.temp - TC), Math.max(0, TH - r.temp)]), npts.map((r) => r.kwh), npts.map((r) => (excluded.has(r.day) ? 0 : 1)), 1);
    };
    const expect = (r) => {
      if (r.isWork) { const c = models[r.h], x = feat(r); return Math.max(0, c[0] + c[1] * x[1] + c[2] * x[2] + c[3] * x[3]); }
      return Math.max(0, night[0] + night[1] * Math.max(0, r.temp - TC) + night[2] * Math.max(0, TH - r.temp) + 0.05 * r.occ);
    };
    for (let it = 0; it < 7; it++) {
      if (it < 3) learnBalance();
      fit();
      for (const d of D) { d.exp = d.rows.reduce((a, r) => a + expect(r), 0); d.res = d.kwh - d.exp; d.ratio = d.res / Math.max(1, d.exp); }
      const W = D.filter((d) => d.work), { m: mR, s: sR } = leftSpread(W.map((d) => d.ratio));
      if (it < 2) { const cut = [...W.map((d) => d.ratio)].sort((a, b) => a - b)[Math.floor(W.length * 0.7)]; excluded = new Set(W.filter((d) => d.ratio > cut).map((d) => d.day)); }
      else { const fl = persistent(W, mR, sR); excluded = new Set(W.filter((d, k) => fl[k] || d.ratio - mR > 2.5 * sR || mR - d.ratio > 5 * sR).map((d) => d.day)); }
    }
    rows.forEach((r) => { r.exp = expect(r); r.res = r.kwh - r.exp; });

    /* ---- work-day episodes ---- */
    const W = D.filter((d) => d.work);
    const { m: mR, s: sR } = leftSpread(W.map((d) => d.ratio));
    W.forEach((d) => (d.z = (d.ratio - mR) / sR));
    const flags = persistent(W, mR, sR);
    const flagged = W.filter((d, k) => flags[k]);
    const eps = [];
    for (const d of flagged) {
      const last = eps[eps.length - 1];
      if (last && (Date.parse(d.day) - Date.parse(last.days[last.days.length - 1].day)) / 864e5 <= 7) last.days.push(d);
      else eps.push({ days: [d] });
    }
    const coldQ = [...W.map((d) => d.tMean)].sort((a, b) => a - b)[Math.floor(W.length * 0.25)];
    const episodes = eps.filter((e) => e.days.length >= 2).map((e, i) => {
      const start = e.days[0].day, end = e.days[e.days.length - 1].day;
      const span = W.filter((d) => d.day >= start && d.day <= end);
      const excess = span.reduce((a, d) => a + Math.max(0, d.res), 0);
      const expSum = span.reduce((a, d) => a + d.exp, 0);
      const hrs = Array(24).fill(0), cool = Array(24).fill(0), cnt = Array(24).fill(0);
      for (const d of span) for (const r of d.rows) { hrs[r.h] += r.res; const c = models[r.h]; cool[r.h] += c[1] * Math.max(0, r.temp - TC); cnt[r.h]++; }
      for (let h = 0; h < 24; h++) { hrs[h] /= cnt[h] || 1; cool[h] /= cnt[h] || 1; }
      const tMean = span.reduce((a, d) => a + d.tMean, 0) / span.length;
      // fingerprint: proportional to cooling load vs flat block in work hours
      const fitK = (base) => { const num = base.reduce((a, v, h) => a + v * hrs[h], 0), den = base.reduce((a, v) => a + v * v, 0) || 1e-9; const k = num / den; return { k, sse: hrs.reduce((a, v, h) => a + (v - k * base[h]) ** 2, 0) }; };
      const mask = workHours.map((v) => (v ? 1 : 0));
      const A = fitK(cool), B = fitK(mask);
      let type;
      // across the episode's days: does the excess grow on hotter days? (chiller efficiency) or stay flat? (ventilation)
      const xs = span.map((d) => d.rows.reduce((a, r) => a + (workHours[r.h] ? Math.max(0, r.temp - TC) : 0), 0)), ys = span.map((d) => d.res);
      const corr = (() => { const n = xs.length, mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n; let sxy = 0, sxx = 0, syy = 0; for (let k = 0; k < n; k++) { sxy += (xs[k] - mx) * (ys[k] - my); sxx += (xs[k] - mx) ** 2; syy += (ys[k] - my) ** 2; } return sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0; })();
      if (tMean > TC + 0.5) type = corr > 0.45 && A.k > 0.05 ? "chiller" : "ahu";
      else if (tMean < coldQ) type = "heaters";
      else type = "clash";
      const nightShare = 1 - hrs.reduce((a, v, h) => a + (workHours[h] ? Math.max(0, v) : 0), 0) / Math.max(1e-9, hrs.reduce((a, v) => a + Math.max(0, v), 0));
      if (nightShare > 0.6) type = "night";
      const workShare = hrs.reduce((a, v, h) => a + (workHours[h] ? Math.max(0, v) : 0), 0) / Math.max(1e-9, hrs.reduce((a, v) => a + Math.max(0, v), 0));
      // detection: online rule flags on the 2nd consecutive anomalous work day
      const strong = e.days.length > 1 && e.days[0].z > 3 && e.days[1].z > 3;
      const detectDay = e.days[Math.min(strong ? 1 : 3, e.days.length - 1)].day;
      const before = span.filter((d) => d.day <= detectDay).reduce((a, d) => a + Math.max(0, d.res), 0);
      // evidence twin: a normal work day with similar temperature & occupancy outside any episode
      const pool = W.filter((d) => !excluded.has(d.day) && Math.abs(d.ratio - mR) < sR);
      const peak = span.reduce((a, d) => (d.res > a.res ? d : a), span[0]);
      const twin = pool.map((d) => ({ d, s: Math.abs(d.tMean - peak.tMean) * 3 + Math.abs(d.occMax - peak.occMax) / occRef * 20 + Math.abs(Date.parse(d.day) - Date.parse(peak.day)) / 864e5 * 0.05 })).sort((a, b) => a.s - b.s)[0];
      return { id: "W-" + String(i + 1).padStart(2, "0"), kind: "work", type, start, end, workdays: span.length, excess, pct: excess / Math.max(1, expSum), tMean, profile: hrs, corr, workShare, mult: A.k, detectDay, caughtLoss: before, avoidable: excess - before, peak: { day: peak.day, kwh: peak.kwh, exp: peak.exp, t: peak.tMean, occ: peak.occMax }, twin: twin ? { day: twin.d.day, kwh: twin.d.kwh, t: twin.d.tMean, occ: twin.d.occMax } : null };
    });

    /* ---- non-work days: either a recurring year-round problem, or episodes (e.g. after a BMS update) ---- */
    const NW = D.filter((d) => !d.work);
    const nightRef = median(rows.filter((r) => r.isWork && !workHours[r.h] && (r.h <= 5 || r.h >= 21)).map((r) => r.kwh));
    const nonworkF = [];
    const mkNW = (list, id, recurring) => {
      const pos = list.filter((d) => d.res > 0), excess = pos.reduce((a, d) => a + d.res, 0);
      const f = { id, kind: "nonwork", type: "nonwork", recurring, start: list[0].day, end: list[list.length - 1].day, days: list.length, excess, avgKw: median(list.map((d) => d.res / d.rows.length)), nightRef, occ: median(list.map((d) => d.occMax)), pct: excess / Math.max(1, list.reduce((a, d) => a + d.exp, 0)), detectDay: list[Math.min(1, list.length - 1)].day, caughtLoss: list.slice(0, 2).reduce((a, d) => a + Math.max(0, d.res), 0) };
      f.avoidable = excess - f.caughtLoss; return f;
    };
    if (NW.length >= 8) {
      const ratios = NW.map((d) => d.ratio), medR = median(ratios);
      if (medR > 0.05 && NW.filter((d) => d.res > 0).length >= NW.length * 0.7) nonworkF.push(mkNW(NW, "N-01", true));
      else {
        const { m, s } = leftSpread(ratios), fl = persistent(NW, m, s);
        const segs = [];
        NW.forEach((d, k) => { if (!fl[k]) return; const last = segs[segs.length - 1]; if (last && (Date.parse(d.day) - Date.parse(last[last.length - 1].day)) / 864e5 <= 10) last.push(d); else segs.push([d]); });
        segs.filter((g) => g.length >= 3).forEach((g, i) => { const all = NW.filter((d) => d.day >= g[0].day && d.day <= g[g.length - 1].day); nonworkF.push(mkNW(all, "N-" + String(i + 1).padStart(2, "0"), false)); });
      }
    }
    const totalKwh = rows.reduce((a, r) => a + r.kwh, 0);
    const findings = [...episodes, ...nonworkF].filter((f) => f.excess >= totalKwh * 0.001).sort((a, b) => b.excess - a.excess);

    /* ---- equipment attribution (shape-based hypothesis, disclosed) ---- */
    const groups = matchGroups(equipIn, rows.reduce((a, r) => a + r.kwh, 0));
    const share = { chiller: { cool: 1 }, ahu: { ahu: 1 }, heaters: { heat: 1 }, clash: { cool: 0.5, boiler: 0.5 }, nonwork: { light: 0.5, ahu: 0.5 }, night: { light: 0.5, ahu: 0.5 } };
    groups.forEach((g) => (g.waste = 0));
    for (const f of findings) for (const [role, s] of Object.entries(share[f.type])) { const g = groups.find((g) => g.role === role) || groups.find((g) => g.role === "other"); if (g) g.waste += f.excess * s; }
    groups.forEach((g) => { g.normal = Math.max(0, g.kwh - g.waste); g.pct = g.waste / Math.max(1, g.normal); });

    /* ---- totals & money ---- */
    const total = rows.reduce((a, r) => a + r.kwh, 0);
    const waste = findings.reduce((a, f) => a + f.excess, 0);
    const avoid = findings.reduce((a, f) => a + f.avoidable, 0);
    const months = Array.from({ length: 12 }, (_, m) => ({ m, kwh: 0, exp: 0, waste: 0 }));
    rows.forEach((r) => { const mm = new Date(r.ts).getUTCMonth(); months[mm].kwh += r.kwh; months[mm].exp += r.exp; });
    for (const f of findings) {
      const span = D.filter((d) => (f.kind === "nonwork" ? !d.work : d.work) && d.day >= f.start && d.day <= f.end);
      for (const d of span) if (d.res > 0) months[+d.day.slice(5, 7) - 1].waste += d.res;
    }
    const clash = findings.filter((f) => f.type === "clash").reduce((a, f) => a + f.excess, 0);
    const gas = { kwhTh: (clash * cfg.cop) / cfg.boilerEff, m3: (clash * cfg.cop) / cfg.boilerEff / 9.3 };
    const fit2 = (() => { const W2 = D.filter((d) => d.work && !excluded.has(d.day)); const e = W2.map((d) => d.res / Math.max(1, d.exp)); const mape = W2.reduce((a, d) => a + Math.abs(d.res) / Math.max(1, d.kwh), 0) / Math.max(1, W2.length); return { mape, n: W2.length }; })();

    return {
      rows, days: D, total, waste, avoid, findings, groups, months, gas, workHours, occRef, TC, TH, hasT, hasO,
      period: { from: rows[0] && dayKey(rows[0].ts), to: rows.length && dayKey(rows[rows.length - 1].ts) },
      quality: { n: rows.length, workDays: D.filter((d) => d.work).length, nonWorkDays: D.filter((d) => !d.work).length, excludedDays: excluded.size, mape: fit2.mape, ms: Math.round(performance.now() - t0) },
    };
  }

  const ROLES = [
    ["cool", /çiller|chiller|vrf|soyut|cool|охлажд|кондиц/i],
    ["ahu", /ahu|ventil|вентил|hava ötür|air handling/i],
    ["boiler", /qazan|boiler|nasos|pump|котел|насос|isitm/i],
    ["heat", /qızdır|heater|rozet|socket|обогрев|розет/i],
    ["light", /işıq|light|lift|elevator|it\b|освещ|лифт/i],
    ["server", /server|сервер|data/i],
  ];
  function matchGroups(equip, total) {
    if (!equip || !equip.length) return [{ name: "Bina (ümumi)", kwh: total, role: "other" }];
    return equip.map((g) => { const r = ROLES.find(([, re]) => re.test(g.name)); return { name: g.name, kwh: g.kwh, role: r ? r[0] : "other" }; });
  }

  return { analyze, median };
})();

export default Engine;
export { Engine };
