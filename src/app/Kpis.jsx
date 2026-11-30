import { useApp } from "../store.jsx";

/* Four headline numbers in a hairline ledger row. */
export default function Kpis() {
  const { t, fmt, R, cfg, isOpen } = useApp();
  const openF = R.findings.filter(isOpen), openKwh = openF.reduce((a, f) => a + f.excess, 0);
  const share = R.waste / R.total;
  const cells = [
    { k: t.k_total, v: fmt.nf(R.total / 1000, 1), u: fmt.u.mwh, f: `${fmt.nf(R.quality.workDays)} ${t.workdays} · ${fmt.nf(R.quality.nonWorkDays)} ${t.nonwork_days}`, dark: true },
    { k: t.k_waste, v: fmt.nf(R.waste), u: fmt.u.kwh, f: <><span className="font-medium text-waste">+{fmt.pct(share)}</span> {t.of_total}</>, bar: share },
    { k: t.k_money, v: fmt.nf(R.waste * cfg.tariff), u: "AZN", f: `${t.co2}: ${fmt.nf((R.waste * cfg.co2) / 1000, 1)} ${fmt.u.t} · ${fmt.nf(cfg.tariff * 100, 1)} q/${fmt.u.kwh}`, signal: true },
    { k: t.k_open, v: openF.length, u: `/ ${R.findings.length}`, f: `${fmt.kwh(openKwh)} · ${fmt.azn(openKwh * cfg.tariff)}` },
  ];
  return (
    <div className="grid overflow-hidden rounded-lg border border-line bg-surface sm:grid-cols-2 xl:grid-cols-4">
      {cells.map((c, i) => (
        <div key={i} className={`relative flex min-h-[148px] flex-col p-5 sm:p-6 ${i ? "border-t border-line sm:border-t-0" : ""} ${i % 2 ? "sm:border-l sm:border-line" : ""} ${i >= 2 ? "sm:border-t xl:border-t-0" : ""} ${i === 2 ? "xl:border-l" : ""} ${c.dark ? "bg-petrol text-white" : ""}`}>
          {c.dark && <div className="graph-paper-dark pointer-events-none absolute inset-0 opacity-70" />}
          {c.signal && <div className="absolute inset-x-0 top-0 h-[3px] bg-volt" />}
          <div className={`kicker relative ${c.dark ? "!text-white/65" : ""}`}>{c.k}</div>
          <div className="relative mt-3 flex items-baseline gap-1.5">
            <span className="display num text-[clamp(32px,3.2vw,44px)] leading-none">{c.v}</span>
            <span className={`text-[13px] ${c.dark ? "text-white/65" : "text-muted"}`}>{c.u}</span>
          </div>
          {c.bar != null && <div className="relative mt-3 h-1 w-full bg-sunk"><div className="h-1 bg-waste-fill transition-[width] duration-1000 ease-out-expo" style={{ width: `${Math.min(100, c.bar * 100 * 6)}%` }} /></div>}
          <div className={`relative mt-auto pt-3 text-[12.5px] ${c.dark ? "text-white/70" : "text-muted"}`}>{c.f}</div>
        </div>
      ))}
    </div>
  );
}
