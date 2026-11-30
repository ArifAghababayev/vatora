import { FileDown, FileSpreadsheet, FileText } from "lucide-react";
import { useApp } from "../store.jsx";
import { Button, Panel, capFirst } from "../ui.jsx";
import { QualityGrid } from "./Data.jsx";

export default function Reports({ sub }) {
  const { t, fmt, R, cfg, exports, lang } = useApp();

  if (sub === 2) return (
    <div className="space-y-5">
      <ol className="grid overflow-hidden rounded-lg border border-line bg-surface md:grid-cols-2 xl:grid-cols-3">
        {t.method.map(([a, b], i) => (
          <li key={i} className={`p-6 ${i ? "border-t border-line" : ""} ${i % 2 ? "md:border-l" : ""} ${i === 1 ? "md:border-t-0" : ""} xl:border-t-0 ${i % 3 ? "xl:border-l" : "xl:border-l-0"} ${i >= 3 ? "xl:border-t" : ""}`}>
            <div className="display text-[20px] leading-snug">{a}</div>
            <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{b}</p>
          </li>
        ))}
      </ol>
      <QualityGrid />
    </div>
  );

  if (sub === 1) return (
    <Panel title={t.rep_eis} sub={`${t.eis_intro} ${t.eis_sheets.join(" · ")}`} right={<Button onClick={() => exports().eis()}><FileSpreadsheet size={15} />{t.rep_make} · .xlsx</Button>} pad={false} className="[&>header]:p-5 [&>header]:sm:p-6 [&>header]:mb-0">
      <div className="overflow-x-auto thin-scroll">
        <table className="tbl min-w-[620px] text-[13.5px]">
          <thead><tr><th /><th className="!text-right">{t.actual}</th><th className="!text-right">{t.expected.split(" (")[0]}</th><th className="!text-right">{t.waste}</th><th className="!text-right">AZN</th></tr></thead>
          <tbody>
            {R.months.map((m, i) => (
              <tr key={i}><td className="font-medium">{capFirst(t.monthsFull[i], lang)}</td><td className="num text-right">{fmt.nf(m.kwh)}</td><td className="num text-right text-muted">{fmt.nf(m.exp)}</td><td className={`num text-right ${m.waste ? "text-waste" : ""}`}>{fmt.nf(m.waste)}</td><td className="num text-right font-medium">{fmt.nf(m.waste * cfg.tariff)}</td></tr>
            ))}
            <tr className="border-t-2 border-ink"><td className="font-semibold">Σ</td><td className="num text-right font-semibold">{fmt.nf(R.total)}</td><td className="num text-right">{fmt.nf(R.months.reduce((a, m) => a + m.exp, 0))}</td><td className="num text-right font-semibold text-waste">{fmt.nf(R.waste)}</td><td className="num text-right font-semibold">{fmt.nf(R.waste * cfg.tariff)}</td></tr>
          </tbody>
        </table>
      </div>
    </Panel>
  );

  const items = [
    ["exec", "PDF", FileText, () => exports().exec()],
    ["eis", "XLSX", FileSpreadsheet, () => exports().eis()],
    ["receipts", "PDF", FileText, () => exports().receipts(R.findings)],
    ["findings", "XLSX", FileSpreadsheet, () => exports().findings()],
  ];
  return (
    <div className="space-y-5">
      <Panel title={t.rep_title} sub={`${t.rep_sub} ${t.pdf_hint}`} />
      <div className="grid gap-5 md:grid-cols-2">
        {items.map(([k, ty, I, run]) => (
          <article key={k} className="group flex items-center gap-5 rounded-lg border border-line bg-surface p-5 transition-colors duration-500 hover:border-ink/30 sm:p-6">
            <div className="relative grid h-[74px] w-[58px] shrink-0 place-items-center border border-line bg-raised">
              <I size={22} strokeWidth={1.4} className="text-muted" />
              <span className={`absolute -bottom-2 left-1/2 -translate-x-1/2 px-1.5 font-mono text-[10px] font-semibold text-white ${ty === "PDF" ? "bg-waste" : "bg-ok"}`}>{ty}</span>
            </div>
            <div className="min-w-0 flex-1"><h3 className="display text-[20px] leading-snug">{t["rep_" + k]}</h3><p className="mt-1 text-[13px] text-muted">{t["rep_" + k + "_d"]}</p></div>
            <Button onClick={run} aria-label={`${t.rep_make}: ${t["rep_" + k]}`}><FileDown size={15} /><span className="hidden sm:inline">{t.rep_make}</span></Button>
          </article>
        ))}
      </div>
    </div>
  );
}
