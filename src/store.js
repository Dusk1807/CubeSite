// Inhalte des Spiels (Müll-Teile und Würfel-Belegung).
// Standard kommt aus config.js; Änderungen aus dem Motiv-Editor werden im Browser gespeichert.
import { TONNEN, MUELL, WUERFEL } from './config.js';
import { MUELL_I18N, TONNEN_I18N } from './i18n.js';

const KEY = 'muellwuerfel-daten';
const clone = (o) => JSON.parse(JSON.stringify(o));

export const data = { tonnen: TONNEN, muell: clone(MUELL), wuerfel: clone(WUERFEL) };
try {
  const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (saved && saved.muell && Array.isArray(saved.wuerfel) && saved.wuerfel.length === 9) {
    data.muell = saved.muell;
    data.wuerfel = saved.wuerfel;
  }
} catch { /* Standard benutzen */ }

export const isCustomized = () => { try { return !!localStorage.getItem(KEY); } catch { return false; } };

// gibt true zurück, wenn gespeichert werden konnte
export function setData(next) {
  data.muell = clone(next.muell);
  data.wuerfel = clone(next.wuerfel);
  try { localStorage.setItem(KEY, JSON.stringify({ muell: data.muell, wuerfel: data.wuerfel })); return true; } catch { return false; }
}

export function resetData() {
  data.muell = clone(MUELL);
  data.wuerfel = clone(WUERFEL);
  try { localStorage.removeItem(KEY); } catch { /* egal */ }
}

export const defaults = () => ({ muell: clone(MUELL), wuerfel: clone(WUERFEL) });

// Prüft die Belegung: jeder Würfel braucht genau ein Teil, das zu seiner Tonne passt
export function validate(d = data) {
  return d.wuerfel.map((w) => {
    const fehlt = w.muell.filter((id) => !d.muell[id]);
    const passend = w.muell.filter((id) => d.muell[id]?.tonne === w.tonne).length;
    const doppelt = new Set(w.muell).size !== w.muell.length;
    const msgs = [];
    if (fehlt.length) msgs.push('unbekanntes Teil');
    if (passend === 0) msgs.push('kein passendes Teil');
    if (passend > 1) msgs.push(`${passend} passende Teile`);
    if (doppelt) msgs.push('Teil doppelt');
    return msgs;
  });
}

// ---------- Sprache ----------
let lang = 'de';
export const setLang = (l) => { lang = l; };
export const getLang = () => lang;

const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
export const fmt = fill;

export function binName(id, l = lang) {
  return (l !== 'de' && TONNEN_I18N[l]?.[id]) || TONNEN[id]?.name || id;
}

// Übersetzung nur nutzen, solange der deutsche Text noch dem Standard entspricht
export function itemName(id, l = lang) {
  const it = data.muell[id];
  if (!it) return id;
  const tr = MUELL_I18N[l]?.[id];
  if (l !== 'de' && tr && MUELL[id] && MUELL[id].name === it.name) return tr[0];
  return it.name;
}

export function itemExplain(id, l = lang) {
  const it = data.muell[id];
  if (!it) return '';
  const tr = MUELL_I18N[l]?.[id];
  if (l !== 'de' && tr && MUELL[id] && MUELL[id].erklaerung === it.erklaerung) return tr[1];
  return it.erklaerung || '';
}
