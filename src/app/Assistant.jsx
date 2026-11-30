import { useEffect, useRef, useState } from "react";
import { X, ArrowUp } from "lucide-react";
import { useApp } from "../store.jsx";
import { I18N } from "../core/i18n.js";
import { Logo, capFirst } from "../ui.jsx";

/* Offline assistant: answers from the analysed data with fixed rules, no AI service.
   Same matching rules as the original app; answers are built as React nodes. */
export default function Assistant({ onClose }) {
  const app = useApp();
  const { t } = app;
  const [msgs, setMsgs] = useState(() => [{ who: "b", body: t.chat_hello }]);
  const [q, setQ] = useState("");
  const box = useRef(null);
  useEffect(() => { box.current?.scrollTo({ top: 1e9, behavior: "smooth" }); }, [msgs]);
  useEffect(() => { const k = (e) => e.key === "Escape" && onClose(); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [onClose]);

  const ask = (text) => {
    const v = text.trim(); if (!v) return;
    setMsgs((m) => [...m, { who: "u", body: v }]);
    setTimeout(() => setMsgs((m) => [...m, { who: "b", body: answer(v, app) }]), 260);
    setQ("");
  };

  return (
    <aside className="fixed bottom-20 right-3 z-50 flex max-h-[min(640px,calc(100vh-110px))] w-[min(400px,calc(100vw-24px))] flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-[0_30px_70px_-25px_rgba(20,33,44,.45)] rise sm:right-5" aria-label={t.chat_title}>
      <header className="flex items-center gap-3 bg-petrol px-4 py-3.5 text-white">
        <Logo light size={30} />
        <div className="min-w-0"><div className="text-[14px] font-medium">{t.chat_title}</div><div className="truncate text-[11.5px] text-white/65">{t.offline_badge}</div></div>
        <button onClick={onClose} className="ml-auto grid h-8 w-8 place-items-center rounded-md hover:bg-white/10" aria-label="Close"><X size={16} /></button>
      </header>
      <div ref={box} className="thin-scroll flex-1 space-y-3 overflow-y-auto p-4" role="log" aria-live="polite">
        {msgs.map((m, i) => (
          <div key={i} className={`max-w-[88%] rounded-md px-3.5 py-2.5 text-[13.5px] leading-relaxed fadein ${m.who === "u" ? "ml-auto bg-ink text-paper" : "border border-line bg-raised"}`}>{m.body}</div>
        ))}
      </div>
      <div className="flex gap-1.5 overflow-x-auto border-t border-line px-3 py-2.5 scrollbar-none">
        {t.chat_chips.map((c) => <button key={c} onClick={() => ask(c)} className="shrink-0 rounded-full border border-line px-3 py-1.5 text-[12px] text-muted transition-colors hover:border-ink/40 hover:text-ink">{c}</button>)}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); ask(q); }} className="flex gap-2 border-t border-line p-3">
        <input className="field !py-2" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.chat_ph} aria-label={t.chat_ph} />
        <button className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-petrol text-white hover:bg-petrol-2" aria-label="Send"><ArrowUp size={16} /></button>
      </form>
    </aside>
  );
}

function answer(q, app) {
  const { t, fmt, R, cfg } = app;
  const norm = (x) => x.toLocaleLowerCase("tr").normalize("NFD").replace(/[̇]/g, "");
  const s = norm(q), F = R.findings;
  const allMonths = ["az", "en", "ru"].flatMap((l) => I18N[l].monthsFull.map((m, i) => [norm(m).slice(0, Math.min(l === "az" ? 4 : 3, m.length)), i]));
  const mi = allMonths.find(([p]) => new RegExp("(^|[^a-zа-яəğıöşüç])" + p).test(s));
  const line = (f, k) => (
    <div key={k} className={k ? "mt-3" : ""}>
      <b>{f.id} · {t.T[f.type].t}</b><br />
      {f.kind === "nonwork" ? `${f.days} ${t.nonwork_days}` : `${fmt.dfmt(f.start)} – ${fmt.dfmt(f.end)}`} · {fmt.kwh(f.excess)} · <b>{fmt.azn(f.excess * cfg.tariff)}</b><br />
      <span className="text-muted">{t.T[f.type].c(f)}</span>
    </div>
  );
  if (/böyük|biggest|largest|круп|больш|top|ən çox/.test(s)) return line(F[0], 0);
  if (/həftə|weekend|выходн|qeyri-iş|non-work|bayram|holiday|праздн/.test(s)) { const f = F.find((x) => x.kind === "nonwork"); return f ? <>{line(f, 0)}<div className="mt-2">{t.T.nonwork.a}</div></> : "—"; }
  if (mi) {
    const m = R.months[mi[1]];
    const fs = F.filter((f) => f.kind === "work" && +f.start.slice(5, 7) - 1 <= mi[1] && +f.end.slice(5, 7) - 1 >= mi[1]);
    return <><b>{capFirst(t.monthsFull[mi[1]], app.lang)}</b>: {t.actual} {fmt.kwh(m.kwh)}, {t.expected.split(" (")[0]} {fmt.kwh(m.exp)}, {t.waste} <b>{fmt.kwh(m.waste)}</b> ({fmt.azn(m.waste * cfg.tariff)}).{fs.map((f, k) => line(f, k + 1))}</>;
  }
  if (/manat|azn|pul|money|cost|lost|itir|сколько|денег|стоим|потер/.test(s)) return <>{t.k_waste}: <b>{fmt.kwh(R.waste)}</b> = <b>{fmt.azn(R.waste * cfg.tariff)}</b> ({fmt.pct(R.waste / R.total)} {t.of_total}).<br />{t.avoided}: {fmt.azn(R.avoid * cfg.tariff)}.</>;
  if (/nə et|tövsiy|what should|recommend|do\b|что дел|совет|рекомен/.test(s)) return <ol className="list-decimal space-y-1 pl-4">{F.slice(0, 4).map((f) => <li key={f.id}><b>{t.T[f.type].o}</b>: {t.T[f.type].a} <span className="text-muted">({fmt.azn(f.excess * cfg.tariff)})</span></li>)}</ol>;
  if (/qənaət|saving|эконом/.test(s)) return <>{t.avoided}: <b>{fmt.kwh(R.avoid)}</b> · <b>{fmt.azn(R.avoid * cfg.tariff)}</b> / {t.per_year}.</>;
  return t.chat_hello;
}
