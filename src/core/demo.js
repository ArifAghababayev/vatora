/* Ported verbatim from the original Vatora single-file app. Logic unchanged. */
const Demo = (() => {
  function rng(seed) { let s = seed >>> 0; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  const HOL = ["2025-01-01","2025-01-02","2025-01-20","2025-03-08","2025-03-20","2025-03-21","2025-03-24","2025-03-25","2025-03-31","2025-04-01","2025-05-09","2025-05-28","2025-06-06","2025-06-09","2025-06-16","2025-06-26","2025-11-10","2025-11-12","2025-11-17","2025-12-31"];
  function generate() {
    const R = rng(20251130), rows = [];
    const t0 = Date.UTC(2025, 0, 1);
    let dayNoise = 0;
    for (let h = 0; h < 8760; h++) {
      const ts = t0 + h * 3600e3, d = new Date(ts);
      const doy = Math.floor(h / 24), hr = d.getUTCHours(), wd = d.getUTCDay();
      const iso = d.toISOString().slice(0, 10);
      if (hr === 0) dayNoise = (R() - 0.5) * 4;
      const hol = HOL.includes(iso);
      const work = wd >= 1 && wd <= 5 && !hol;
      const tMean = 15.2 - 11.2 * Math.cos((2 * Math.PI * (doy - 18)) / 365) + dayNoise;
      const temp = +(tMean + 4.2 * Math.sin((2 * Math.PI * (hr - 9)) / 24) + (R() - 0.5) * 1.4).toFixed(1);
      let occ;
      if (work) {
        const prof = [6,6,6,6,6,6,10,60,620,1180,1330,1350,1240,1290,1340,1310,1220,980,470,150,34,12,8,6][hr];
        occ = Math.max(2, Math.round(prof * (0.95 + R() * 0.1)));
      } else occ = 2 + Math.floor(R() * 5);
      const occn = occ / 1350;
      const cdd = Math.max(0, temp - 21), hdd = Math.max(0, 15 - temp);
      const workHr = work && hr >= 8 && hr <= 18;
      let base = 39 + R() * 3;
      let people = 128 * occn;
      let cool = cdd * (workHr ? 9.5 : 2.6);
      let heat = hdd * (workHr ? 3.4 : 1.1);
      let kwh = base + people + cool + heat;
      // ---- injected inefficiencies (the engine never sees these flags) ----
      const md = iso.slice(5);
      if (work && workHr && md >= "01-22" && md <= "01-31") kwh += 40;                        // personal heaters
      if (work && workHr && md >= "04-07" && md <= "04-25") kwh += 26;                        // heating-cooling clash
      if (md >= "06-23" && md <= "07-15") kwh += cool * 0.3;                                 // chiller efficiency drop
      if (work && workHr && md >= "08-18" && md <= "09-30") kwh += 32;                        // AHU above need
      if (work && workHr && md >= "11-03" && md <= "11-21") kwh += 24;                        // clash (autumn)
      if (!work) kwh += 6.2;                                                                   // weekend not in night mode
      kwh += (R() - 0.5) * 6;
      rows.push([new Date(ts), +(kwh * 1.49).toFixed(1), temp, occ, work ? "İş günü" : "Qeyri-iş günü"]);
    }
    const total = rows.reduce((a, r) => a + r[1], 0);
    const shares = [["Soyutma (çiller / VRF)", 0.298], ["Ventilyasiya (AHU)", 0.191], ["Qazanxana və nasoslar", 0.082], ["Fərdi qızdırıcılar və rozetkalar", 0.1248], ["İşıqlandırma, liftlər, İT", 0.232], ["Server otağı", 0.0722]];
    const equip = shares.map(([n, s]) => [n, Math.round(total * s)]);
    return {
      sheets: [
        { name: "Saatlıq data", rows: [["Tarix və saat", "İstehlak (kVt·saat)", "Xarici temperatur (°C)", "Binadakı adam sayı (turniket)", "Gün tipi"], ...rows] },
        { name: "Avadanlıqlar", rows: [["Avadanlıq qrupu", "İllik istehlak (kVt·saat)"], ...equip] },
      ],
    };
  }
  return { generate };
})();

/* ===================== Column detection ===================== */

export default Demo;
export { Demo };
