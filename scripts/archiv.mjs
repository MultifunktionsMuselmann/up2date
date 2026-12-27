// Alte Kurse: für jeden Wert Tageskurse (2 Jahre) und den Verlauf jedes Tages (1 Jahr), damit die App zeigen kann,
// wie es an einem bestimmten Tag war. Schreibt data/tage.json (alle Schlusskurse) und data/archiv/k….json (je Wert).
import fs from 'node:fs/promises';

export const datei = s => 'k' + s.replace(/[^A-Za-z0-9.-]/g, '_') + '.json';   // gleich in index.html
export const r6 = v => v == null ? null : +(+v).toPrecision(7);
const ALIAS = { DXY: 'DX-Y.NYB', CN50: 'XIN9.FGI' };                            // gibt es bei Yahoo unter anderem Namen
const STUNDEN = 3;                                                              // so lange wird der letzte Abruf weiterverwendet

const tagF = {};
export function tagIn(zone, sek) {
  const f = tagF[zone] ??= new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' });
  return f.format(sek * 1e3);
}
// Antwort von Yahoo -> [[Zeit, o, h, l, c], …]
const zeilen = r => { const k = r?.indicators?.quote?.[0] || {}; return (r?.timestamp || []).map((t, i) => [t, k.open?.[i], k.high?.[i], k.low?.[i], k.close?.[i]]).filter(x => x[4] != null); };

export function bauen(tag, fein, grob, jetzt = Date.now() / 1e3) {
  const m = tag.meta, z = m.exchangeTimezoneName || 'Europe/Berlin', zu = m.currentTradingPeriod?.regular?.end;
  const heute = tagIn(z, jetzt), offen = x => x > heute || (x === heute && !(zu && jetzt > zu + 900)); // läuft der Tag noch, zählt er nicht
  const d = {}, v = {};
  for (const [t, o, h, l, c] of zeilen(tag)) { const x = tagIn(z, t); if (!offen(x)) d[x] = [o ?? c, h ?? c, l ?? c, c].map(r6); }
  // Verlauf je Tag: [Beginn, Schritt in Sekunden, "Kurs,Kurs,,Kurs"], die feinen Werte ersetzen die groben
  for (const [r, schritt] of [[grob, 3600], [fein, 900]]) {
    const je = {}; for (const [t, , , , c] of zeilen(r)) { const x = tagIn(z, t); if (!offen(x)) (je[x] ??= []).push([t, c]); }
    for (const x in je) {
      const a = je[x], t0 = a[0][0], w = []; if (a.length < 3) continue;
      for (const [t, c] of a) w[Math.round((t - t0) / schritt)] = r6(c);
      v[x] = [t0, schritt, Array.from(w, y => y ?? '').join(',')];
    }
  }
  return { z, d, v };
}
export function sammeln(alle) { // {Wert: Archiv} -> gemeinsame Liste der Tage und je Wert die Schlusskurse dazu
  const d = [...new Set(Object.values(alle).flatMap(a => Object.keys(a.d)))].sort(), c = {};
  for (const s in alle) c[s] = d.map(x => alle[s].d[x]?.[3] ?? '').join(',');
  return { d, c };
}

async function holen(url, ms = 15000) {
  const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; up2date-newsreader/1.0)' }, signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}
async function yahoo(s, qs) {
  let f; for (const host of ['query1', 'query2']) {
    try { const j = await holen(`https://${host}.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(s)}?${qs}`), r = j.chart?.result?.[0]; if (!r?.timestamp?.length) throw new Error('leer'); return r; } catch (e) { f = e; }
  }
  throw f;
}
async function pool(l, n, fn) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < l.length) await fn(l[i++]); })); }

if (process.argv[1]?.endsWith('archiv.mjs')) {
  const cfg = JSON.parse(await fs.readFile('config.json', 'utf8')), OUT = 'site/data/archiv';
  await fs.mkdir(OUT, { recursive: true });
  const syms = [...new Set([...cfg.markets.map(m => m.s), ...cfg.extraSymbols, ...(cfg.wichtig || []).map(w => w.s), ...Object.keys(ALIAS)])];
  const alt = s => holen(`${cfg.site}/data/${s}?t=${Date.now()}`, 10000).catch(() => null);
  const vor = await alt('tage.json'), jetzt = Date.now(), weiter = vor && jetzt - vor.t < STUNDEN * 36e5 && Object.keys(vor.c || {}).length >= syms.length * .8;
  const alle = {}, fehlt = [], ab = Math.floor(jetzt / 1e3) - 58 * 86400;
  if (weiter) await pool(syms, 16, async s => { const a = await alt('archiv/' + datei(s)); if (a?.d) alle[s] = a; });
  await pool(syms.filter(s => !alle[s] && !(weiter && !vor.c[s])), 6, async s => {
    const y = ALIAS[s] || s;
    try {
      const tag = await yahoo(y, 'interval=1d&range=2y');
      const [fein, grob] = await Promise.all([yahoo(y, `interval=15m&period1=${ab}&period2=${Math.floor(jetzt / 1e3)}`).catch(() => null), yahoo(y, 'interval=1h&range=1y').catch(() => null)]);
      alle[s] = bauen(tag, fein, grob);
    } catch (e) { const a = await alt('archiv/' + datei(s)); if (a?.d) alle[s] = a; else fehlt.push(s + ' ' + String(e.message || e).slice(0, 40)); }
  });
  for (const s in alle) await fs.writeFile(`${OUT}/${datei(s)}`, JSON.stringify(alle[s]));
  const t = JSON.stringify({ t: weiter ? vor.t : jetzt, ...sammeln(alle), fehlt });
  await fs.writeFile('site/data/tage.json', t);
  console.log('Alte Kurse:', Object.keys(alle).length, '/', syms.length, weiter ? '(vom letzten Abruf)' : '', Math.round(t.length / 1e3) + ' kB', 'ohne:', fehlt.join('; ') || '-');
}
