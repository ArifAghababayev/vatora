/* Number/date/unit formatting per language. Same rules as the original app. */
import { I18N } from "./i18n.js";

const LOC = { az: "az-Latn-AZ", en: "en-GB", ru: "ru-RU" };
const UNITS = {
  kwh: { az: "kVt·saat", en: "kWh", ru: "кВт·ч" },
  mwh: { az: "MVt·saat", en: "MWh", ru: "МВт·ч" },
  kw: { az: "kVt", en: "kW", ru: "кВт" },
  t: { az: "t", en: "t", ru: "т" },
  day: { az: "gün", en: "day", ru: "день" },
  dShort: { az: "gün", en: "d", ru: "дн." },
};

export function makeFmt(lang) {
  const nf = (n, d = 0) => {
    if (!isFinite(n)) return "—";
    if (lang === "az") {
      const neg = n < 0, v = Math.abs(n).toFixed(d).split(".");
      return (neg ? "−" : "") + v[0].replace(/\B(?=(\d{3})+(?!\d))/g, " ") + (d ? "," + v[1] : "");
    }
    try { return new Intl.NumberFormat(LOC[lang], { maximumFractionDigits: d, minimumFractionDigits: d }).format(n); } catch { return n.toFixed(d); }
  };
  const U = () => Object.fromEntries(Object.entries(UNITS).map(([k, v]) => [k, v[lang]]));
  const u = U();
  const kwh = (v) => nf(v) + " " + u.kwh;
  const azn = (v) => nf(v) + " AZN";
  const pct = (v, d = 1) => nf(v * 100, d) + "%";
  const dfmt = (iso) => (iso ? iso.slice(8, 10) + "." + iso.slice(5, 7) + "." + iso.slice(0, 4) : "");
  const dshort = (iso) => iso.slice(8, 10) + " " + I18N[lang].months[+iso.slice(5, 7) - 1];
  const hh = (h) => String(h).padStart(2, "0") + ":00";
  return { nf, U, u, kwh, azn, pct, dfmt, dshort, hh, lang };
}

export const niceMax = (v) => {
  if (!(v > 0)) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v))), r = v / p;
  return [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((x) => x >= r - 1e-9) * p;
};
