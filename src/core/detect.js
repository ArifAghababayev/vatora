/* Ported verbatim from the original Vatora single-file app. Logic unchanged. */
const Detect = (() => {
  const P = {
    time: /tarix|date|time|vaxt|zaman|дата|время|timestamp|datetime/,
    hour: /^\s*(saat|hour|час|время|time)\s*$/,
    kwh: /kwh|kvt|квт|istehlak|consumption|energ|потреб|load|yük|sərfiyyat|mwh/,
    temp: /temp|°c|hava|температ|outdoor|xarici/,
    occ: /adam|occup|people|turniket|nəfər|person|сотрудн|челов|işçi|istifadəçi|headcount|visitors|users|сотр/,
    day: /bayram|holiday|праздн|gün tipi|day.?type|iş günü|workday|тип дня|рабоч.*день/,
  };
  const norm = (x) => String(x == null ? "" : x).toLocaleLowerCase("tr").normalize("NFD").replace(/\u0307/g, "").normalize("NFC");
  const isClock = (v) => typeof v === "string" && /^\s*\d{1,2}[:.]\d{2}/.test(v);
  const isDateLike = (v) => v instanceof Date || (typeof v === "number" && v > 30000 && v < 80000) || (typeof v === "string" && /^\d{1,4}[-./]\d{1,2}[-./]\d{1,4}/.test(v));
  function toDate(v) {
    if (v instanceof Date) return v;
    if (typeof v === "number") return new Date(Math.round((v - 25569) * 86400e3));
    if (typeof v === "string") {
      let m = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})[ T]?(\d{1,2})?:?(\d{2})?/);
      if (m) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)));
      m = v.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})\s*(\d{1,2})?:?(\d{2})?/);
      if (m) return new Date(Date.UTC(+m[3], +m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0)));
    }
    return null;
  }
  function headerRow(rows) {
    const filled = (r) => (r || []).filter((v) => v !== null && v !== undefined && v !== "");
    const numericish = (r) => filled(r).filter((v) => typeof v === "number" || v instanceof Date || isClock(v) || isDateLike(v)).length;
    let best = -1;
    for (let i = 0; i < Math.min(60, rows.length - 1); i++) {
      const f = filled(rows[i]);
      const strs = f.filter((v) => typeof v === "string" && !isDateLike(v) && !isClock(v)).length;
      if (strs < 2 || strs < f.length * 0.8) continue;
      const next = rows.slice(i + 1, i + 6).filter((r) => filled(r).length);
      if (next.length && next.every((r) => numericish(r) >= 1)) { best = i; break; }
    }
    return best;
  }
  function analyseSheet(sheet) {
    const rows = sheet.rows; const hi = headerRow(rows);
    const header = hi >= 0 ? Array.from(rows[hi], (v) => (v == null ? "" : String(v))) : [];
    const body = rows.slice(hi + 1).filter((r) => r && r.some((v) => v !== null && v !== "" && v !== undefined));
    const ncol = Math.max(header.length, 0, ...body.slice(0, 50).map((r) => (r ? r.length : 0)));
    const stats = [];
    for (let c = 0; c < ncol; c++) {
      let num = 0, dat = 0, n = 0, sum = 0, str = 0;
      let clk = 0;
      for (const r of body.slice(0, 400)) { const v = r[c]; if (v === null || v === undefined || v === "") continue; n++; if (isDateLike(v) && (c === 0 || P.time.test(norm(header[c])))) dat++; else if (typeof v === "number") { num++; sum += v; } else if (isClock(v)) clk++; else str++; }
      stats.push({ c, name: header[c] || "#" + (c + 1), key: norm(header[c]), num, dat, str, clk, n, mean: num ? sum / num : 0 });
    }
    return { name: sheet.name, header, body, stats };
  }
  function guess(an) {
    const m = { time: -1, hour: -1, kwh: -1, temp: -1, occ: -1, day: -1 };
    const take = (key, filter) => { const s = an.stats.find((s) => P[key].test(s.key) && filter(s) && !Object.values(m).includes(s.c)); if (s) m[key] = s.c; };
    take("time", (s) => s.dat > s.n * 0.6 || s.num > s.n * 0.6 || s.str > s.n * 0.6);
    if (m.time < 0) { const s = an.stats.find((s) => s.dat > s.n * 0.8); if (s) m.time = s.c; }
    take("hour", (s) => s.num + s.clk > s.n * 0.8);
    if (m.hour < 0) { const s = an.stats.find((s) => s.clk > s.n * 0.8 && !Object.values(m).includes(s.c)); if (s) m.hour = s.c; }
    take("kwh", (s) => s.num > s.n * 0.8);
    take("temp", (s) => s.num > s.n * 0.8);
    take("occ", (s) => s.num > s.n * 0.8);
    take("day", () => true);
    if (m.kwh < 0) { const s = an.stats.filter((s) => s.num > s.n * 0.8 && !Object.values(m).includes(s.c)).sort((a, b) => b.mean - a.mean)[0]; if (s) m.kwh = s.c; }
    return m;
  }
  /* pick timeseries sheet + equipment sheet across all loaded sheets */
  function fromSheets(allSheets) {
    const an = allSheets.map(analyseSheet);
    const ts = an.filter((a) => a.body.length >= 200).sort((a, b) => b.body.length - a.body.length)[0];
    const eq = an.find((a) => a !== ts && a.body.length >= 2 && a.body.length <= 60 && a.stats.some((s) => s.str >= a.body.length * 0.6) && a.stats.some((s) => s.num >= a.body.length * 0.6));
    if (ts) ts.meta = metaFrom(allSheets.find((s) => s.name === ts.name));
    return { ts, eq, map: ts ? guess(ts) : null };
  }
  function build(ts, map) {
    const out = [];
    for (const r of ts.body) {
      let d = toDate(r[map.time]); if (!d || isNaN(d)) continue;
      if (map.hour >= 0 && r[map.hour] != null) {
        let hv = r[map.hour], h = null;
        if (typeof hv === "number") h = hv < 1 && hv > 0 ? Math.round(hv * 24) : hv;   // Excel time fraction or integer hour
        else if (isClock(hv)) h = +hv.trim().split(/[:.]/)[0];
        if (h !== null) { if (h >= 24) h = h % 24; d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), h)); }
      }
      const kwh = +r[map.kwh]; if (!isFinite(kwh)) continue;
      const temp = map.temp >= 0 ? +r[map.temp] : NaN;
      const occ = map.occ >= 0 ? +r[map.occ] : NaN;
      let work = null;
      if (map.day >= 0 && r[map.day] != null) {
        const s = norm(r[map.day]);
        if (/qeyri|bayram|holiday|weekend|выход|праздн|non|off|0|false|həftəsonu/.test(s)) work = false;
        else if (/iş|work|рабоч|1|true/.test(s)) work = true;
      }
      out.push({ ts: d.getTime(), kwh, temp: isFinite(temp) ? temp : null, occ: isFinite(occ) ? occ : null, work });
    }
    out.sort((a, b) => a.ts - b.ts);
    return out;
  }
  /* building facts written above the table (name, area, staff, hours) */
  function metaFrom(sheet) {
    const out = {}; if (!sheet) return out;
    for (const r of sheet.rows.slice(0, 15)) for (let i = 0; i < (r ? r.length : 0); i++) {
      const k = norm(r[i]); const v = r[i + 1];
      if (v == null || v === "") continue;
      if (/obyektin adı|building name|название/.test(k)) out.name = String(v).split(/[—–-]/)[0].trim();
      if (/sahə|area|площад/.test(k)) out.area = v;
      if (/işçi sayı|staff|сотрудник/.test(k)) out.staff = String(v);
    }
    return out;
  }
  function equipment(eq) {
    if (!eq) return null;
    const sc = eq.stats.find((s) => s.str >= eq.body.length * 0.6), nc = eq.stats.filter((s) => s.num >= eq.body.length * 0.6).sort((a, b) => b.mean - a.mean)[0];
    if (!sc || !nc) return null;
    return eq.body.map((r) => ({ name: String(r[sc.c] ?? ""), kwh: +r[nc.c] })).filter((g) => g.name && isFinite(g.kwh) && g.kwh > 0 && !/cəm|total|итог|всего|sum/.test(norm(g.name)));
  }
  return { fromSheets, build, equipment, analyseSheet, guess, norm };
})();

/* ===================== Engine: self-learning baseline + waste detection ===================== */

export default Detect;
export { Detect };
