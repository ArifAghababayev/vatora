/* Shared interface primitives. */
import { useEffect, useLayoutEffect, useRef, useState, useCallback } from "react";
import { Snowflake, Fan, Flame, ArrowLeftRight, Moon, X } from "lucide-react";
import { LOGO } from "./core/brand.js";
import { useApp } from "./store.jsx";

/* ── routing: hash based, works on GitHub Pages and file:// ── */
export function useRoute() {
  const read = () => (location.hash.replace(/^#/, "") || "/").split("?")[0];
  const [path, setPath] = useState(read);
  useEffect(() => { const on = () => setPath(read()); addEventListener("hashchange", on); return () => removeEventListener("hashchange", on); }, []);
  const go = useCallback((p) => { if (read() !== p) location.hash = p; }, []);
  return [path, go];
}
export const go = (p) => { location.hash = p; };

/* ── measure an element ── */
export function useSize(ref) {
  const [s, set] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => set({ w: Math.round(e.contentRect.width), h: Math.round(e.contentRect.height) }));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [ref]);
  return s;
}

/* ── staggered reveal on scroll ── */
export function Reveal({ as: Tag = "div", delay = 0, className = "", children, ...rest }) {
  const ref = useRef(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    io.observe(el); return () => io.disconnect();
  }, []);
  return <Tag ref={ref} className={`reveal ${on ? "in" : ""} ${className}`} style={{ transitionDelay: `${delay}ms` }} {...rest}>{children}</Tag>;
}

/* ── counts up once visible ── */
export function CountUp({ value, format, duration = 1400 }) {
  const ref = useRef(null);
  const [v, setV] = useState(0);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    let raf, started = false;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || started) return; started = true;
      if (reduce) { setV(value); return; }
      const t0 = performance.now();
      const step = (t) => { const k = Math.min(1, (t - t0) / duration); setV(value * (1 - Math.pow(1 - k, 4))); if (k < 1) raf = requestAnimationFrame(step); };
      raf = requestAnimationFrame(step);
    }, { threshold: 0.3 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [value, duration]);
  return <span ref={ref} className="num">{format(v)}</span>;
}

export function Logo({ light, size = 32, className = "" }) {
  return <span className={`inline-block shrink-0 ${className}`} style={{ width: size, height: size }} aria-hidden dangerouslySetInnerHTML={{ __html: LOGO(light).replace('class="logo"', 'width="100%" height="100%"') }} />;
}

export function Kicker({ children, className = "" }) { return <div className={`kicker ${className}`}>{children}</div>; }

/* ── buttons ── */
const BTN = {
  primary: "bg-petrol text-white hover:bg-petrol-2",
  volt: "bg-volt text-ink hover:bg-volt-soft",
  ghost: "border border-line bg-transparent hover:bg-raised hover:border-ink/30",
  quiet: "bg-transparent hover:bg-ink/5",
  danger: "border border-waste/40 text-waste hover:bg-waste-tint/50",
};
export function Button({ variant = "primary", size = "md", className = "", magnetic = false, children, ...rest }) {
  const ref = useRef(null);
  const onMove = (e) => {
    if (!magnetic || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    ref.current.style.transform = `translate(${((e.clientX - r.left) / r.width - 0.5) * 6}px, ${((e.clientY - r.top) / r.height - 0.5) * 6}px)`;
  };
  const onLeave = () => { if (ref.current) ref.current.style.transform = ""; };
  const sz = size === "sm" ? "h-8 px-3 text-[13px] gap-1.5" : size === "lg" ? "h-13 px-6 text-[15px] gap-2.5" : "h-10 px-4 text-sm gap-2";
  return (
    <button ref={ref} onMouseMove={onMove} onMouseLeave={onLeave}
      className={`${/(^|\s)hidden(\s|$)/.test(className) ? "" : "inline-flex"} items-center justify-center rounded-md font-medium whitespace-nowrap transition-[background,border-color,transform,color] duration-500 ease-out-expo active:scale-[.98] disabled:opacity-40 disabled:pointer-events-none ${BTN[variant]} ${sz} ${className}`} {...rest}>
      {children}
    </button>
  );
}

/* ── language switch ── */
export function LangSwitch({ dark = false, className = "" }) {
  const { lang, setLang } = useApp();
  return (
    <div role="group" aria-label="Language" className={`${/(^|\s)hidden(\s|$)/.test(className) ? "" : "inline-flex"} items-center rounded-md p-0.5 text-[12px] font-mono ${dark ? "bg-white/8 border border-white/15" : "border border-line bg-surface"} ${className}`}>
      {["az", "en", "ru"].map((l) => (
        <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l}
          className={`h-7 min-w-9 rounded px-2 uppercase tracking-wider transition-colors duration-300 ${lang === l ? (dark ? "bg-volt text-ink" : "bg-ink text-paper") : dark ? "text-white/70 hover:text-white" : "text-muted hover:text-ink"}`}>{l}</button>
      ))}
    </div>
  );
}

/* ── underline tabs with sliding indicator ── */
export function Tabs({ items, value, onChange, className = "" }) {
  const wrap = useRef(null);
  const [bar, setBar] = useState({ x: 0, w: 0 });
  useLayoutEffect(() => {
    const el = wrap.current?.querySelector(`[data-i="${value}"]`);
    if (el) setBar({ x: el.offsetLeft, w: el.offsetWidth });
  }, [value, items]);
  return (
    <div ref={wrap} role="tablist" className={`relative flex gap-6 overflow-x-auto scrollbar-none border-b border-line ${className}`}>
      {items.map((it, i) => (
        <button key={i} data-i={i} role="tab" aria-selected={value === i} onClick={() => onChange(i)}
          className={`relative shrink-0 pb-3 pt-1 text-[14px] transition-colors duration-300 ${value === i ? "text-ink font-medium" : "text-muted hover:text-ink"}`}>{it}</button>
      ))}
      <span className="absolute bottom-[-1px] h-[2px] bg-ink transition-all duration-500 ease-out-expo" style={{ left: bar.x, width: bar.w }} />
    </div>
  );
}

/* ── compact segmented control ── */
export function Seg({ items, value, onChange, className = "" }) {
  return (
    <div className={`inline-flex rounded-md border border-line bg-surface p-0.5 ${className}`}>
      {items.map(([k, label]) => (
        <button key={k} onClick={() => onChange(k)} aria-pressed={value === k}
          className={`h-7 rounded px-2.5 text-[12.5px] whitespace-nowrap transition-colors duration-300 ${value === k ? "bg-ink text-paper" : "text-muted hover:text-ink"}`}>{label}</button>
      ))}
    </div>
  );
}

/* ── waste type icon ── */
const TYPE_ICON = { chiller: Snowflake, ahu: Fan, heaters: Flame, clash: ArrowLeftRight, nonwork: Moon, night: Moon };
export function TypeIcon({ type, size = 18, className = "" }) { const I = TYPE_ICON[type] || Moon; return <I size={size} strokeWidth={1.6} className={className} aria-hidden />; }

/* ── traffic light ── */
export function StatusLight({ state, label }) {
  const c = { r: "bg-waste-fill", y: "bg-volt", g: "bg-ok" };
  return (
    <div className="inline-flex items-center gap-2.5 rounded-md border border-line bg-surface px-3 h-9" title={label}>
      <span className="flex gap-1 rounded-full bg-ink px-1.5 py-1">
        {["r", "y", "g"].map((k) => <i key={k} className={`block h-2 w-2 rounded-full transition-all duration-500 ${state === k ? c[k] + " shadow-[0_0_8px_currentColor]" : "bg-white/15"}`} />)}
      </span>
      <span className="text-[13px] font-medium">{label}</span>
    </div>
  );
}

/* ── modal ── */
export function Modal({ open, onClose, title, children, wide = true }) {
  useEffect(() => {
    if (!open) return;
    const k = (e) => e.key === "Escape" && onClose();
    addEventListener("keydown", k); const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { removeEventListener("keydown", k); document.body.style.overflow = prev; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-3 sm:p-8 backdrop-blur-[3px] fadein" onClick={(e) => e.target === e.currentTarget && onClose()} role="dialog" aria-modal="true">
      <div className={`rise w-full ${wide ? "max-w-[1400px]" : "max-w-xl"} max-h-full overflow-auto rounded-lg border border-line bg-surface p-5 sm:p-7`}>
        <div className="mb-4 flex items-center gap-3">
          <h3 className="display text-2xl">{title}</h3>
          <button onClick={onClose} className="ml-auto grid h-9 w-9 place-items-center rounded-md border border-line hover:bg-raised" aria-label="Close"><X size={16} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ── section heading used inside app pages ── */
export function Panel({ title, sub, right, className = "", children, pad = true }) {
  return (
    <section className={`min-w-0 rounded-lg border border-line bg-surface ${pad ? "p-5 sm:p-6" : ""} ${className}`}>
      {(title || right) && (
        <header className="mb-4 flex flex-wrap items-start gap-x-4 gap-y-2">
          <div className="min-w-0">
            {title && <h3 className="display text-[22px] leading-tight">{title}</h3>}
            {sub && <p className="mt-1 max-w-3xl text-[13.5px] text-muted">{sub}</p>}
          </div>
          {right && <div className="ml-auto flex flex-wrap items-center gap-2">{right}</div>}
        </header>
      )}
      {children}
    </section>
  );
}

export function Legend({ items, className = "" }) {
  return (
    <div className={`flex flex-wrap gap-x-5 gap-y-1.5 text-[12.5px] text-muted ${className}`}>
      {items.map(([label, style], i) => (
        <span key={i} className="inline-flex items-center gap-2"><i className="inline-block h-[3px] w-5 rounded-full" style={style} />{label}</span>
      ))}
    </div>
  );
}

/* chart hover tooltip */
export function Tip({ tip }) {
  if (!tip) return null;
  return (
    <div className="pointer-events-none absolute z-10 min-w-44 -translate-x-1/2 -translate-y-[calc(100%+14px)] rounded-md bg-ink px-3 py-2 text-[12px] leading-relaxed text-paper shadow-lg"
      style={{ left: tip.x, top: tip.y }}>
      {tip.content}
    </div>
  );
}

/* Capitalise with the right casing rules (Azerbaijani i → İ) */
export const capFirst = (s, lang) => (s ? s.charAt(0).toLocaleUpperCase(lang === "az" ? "az" : lang) + s.slice(1) : s);
