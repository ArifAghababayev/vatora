import { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useApp, LS, hashPw, analyseDemo } from "../store.jsx";
import { Logo, LangSwitch, Button, Kicker, go } from "../ui.jsx";
import { Building } from "../charts.jsx";

export default function Login() {
  const { t, signIn } = useApp();
  const acc = LS.get("account", null);
  const [u, setU] = useState(acc ? acc.u : "");
  const [p, setP] = useState("");
  const [p2, setP2] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault(); setErr("");
    const name = u.trim();
    if (!name) return setErr(t.reg_err_user);
    setBusy(true);
    try {
      if (!acc) {
        if (p.length < 6) return setErr(t.reg_err_len);
        if (p !== p2) return setErr(t.reg_err_match);
        LS.set("account", { u: name, h: await hashPw(name, p) });
      } else if (name.toLowerCase() !== acc.u.toLowerCase() || (await hashPw(name, p)) !== acc.h) return setErr(t.login_err);
      signIn(name); go("/app/overview/0");
    } catch (x) { setErr(String(x?.message || x)); } finally { setBusy(false); }
  };
  const demo = () => { signIn("demo"); go("/app/overview/0"); };

  return (
    <div className="grain grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-petrol p-12 text-white lg:flex lg:flex-col">
        <div className="graph-paper-dark pointer-events-none absolute inset-0" style={{ maskImage: "radial-gradient(70% 70% at 60% 60%, #000 30%, transparent 85%)" }} />
        <a href="#/" className="relative flex items-center gap-3"><Logo light size={40} /><span className="display text-[26px]">Vatora</span></a>
        <div className="relative mt-auto max-w-md">
          <Kicker className="!text-white/60">{t.tagline}</Kicker>
          <p className="display mt-5 text-[40px] leading-[1.08]">{t.login_sub}</p>
        </div>
        <div className="pointer-events-none absolute -bottom-6 -right-10 w-[58%] max-w-[520px] opacity-95">
          <Building dark states={["lit", ["lit", "dim", "lit", "lit"], ["dim", "lit", "waste", "lit"], ["lit", "lit", "dim", "lit"], "dim", ["eco", "dim"]]} />
        </div>
      </aside>

      <main className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center gap-3">
          <a href="#/" className="inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-ink"><ArrowLeft size={14} />Vatora</a>
          <LangSwitch className="ml-auto" />
        </div>
        <div className="mx-auto my-auto w-full max-w-[400px] py-10">
          <h1 className="display text-[40px] leading-tight">{acc ? t.login_title : t.reg_title}</h1>
          <p className="mt-2 text-muted">{acc ? t.tagline : t.reg_sub}</p>
          <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
            <label className="block"><span className="mb-1.5 block text-[12.5px] font-medium text-muted">{t.user}</span>
              <input className="field" value={u} onChange={(e) => setU(e.target.value)} autoComplete="username" /></label>
            <label className="block"><span className="mb-1.5 block text-[12.5px] font-medium text-muted">{t.pass}</span>
              <input className="field" type="password" value={p} onChange={(e) => setP(e.target.value)} autoComplete={acc ? "current-password" : "new-password"} /></label>
            {!acc && <label className="block"><span className="mb-1.5 block text-[12.5px] font-medium text-muted">{t.pass2}</span>
              <input className="field" type="password" value={p2} onChange={(e) => setP2(e.target.value)} autoComplete="new-password" /></label>}
            <div className="min-h-5 text-[13px] text-waste" role="alert">{err}</div>
            <Button type="submit" size="lg" className="w-full" disabled={busy}>{acc ? t.enter : t.reg_btn}<ArrowRight size={16} /></Button>
          </form>
          <Button variant="ghost" size="lg" className="mt-3 w-full" onClick={demo} onMouseEnter={() => setTimeout(analyseDemo, 0)}>{t.demo_enter}</Button>
          <p className="mt-6 text-[12.5px] text-muted">{t.login_hint}</p>
          <div className="mt-5 inline-flex items-center gap-2 rounded-md border border-line bg-surface px-3 py-1.5 text-[12px] text-muted"><span className="h-2 w-2 rounded-full bg-ok" />{t.offline_badge}</div>
        </div>
      </main>
    </div>
  );
}
