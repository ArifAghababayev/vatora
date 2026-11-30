import { useRef, useState } from "react";
import { Upload, RotateCw, Sparkles } from "lucide-react";
import { useApp } from "../store.jsx";
import { IO } from "../core/io.js";
import { Button, Panel, go } from "../ui.jsx";

export function QualityGrid() {
  const { t, fmt, R } = useApp();
  const q = R.quality;
  const cells = [[t.q_rows, fmt.nf(q.n)], [t.q_period, `${fmt.dfmt(R.period.from)} – ${fmt.dfmt(R.period.to)}`], [t.q_work, fmt.nf(q.workDays)], [t.q_nonwork, fmt.nf(q.nonWorkDays)],
    [t.q_acc, "±" + fmt.pct(q.mape)], [t.q_bal, R.hasT ? `${R.TC}° ${t.q_cool} · ${R.TH}° ${t.q_heat}` : "—"], [t.q_excl, fmt.nf(q.excludedDays)], [t.q_time, fmt.nf(q.ms) + " ms"]];
  return (
    <div className="grid overflow-hidden rounded-lg border border-line bg-surface sm:grid-cols-2 xl:grid-cols-4">
      {cells.map(([a, b], i) => (
        <div key={i} className={`p-5 ${i ? "border-t border-line" : ""} ${i === 1 ? "sm:border-t-0" : ""} ${i % 2 ? "sm:border-l" : ""} ${i < 4 ? "xl:border-t-0" : ""} ${i % 4 ? "xl:border-l" : "xl:border-l-0"}`}>
          <div className="text-[12px] text-muted">{a}</div>
          <div className="num mt-1.5 text-[19px] font-medium leading-snug">{b}</div>
        </div>
      ))}
    </div>
  );
}

export default function Data({ sub }) {
  const { t, fmt, data, ingest, loadDemo } = useApp();
  const [msg, setMsg] = useState("");
  const [over, setOver] = useState(false);
  const [map, setMap] = useState(() => ({ ...data.map }));
  const input = useRef(null);

  if (sub === 2) return <QualityGrid />;

  if (sub === 1) {
    const ts = data.det.ts, keys = ["time", "hour", "kwh", "temp", "occ", "day"];
    return (
      <Panel title={t.col_title} sub={`${t.col_sub} · ${ts.name} · ${fmt.nf(ts.body.length)} ${t.q_rows.toLowerCase()}`} right={<Button onClick={() => { const e = ingest(data.sheets, map, data.srcName); if (e) setMsg(e); }}><RotateCw size={14} />{t.col_recalc}</Button>}>
        <div className="overflow-x-auto thin-scroll">
          <table className="tbl min-w-[620px] text-[13.5px]">
            <tbody>{keys.map((k) => (
              <tr key={k}>
                <td className="w-[220px] font-medium">{t["c_" + k]}</td>
                <td className="w-[260px]"><select className="field !py-2" value={map[k] ?? -1} onChange={(e) => setMap((m) => ({ ...m, [k]: +e.target.value }))} aria-label={t["c_" + k]}>
                  <option value={-1}>{t.col_none}</option>{ts.stats.map((s) => <option key={s.c} value={s.c}>{s.name}</option>)}</select></td>
                <td className="font-mono text-[12px] text-muted">{map[k] >= 0 ? ts.body.slice(0, 3).map((r) => { const v = r[map[k]]; return v instanceof Date ? v.toISOString().slice(0, 16).replace("T", " ") : String(v); }).join(" · ") : ""}</td>
              </tr>))}</tbody>
          </table>
        </div>
        {msg && <p className="mt-3 text-[13px] text-waste" role="alert">{msg}</p>}
      </Panel>
    );
  }

  const handle = async (files) => {
    if (!files?.length) return;
    setMsg(t.up_reading);
    try {
      const all = []; for (const f of files) all.push(...(await IO.readFile(f)));
      const err = ingest(all, null, [...files].map((f) => f.name).join(", "));
      if (err) setMsg(err); else { setMsg(""); go("/app/overview/0"); }
    } catch (e) { setMsg(`${t.up_err} (${e.message})`); }
  };

  return (
    <div className="space-y-5">
      <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); handle(e.dataTransfer.files); }}
        className={`graph-paper relative rounded-lg border-2 border-dashed px-6 py-14 text-center transition-colors duration-500 ${over ? "border-petrol bg-petrol/5" : "border-line bg-surface"}`}>
        <span className={`mx-auto grid h-14 w-14 place-items-center rounded-full border transition-all duration-500 ease-out-expo ${over ? "scale-110 border-petrol bg-petrol text-white" : "border-line bg-raised text-muted"}`}><Upload size={22} strokeWidth={1.5} /></span>
        <h3 className="display mt-5 text-[26px]">{t.up_title}</h3>
        <p className="mx-auto mt-2 max-w-lg text-[14px] text-muted">{t.up_sub}</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Button onClick={() => input.current?.click()}><Upload size={15} />{t.up_pick}</Button>
          <Button variant="ghost" onClick={() => { loadDemo(); setMsg(""); }}><Sparkles size={15} />{t.up_demo}</Button>
          <input ref={input} type="file" multiple accept=".xlsx,.csv,.txt" hidden onChange={(e) => handle(e.target.files)} />
        </div>
        <p className="mt-4 min-h-5 text-[13px] text-muted" role="status">{msg}</p>
      </div>
      <QualityGrid />
    </div>
  );
}
