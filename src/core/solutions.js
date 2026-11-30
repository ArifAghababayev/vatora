/* Prevention measures, plan maths and "where & when" analysis. Logic from the original app,
   rewritten as pure functions (state passed in instead of read from a global). */
import { makeFmt } from "./format.js";
import { SOL } from "./i18n.js";

export const TYPE_COLOR = { chiller: "#3A86C8", ahu: "#6E5BC7", heaters: "#C8432B", clash: "#D99A00", night: "#14212C", nonwork: "#A8436E" };
export const TYPE_ROLES = { chiller: ["cool"], ahu: ["ahu"], heaters: ["heat"], clash: ["cool", "boiler"], night: ["light", "ahu"], nonwork: ["light", "ahu"] };

/* measures catalog: effect per waste type (share of that waste prevented), cost range AZN, weeks, difficulty 1-3 */
export const MEASURES = [
  { id: "M1", eff: { nonwork: 0.85, night: 0.55 }, cost: [300, 800], wk: 1, d: 1, n: { az: "İş təqvimini BMS-ə yükləmək", en: "Load the work calendar into the BMS", ru: "Загрузить рабочий календарь в BMS" }, t: { az: "Həftəsonu, bayram və köçürülmüş günlərdə bina avtomatik gecə rejiminə keçir.", en: "On weekends, holidays and moved days the building switches to night mode automatically.", ru: "В выходные, праздники и перенесённые дни здание автоматически переходит в ночной режим." } },
  { id: "M2", eff: { night: 0.75, nonwork: 0.3 }, cost: [1500, 3500], wk: 3, d: 2, n: { az: "Son çıxışdan sonra gecə rejimi", en: "Night mode after the last badge-out", ru: "Ночной режим после последнего выхода" }, t: { az: "Turniketdə mərtəbənin son işçisi çıxan kimi həmin mərtəbə 15 dəqiqəyə gecə rejiminə keçir.", en: "When the last person on a floor badges out, that floor enters night mode within 15 minutes.", ru: "Когда последний сотрудник этажа выходит по пропуску, этаж за 15 минут уходит в ночной режим." } },
  { id: "M3", eff: { clash: 0.85 }, cost: [200, 600], wk: 1, d: 1, n: { az: "Mövsüm kilidi (BMS)", en: "Season lock (BMS)", ru: "Сезонная блокировка (BMS)" }, t: { az: "Keçid temperatur aralığında isitmə ilə soyutmanın eyni anda işləməsi proqram səviyyəsində bloklanır.", en: "In the transition temperature band, heating and cooling are blocked from running at the same time.", ru: "В переходном диапазоне температур одновременная работа отопления и охлаждения блокируется программно." } },
  { id: "M4", eff: { heaters: 0.7, nonwork: 0.1 }, cost: [900, 1800], wk: 2, d: 1, n: { az: "Turniketə bağlı ağıllı rozetkalar", en: "Badge-linked smart sockets", ru: "Умные розетки, привязанные к пропускам" }, t: { az: "Qızdırıcı yalnız işçi binadadırsa və otaq soyuqdursa işləyir. Yerli Zigbee şəbəkəsi, bulud yoxdur.", en: "A heater runs only if its owner is in the building and the room is cold. Local Zigbee network, no cloud.", ru: "Обогреватель работает, только если сотрудник в здании и в помещении холодно. Локальная Zigbee-сеть, без облака." } },
  { id: "M5", eff: { heaters: 0.9 }, cost: [2500, 6000], wk: 4, d: 2, n: { az: "İsitmə sisteminin balanslaşdırılması", en: "Heating system balancing", ru: "Балансировка системы отопления" }, t: { az: "Kök səbəbi aradan qaldırır: soyuq zonalara kifayət qədər istilik çatır, qızdırıcıya ehtiyac qalmır.", en: "Fixes the root cause: cold zones get enough heat, so heaters are no longer needed.", ru: "Устраняет корневую причину: холодные зоны получают достаточно тепла, обогреватели не нужны." } },
  { id: "M6", eff: { chiller: 0.8, clash: 0.1 }, cost: [1500, 4000], wk: 2, d: 2, n: { az: "Çiller texniki xidməti", en: "Chiller maintenance", ru: "Техобслуживание чиллера" }, t: { az: "Kondensatorların təmizlənməsi, freon səviyyəsi və kompressor rejiminin sazlanması.", en: "Condenser cleaning, refrigerant level and compressor staging adjustment.", ru: "Очистка конденсаторов, проверка хладагента и настройка ступеней компрессора." } },
  { id: "M7", eff: { chiller: 0.45 }, cost: [1200, 2500], wk: 2, d: 2, n: { az: "Çiller alt-sayğacı və COP nəzarəti", en: "Chiller sub-meter and COP tracking", ru: "Подсчётчик чиллера и контроль COP" }, t: { az: "Səmərəlilik düşən kimi görünür; israf həftələrlə yox, günlərlə ölçülür.", en: "Efficiency loss shows up at once, so waste lasts days instead of weeks.", ru: "Падение эффективности видно сразу: потери длятся дни, а не недели." } },
  { id: "M8", eff: { ahu: 0.8 }, cost: [3000, 8000], wk: 5, d: 3, n: { az: "CO₂-yə görə ventilyasiya (DCV)", en: "CO₂ demand-controlled ventilation", ru: "Вентиляция по CO₂ (DCV)" }, t: { az: "AHU sürəti otaqlardakı CO₂ səviyyəsinə görə avtomatik tənzimlənir.", en: "AHU speed follows CO₂ levels in the rooms automatically.", ru: "Скорость AHU автоматически следует уровню CO₂ в помещениях." } },
  { id: "M9", eff: { ahu: 0.5 }, cost: [200, 500], wk: 0.5, d: 1, n: { az: "AHU qrafikinin auditi", en: "AHU schedule audit", ru: "Аудит графика AHU" }, t: { az: "Ventilyasiyanın iş qrafiki və tezlik çeviricisinin ayarları yoxlanıb düzəldilir.", en: "Ventilation schedule and drive settings are checked and corrected.", ru: "Проверка и исправление графика вентиляции и настроек частотника." } },
  { id: "M10", eff: "avoidable", cost: [0, 0], wk: 0.2, d: 1, n: { az: "Vatora gündəlik xəbərdarlığı", en: "Vatora daily alerts", ru: "Ежедневные оповещения Vatora" }, t: { az: "Hər israf 2–4 iş günü içində tutulur və qəbz sahibinə gedir. İsrafı yox, onun müddətini kəsir.", en: "Every waste is caught within 2–4 work days and its receipt goes to the owner. Cuts the duration, not the cause.", ru: "Каждая потеря ловится за 2–4 рабочих дня, квитанция уходит ответственному. Сокращает длительность, а не причину." } },
  { id: "M11", eff: { nonwork: 0.45, night: 0.35, ahu: 0.2, heaters: 0.15 }, cost: [6000, 15000], wk: 8, d: 3, n: { az: "Zona üzrə adam sayına görə idarə (open space)", en: "Occupancy-based zone control (open space)", ru: "Управление зонами по присутствию (open space)" }, t: { az: "Hər zonada anonim adam sayğacı; boş zona 15 dəqiqədən sonra qənaət rejiminə keçir.", en: "Anonymous people counters per zone; an empty zone goes to eco after 15 minutes.", ru: "Анонимные счётчики людей по зонам; пустая зона через 15 минут уходит в эко-режим." } },
  { id: "M12", eff: { nonwork: 0.35 }, cost: [0, 0], wk: 1, d: 1, n: { az: "Növbətçiləri bir zonaya toplamaq", en: "Consolidate duty staff in one zone", ru: "Собрать дежурных в одной зоне" }, t: { az: "Təşkilati qərar: qeyri-iş günü növbətçilər bir mərtəbədə oturur, qalan mərtəbələr dərin qənaət rejimində olur.", en: "An organisational rule: on non-work days duty staff sit on one floor, the rest go into deep eco.", ru: "Организационное решение: в нерабочие дни дежурные сидят на одном этаже, остальные — в глубоком эко-режиме." } },
];

export const costOf = (m, costs = {}) => { const c = costs[m.id]; return c != null ? c : (m.cost[0] + m.cost[1]) / 2; };
export const effFor = (m, f) => (m.eff === "avoidable" ? f.avoidable / Math.max(1, f.excess) : m.eff[f.type] || 0);
export const mSave = (m, fs) => fs.reduce((a, f) => a + f.excess * effFor(m, f), 0);

/* effects on the same waste compound: 1 − (1−e1)(1−e2)… */
export function planResult(ids, R, cfg, costs) {
  const sel = MEASURES.filter((m) => ids.includes(m.id));
  let kwh = 0;
  for (const f of R.findings) { let keep = 1; for (const m of sel) keep *= 1 - effFor(m, f); kwh += f.excess * (1 - keep); }
  const cost = sel.reduce((a, m) => a + costOf(m, costs), 0);
  return { kwh, azn: kwh * cfg.tariff, cost, pb: kwh > 0 ? cost / (kwh * cfg.tariff) : Infinity, n: sel.length };
}

export const pbText = (y, lang) => {
  const s = SOL[lang], { nf } = makeFmt(lang);
  if (!isFinite(y)) return s.none; if (y < 0.05) return s.immediate; if (y < 1) return nf(y * 12, 0) + " " + s.mo; return nf(y, 1) + " " + s.yr;
};

export function whereWhen(f, R) {
  const days = R.days.filter((d) => (f.kind === "nonwork" ? !d.work : d.work) && d.day >= f.start && d.day <= f.end);
  const prof = Array(24).fill(0), cnt = Array(24).fill(0), wd = Array(7).fill(0);
  for (const d of days) { for (const r of d.rows) { prof[r.h] += r.res; cnt[r.h]++; } if (d.res > 0) wd[d.wd] += d.res; }
  for (let h = 0; h < 24; h++) prof[h] /= cnt[h] || 1;
  const mx = Math.max(...prof); const hrs = prof.map((v, h) => (v > mx * 0.5 ? h : -1)).filter((h) => h >= 0);
  const worst = days.reduce((a, d) => (d.res > (a ? a.res : -Infinity) ? d : a), null);
  const temps = days.map((d) => d.tMean);
  return { days, prof, hrs, wd, peakH: prof.indexOf(mx), tMin: Math.min(...temps), tMax: Math.max(...temps), perDay: f.excess / Math.max(1, days.filter((d) => d.res > 0).length), worst };
}
export const hrRange = (hrs) => { if (!hrs.length) return "—"; const segs = []; let a = hrs[0], p = hrs[0]; for (const h of hrs.slice(1)) { if (h === p + 1) p = h; else { segs.push([a, p]); a = p = h; } } segs.push([a, p]); return segs.map(([x, y]) => `${String(x).padStart(2, "0")}:00–${String(y + 1).padStart(2, "0")}:00`).join(", "); };
export const WD = { az: ["B", "B.e", "Ç.a", "Ç", "C.a", "C", "Ş"], en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], ru: ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"] };
export const FLOORS_FOR = { chiller: [4], ahu: [3, 4], heaters: [1, 2], clash: [0, 1, 2, 3, 4], night: [0, 1, 2, 3, 4], nonwork: [1, 2, 3, 4] };
