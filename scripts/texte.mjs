// Schreibt Zusammenfassungen für das Briefing: Ein kleines offenes Sprachmodell läuft dafür auf dem GitHub-Rechner (llama-server, siehe texte.yml).
// Es liest mehrere Redaktionen zu derselben Geschichte und fasst sie in eigenen Worten zusammen. Danach wird geprüft:
// Zahlen, die in keiner Quelle stehen, fallen durch.
// Aufruf: node scripts/texte.mjs pruefen  → schreibt "neu=…" nach GITHUB_OUTPUT (gibt es etwas zu tun?)
//         node scripts/texte.mjs schreiben → fasst zusammen und legt texte.json nach jeder dritten Meldung im Zweig „texte“ ab
// texte.json = { v, t, x: [{ c: 'de'|'en', l: [Links], s: Text, t: Zeit, n: Zahl der Quellen }], ed: { Ausgabe: gezeigte Meldungen } }
import fs from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import '../gleich.js';
import '../briefing.js';
import * as B from './brief.mjs';
const { BRIEF, GLEICH } = globalThis, SITE = JSON.parse(await fs.readFile('config.json', 'utf8')).site;
export const KI = process.env.KI || 'http://127.0.0.1:8080';
const holen = async (u, ms = 15000) => { const r = await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; up2date-newsreader/1.0)' }, signal: AbortSignal.timeout(ms) }); if (!r.ok) throw new Error('HTTP ' + r.status); return r; };
const FREI = /(^|\.)(tagesschau\.de|br\.de|dw\.com|zdfheute\.de|deutschlandfunk\.de|n-tv\.de|bbc\.(com|co\.uk)|aljazeera\.com|npr\.org|france24\.com|cbc\.ca|sueddeutsche\.de|spiegel\.de|faz\.net)$/;
const ENT = { amp: '&', quot: '"', apos: "'", nbsp: ' ', lt: '<', gt: '>', auml: 'ä', ouml: 'ö', uuml: 'ü', Auml: 'Ä', Ouml: 'Ö', Uuml: 'Ü', szlig: 'ß', ndash: '–', mdash: '—', bdquo: '„', ldquo: '“', rdquo: '”', rsquo: '’', lsquo: '‘', hellip: '…', shy: '' };
export const klar = h => h.replace(/<[^>]+>/g, ' ').replace(/&#x?([0-9a-f]+);/gi, (m, c) => { try { return String.fromCodePoint(parseInt(c, m[2] === 'x' ? 16 : 10)); } catch { return ''; } }).replace(/&(\w+);/g, (m, e) => ENT[e] ?? ' ').replace(/\s+/g, ' ').trim();
// Fließtext eines Artikels: nur richtige Absätze
export function absatz(html, max = 1500) {
  const h = html.replace(/<(script|style|nav|footer|aside|figure|form|noscript|header)\b[\s\S]*?<\/\1>/gi, ' '), o = []; let n = 0;
  for (const m of h.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)) { const t = klar(m[1]);
    if (t.length < 70 || /cookie|newsletter|javascript|abonn|datenschutz|copyright|©|einwilligung|externer inhalt|subscribe|sign up|all rights reserved|dieser artikel|diese nachricht wurde|über dieses thema berichtete|mehr zum thema/i.test(t)) continue;
    o.push(t); n += t.length; if (n > max) break; }
  return o.join(' ').slice(0, max).replace(/\s+\S*$/, '');
}
const PROMPT = {
  de: 'Du bist Nachrichtenredakteur. Fasse die Meldungen zu EINER Zusammenfassung auf Deutsch zusammen, in deinen eigenen Worten, einfach und klar, 4 bis 5 Sätze, 60 bis 90 Wörter. Beginne mit dem Neuesten und Wichtigsten: Was ist passiert, wo, wer ist betroffen. Dann der Hintergrund und wie es weitergeht. Benutze ausschließlich Angaben aus den Texten, erfinde nichts dazu und lasse Unsicheres weg oder kennzeichne es. Sind Zahlen verschieden, nimm die neueste und schreibe „nach Angaben“. Nenne keine Zeitungen oder Sender, schreibe keine Überschrift, keine Aufzählung und keine Bewertung. Gib nur die Zusammenfassung aus.',
  en: 'You are a news editor. Merge the reports into ONE summary in English, in your own words, plain and clear, 4 to 5 sentences, 60 to 90 words. Start with the latest and most important fact: what happened, where, who is affected. Then the background and what happens next. Use only information from the texts, invent nothing, and leave out or flag anything uncertain. If numbers differ, use the most recent one and say "according to officials" only if the texts say so. Do not name newspapers or broadcasters, no headline, no list, no opinion. Output only the summary.'
};
export async function stoff(i) { // Texte zu einer Geschichte sammeln
  const l = [{ src: i.src, link: i.link, title: i.title, desc: i.desc }, ...i.q.filter(q => (q.cat === 'en') === (i.cat === 'en'))].slice(0, 6), o = []; let voll = 0;
  for (const m of l) { let t = '';
    if (voll < 3 && FREI.test(new URL(m.link).hostname)) try { t = absatz(await (await holen(m.link)).text(), voll ? 750 : 1300); } catch { }
    if (t.length > 300) voll++; else t = m.desc || '';
    o.push(`Meldung ${o.length + 1}: ${m.title}\n${t}`); }
  return o.join('\n\n').slice(0, 4200);
}
// Zahl aus der Zusammenfassung, die in keiner Quelle steht?
const WORT = { ein: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwölf: 12, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
const zahlen = s => new Set([...(s.match(/\d+(?:[.,]\d+)*/g) || []).map(z => z.replace(/[.,](?=\d{3}\b)/g, '').replace(',', '.')), ...s.toLowerCase().split(/[^a-zäöüß]+/).map(w => WORT[w]).filter(Boolean).map(String)]);
export function mangel(s, quelle, en, titel = '') {
  const w = s.split(/\s+/).length; if (w < 30) return 'zu kurz'; if (w > 150) return 'zu lang';
  if (/[*#]|^\s*[-•]|zusammenfassung|meldung \d|die texte|der artikel|laut (tagesschau|spiegel|bbc)|the article|the texts|report \d/i.test(s)) return 'Form';
  if (en ? !/\b(the|and|of)\b/i.test(s) : !/\b(der|die|und|das)\b/i.test(s)) return 'Sprache';
  const Z = zahlen(quelle); for (const z of (s.match(/\d+(?:[.,]\d+)*/g) || []).map(z => z.replace(/[.,](?=\d{3}\b)/g, '').replace(',', '.'))) if (!Z.has(z)) return 'Zahl ' + z;
  // Nichts abschreiben: höchstens 11 Wörter am Stück wie in einer Quelle
  const n = x => x.toLowerCase().replace(/[^\p{L}\p{N} ]+/gu, ' ').split(/\s+/).filter(Boolean), a = n(s), q = ' ' + n(quelle).join(' ') + ' ';
  for (let k = 0; k + 12 <= a.length; k++) if (q.includes(' ' + a.slice(k, k + 12).join(' ') + ' ')) return 'abgeschrieben';
  if (en) { const Q = quelle.toLowerCase(); for (const m of s.matchAll(/(?<=[a-z,;] )([A-Z][a-z]{3,})/g)) if (!/^(January|February|March|April|June|July|August|September|October|November|December|(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day)$/.test(m[1]) && !Q.includes(m[1].toLowerCase().replace(/(ian|an|s)$/, ''))) return 'Name ' + m[1]; }
  if (titel) { const T = new Set(GLEICH.worte(titel)), S = new Set(GLEICH.worte(s)); if ([...T].filter(w => S.has(w)).length < Math.min(2, T.size)) return 'andere Geschichte'; }
  return '';
}
// Zweiter Blick: dieselbe KI liest ihren Text noch einmal gegen die Quellen
const PRUEF = {
  de: 'Prüfe deine Zusammenfassung jetzt streng, Satz für Satz, gegen die Meldungen oben. Achte besonders auf falsche Zusammenhänge: Wer hat was getan, was ist wo passiert, was war Ursache, was gehört zu einem anderen Ereignis. Streiche oder berichtige alles, was nicht genau so in den Meldungen steht. Verbessere auch Grammatik und holprige Sätze; schreibe einfaches, gutes Deutsch in kurzen Sätzen. Gib nur die fertige Zusammenfassung aus, 50 bis 90 Wörter, ohne Kommentar.',
  en: 'Now check your summary strictly, sentence by sentence, against the reports above. Look especially for wrong connections: who did what, what happened where, what caused what, what belongs to a different event. Remove or correct anything the reports do not say exactly like that. Also fix grammar and clumsy sentences; use plain English and short sentences. Output only the finished summary, 50 to 90 words, no comments.'
};
export async function frage(system, text, temp, mehr = []) {
  const r = await fetch(KI + '/v1/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(240000),
    body: JSON.stringify({ messages: [{ role: 'system', content: system }, { role: 'user', content: text }, ...mehr], temperature: temp, top_p: .9, max_tokens: 260, chat_template_kwargs: { enable_thinking: false } }) });
  if (!r.ok) throw new Error('KI ' + r.status + ' ' + (await r.text()).slice(0, 200)); const j = await r.json();
  return { s: (j.choices[0].message.content || '').replace(/<think>[\s\S]*?<\/think>/g, '').replace(/\s+/g, ' ').trim(), u: j.usage, z: j.timings };
}
export async function fasse(i) {
  const en = i.cat === 'en', q = await stoff(i); let letzte = '';
  for (const t of [.2, .5]) { const P = PROMPT[en ? 'en' : 'de'], a = await frage(P, q, t), m = mangel(a.s, q, en, i.title);
    const b = await frage(P, q, .1, [{ role: 'assistant', content: a.s }, { role: 'user', content: PRUEF[en ? 'en' : 'de'] }]), k = mangel(b.s, q, en, i.title);
    if (!k) return { s: b.s, vor: a.s, q }; if (!m) return { s: a.s, vor: '', q, k }; letzte = k + ' | ' + b.s; }
  return { fehler: letzte, q };
}
let VORRAT = null;
export async function auswahl(mehr = 2, alt = [], cut = 0) {
  if (!VORRAT) { const [b, n] = await Promise.all(['brief.json', 'news.json'].map(async f => (await holen(SITE + '/data/' + f + '?t=' + Date.now())).json()));
    const all = new Map(b.items.map(i => [i.link, i])); for (const i of n.items) if (!all.has(i.link)) all.set(i.link, i); VORRAT = [...all.values()]; }
  cut ||= Math.min(B.cutOf(Date.now(), await B.hours()), Date.now()); const p = BRIEF.waehlen(VORRAT.map(i => ({ ...i })), cut, alt, mehr);
  return { cut, p, l: Object.values(p).flat() };
}

/* ---------- Ablauf auf GitHub ---------- */
const ROH = 'https://raw.githubusercontent.com/' + (process.env.GITHUB_REPOSITORY || 'MultifunktionsMuselmann/up2date') + '/texte/texte.json';
const FASSUNG = 2; // erhöhen, wenn alle Zusammenfassungen neu geschrieben werden sollen
const passtZu = (e, i) => e.c === (i.cat === 'en' ? 'en' : 'de') && (e.l.includes(i.link) || e.l.filter(k => i.l.includes(k)).length > 1); // wie textZu() in index.html
async function plan() {
  let alt = { x: [], ed: {} }; try { const j = await (await holen(ROH + '?t=' + Date.now())).json(); alt = j.v === FASSUNG ? j : { x: [], ed: j.ed || {} }; } catch { }
  const now = Date.now(), ende = B.cutOf(now, await B.hours()), ed = { ...alt.ed }, L = [];
  // Das aktuelle Briefing. Ist sein Zeitfenster vorbei, dazu schon das nächste: So sind morgens um sechs die meisten Texte fertig, auch wenn GitHub später startet.
  for (const [key, cut] of [[ende, Math.min(ende, now)], ...(now > ende ? [[ende + 1, now]] : [])]) {
    const frueher = Object.entries(ed).filter(([k]) => +k < key).flatMap(([, l]) => l), { p } = await auswahl(2, frueher, cut), w = p.wichtig || [], de = p.de || [], en = p.en || [];
    L.push(...w); for (let k = 0; k < Math.max(de.length, en.length); k++) L.push(...[de[k], en[k]].filter(Boolean));
    if (key === ende) ed[key] = [...w.slice(0, 4), ...de.slice(0, 4), ...en.slice(0, 4)].map(i => ({ title: i.title, link: i.link, desc: i.desc, cat: i.cat, t: i.t, c: cut }));
  }
  for (const k of Object.keys(ed).sort((a, b) => b - a).slice(3)) delete ed[k];
  // Neu schreiben, wenn es noch keinen Text gibt oder die Geschichte sich seitdem deutlich weiterentwickelt hat
  const neu = L.filter((i, k) => L.findIndex(m => m.link === i.link) === k).filter(i => { const e = alt.x.find(e => passtZu(e, i)); return !e || i.t > e.t && i.l.filter(k => !e.l.includes(k)).length >= 3; });
  return { alt, neu, ed, L };
}
async function ablegen(o) {
  const d = process.env.RUNNER_TEMP + '/texte'; await fs.rm(d, { recursive: true, force: true }); await fs.mkdir(d, { recursive: true }); await fs.writeFile(d + '/texte.json', JSON.stringify(o));
  const g = (...a) => execFileSync('git', ['-c', 'user.name=github-actions[bot]', '-c', 'user.email=41898282+github-actions[bot]@users.noreply.github.com', ...a], { cwd: d, stdio: 'pipe' });
  g('init', '-q', '-b', 'texte'); g('add', '.'); g('commit', '-qm', 'Zusammenfassungen für das Briefing'); // immer nur ein Stand, keine Geschichte
  g('push', '-qf', `https://x-access-token:${process.env.GH_TOKEN}@github.com/${process.env.GITHUB_REPOSITORY}.git`, 'texte');
}
if (process.argv[2] === 'pruefen') {
  const { neu, L } = await plan(); console.log(L.length + ' Meldungen, neu: ' + neu.length); if (process.env.GITHUB_OUTPUT) await fs.appendFile(process.env.GITHUB_OUTPUT, 'neu=' + neu.length + '\n');
}
if (process.argv[2] === 'schreiben') {
  const { alt, neu, ed } = await plan(), start = Date.now(), jung = e => Date.now() - e.t < 36 * 36e5; let X = alt.x.filter(jung), n = 0, offen = 0, schlecht = [];
  for (const i of neu) { if (Date.now() - start > 15 * 6e4) break;
    try { const a = await fasse(i); if (!a.s) { schlecht.push(i.title.slice(0, 60) + ' → ' + a.fehler.slice(0, 90)); continue; }
      X = [{ c: i.cat === 'en' ? 'en' : 'de', l: [...new Set([i.link, ...i.l])], s: a.s, t: Date.now(), n: Math.max(1, Math.min(6, 1 + i.q.filter(q => (q.cat === 'en') === (i.cat === 'en')).length)) }, ...X.filter(e => !passtZu(e, i))]; n++; offen++;
      if (offen >= 3) { await ablegen({ v: FASSUNG, t: Date.now(), x: X, ed }); offen = 0; }
    } catch (e) { schlecht.push(i.title.slice(0, 60) + ' → ' + String(e.message).replaceAll(process.env.GH_TOKEN || '-', '***').slice(0, 200)); } }
  if (offen || !n) await ablegen({ v: FASSUNG, t: Date.now(), x: X, ed });
  console.log(`::notice title=Zusammenfassungen::${n} neu in ${Math.round((Date.now() - start) / 1e3)} s, ${X.length} gesamt. ${schlecht.length ? 'Ohne Text: ' + schlecht.join(' ;; ') : ''}`);
}
