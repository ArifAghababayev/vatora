import { useEffect, useState } from "react";
import { Usb, LogOut, Check } from "lucide-react";
import { useApp, LS, hashPw, lightState } from "../store.jsx";
import { Button, Panel, go } from "../ui.jsx";

/* Optional physical traffic light (ESP32 over Web Serial): sends G / Y / R on every state change. */
let serialWriter = null;

function Row ({ label, children, hint }){
  return (
    <div className="grid gap-2 border-t border-line-soft py-4 first:border-t-0 sm:grid-cols-[300px_minmax(0,1fr)] sm:items-center sm:gap-6">
      <div className="text-[13.5px] font-medium">{label}{hint && <div className="mt-0.5 text-[12px] font-normal text-muted">{hint}</div>}</div><div>{children}</div>
    </div>
  );
}

export default function Settings() {
  const { t, lang, setLang, cfg, setCfg, signOut, R, isOpen } = useApp();
  const [np, setNp] = useState(""), [np2, setNp2] = useState(""), [pm, setPm] = useState("");
  const [esp, setEsp] = useState(!!serialWriter);
  const st = lightState(R, isOpen);
  useEffect(() => { if (serialWriter) try { serialWriter.write(new TextEncoder().encode({ g: "G", y: "Y", r: "R" }[st] + "\n")); } catch { /* port closed */ } }, [st, esp]);

  const num = (k, step) => <input className="field num max-w-[220px]" type="number" step={step} defaultValue={cfg[k]} onBlur={(e) => +e.target.value !== cfg[k] && setCfg({ [k]: +e.target.value })} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />;
  const changePw = async () => {
    const a = LS.get("account", null); if (!a) return;
    if (np.length < 6) return setPm(t.reg_err_len);
    if (np !== np2) return setPm(t.reg_err_match);
    a.h = await hashPw(a.u, np); LS.set("account", a); setPm("✓ " + t.set_pass_ok); setNp(""); setNp2("");
  };
  const connect = async () => {
    if (!("serial" in navigator)) return alert(t.set_esp_no);
    try { const port = await navigator.serial.requestPort(); await port.open({ baudRate: 115200 }); serialWriter = port.writable.getWriter(); setEsp(true); } catch { /* user cancelled */ }
  };
  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
      <Panel>
        <Row label={t.set_lang}><select className="field max-w-[220px]" value={lang} onChange={(e) => setLang(e.target.value)}>{[["az", "Azərbaycanca"], ["en", "English"], ["ru", "Русский"]].map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Row>
        <Row label={t.set_building}><input className="field max-w-[360px]" defaultValue={cfg.building} onBlur={(e) => e.target.value !== cfg.building && setCfg({ building: e.target.value })} /></Row>
        <Row label={t.set_tariff}>{num("tariff", 0.001)}</Row>
        <Row label={t.set_co2}>{num("co2", 0.01)}</Row>
        <Row label={t.set_cop}>{num("cop", 0.1)}</Row>
        <Row label={t.set_boiler}>{num("boilerEff", 0.01)}</Row>
      </Panel>
      <div className="space-y-5">
        <Panel title={t.set_esp} sub={t.set_esp_d}>
          <Button variant={esp ? "primary" : "ghost"} onClick={connect}>{esp ? <Check size={15} /> : <Usb size={15} />}{esp ? t.set_esp_ok : t.set_esp_btn}</Button>
        </Panel>
        <Panel title={t.set_pass}>
          <div className="space-y-3">
            <input className="field" type="password" placeholder={t.pass} value={np} onChange={(e) => setNp(e.target.value)} autoComplete="new-password" aria-label={t.pass} />
            <input className="field" type="password" placeholder={t.pass2} value={np2} onChange={(e) => setNp2(e.target.value)} autoComplete="new-password" aria-label={t.pass2} />
            <div className="flex items-center gap-3"><Button variant="ghost" onClick={changePw}>{t.set_pass}</Button><span className="text-[13px] text-muted" role="status">{pm}</span></div>
          </div>
        </Panel>
        <Button variant="danger" className="w-full" onClick={() => { signOut(); go("/"); }}><LogOut size={15} />{t.set_logout}</Button>
      </div>
    </div>
  );
}
