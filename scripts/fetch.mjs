// Holt alle Nachrichten-Feeds und Kurse und schreibt sie als JSON nach site/data.
// Läuft per GitHub Actions (siehe .github/workflows/update.yml).
import * as B from './brief.mjs';
import { XMLParser } from 'fast-xml-parser';
import fs from 'node:fs/promises';

const cfg = JSON.parse(await fs.readFile('config.json', 'utf8'));
const OUT = 'site/data';
await fs.mkdir(OUT, { recursive: true });
const UA = 'Mozilla/5.0 (compatible; up2date-newsreader/1.0)';

async function get(url, ms = 20000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { headers: { 'user-agent': UA, 'accept-language': 'de,en;q=0.8,sq;q=0.6' }, signal: ctl.signal, redirect: 'follow' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return Buffer.from(await r.arrayBuffer());
  } finally { clearTimeout(t); }
}
function decode(buf) {
  const head = buf.subarray(0, 300).toString('latin1');
  const m = head.match(/encoding=["']([\w-]+)/i);
  try { return new TextDecoder(m ? m[1] : 'utf-8').decode(buf); } catch { return buf.toString('utf8'); }
}
async function pool(list, n, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < list.length) { const x = list[i++]; await fn(x); } }));
}

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…', bdquo: '„', ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’', laquo: '«', raquo: '»', euro: '€', auml: 'ä', ouml: 'ö', uuml: 'ü', Auml: 'Ä', Ouml: 'Ö', Uuml: 'Ü', szlig: 'ß', euml: 'ë', Euml: 'Ë', ccedil: 'ç', Ccedil: 'Ç' };
const unent = s => s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(parseInt(e[1].toLowerCase() === 'x' ? e.slice(2) : e.slice(1), e[1].toLowerCase() === 'x' ? 16 : 10)) : (ENT[e] ?? m));
const strip = h => unent(unent(String(h ?? '')).replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
const val = v => v == null ? '' : typeof v === 'object' ? (Array.isArray(v) ? val(v[0]) : (v['#t'] ?? v['@_href'] ?? '')) : String(v);
const arr = v => v == null ? [] : Array.isArray(v) ? v : [v];
const safeUrl = u => /^https:\/\/[^\s'"`<>]+$/.test(u);

function pic(el) {
  const c = [];
  for (const k of ['media:content', 'media:thumbnail', 'enclosure']) for (const m of [...arr(el[k]), ...arr(el['media:group']?.[k])])
    if (m && typeof m === 'object' && !/^(video|audio)/.test(m['@_type'] || '')) c.push(m['@_url']);
  const h = [val(el['content:encoded']), val(el.description), val(el.content)].map(unent).join(' ').match(/<img[^>]+src=["']([^"']+)/i);
  if (h) c.push(h[1]);
  const u = c.filter(Boolean).map(x => unent(String(x)).replace(/^http:/, 'https:')).find(x => safeUrl(x) && x.length < 500);
  return u || undefined;
}
async function prev(name) { try { return JSON.parse((await get(cfg.site + '/data/' + name + '?t=' + Date.now(), 8000)).toString('utf8')); } catch { return null; } }

const parser = new XMLParser({ ignoreAttributes: false, textNodeName: '#t', processEntities: false, htmlEntities: false, cdataPropName: false });

const EN = /\b(the|of|and|with|for|after|are|was|were|from|to|by|that|it|its|his|her|will|has|have|not|who|new|says|over|against|at|in|on|is|people|killed|up|can|during|wishes|let|us)\b/gi;
const SQ = /[ëç]|(^|\s)(e|i|të|në|me|nga|për|dhe|do|një|se|u|ka|nuk|pas|si|janë|po|ja|kundër|de|drejt|ndaj|mbi)(\s|$)/i;
// Nur Nachrichten: kein Klatsch, keine Werbung, keine Ratgeber, Rätsel und Gewinnspiele, auch wenn eine seriöse Quelle sie führt
const LEICHT_URL = /\/(leute|panorama\/leute|promis?|stars?|people|royals|unterhaltung|entertainment|showbiz|show-?biz|celebrit\w*|lifestyle|life-?style|leben|liebe|stil|style|mode|fashion|beauty|ratgeber|service|besser-leben|shopping|deals|gutschein\w*|angebote|anzeigen?|advertorial|sponsored|promotion|partner|horoskop\w*|raetsel|quiz|spiele|games|gewinnspiel\w*|kreuzwort\w*|reise|travel|auto|kochen|rezepte|food|genuss|tv|fernsehen|podcasts?|videos?|bilder|fotostrecke\w*|multimedia|fun|magazina|horoskopi|argetim|yjet|kuriozitete|roze|opinions?|meinung|kolumnen?|kommentare?|tv-shows|in-eigener-sache|zertifikate)(\/|-\d|$)|\/(werbung|in-eigener-sache|ratgeber)-/i;
const LEICHT = /(\banzeige\b|horoskop|gewinnspiel|kreuzworträtsel|\bquiz\b|\brätsel\b|lottozahlen|gutschein|rabatt|schnäppchen|black friday|dschungelcamp|\bbachelor|bauer sucht frau|let's dance|big brother|germany's next|promi\b|promis\b|so sexy|nackt-|heißes foto|das sind die (besten|schönsten)|die besten .*(angebote|tipps)|live im tv|im free-tv|im live-?stream|tv-programm|tagesschau \d\d:\d\d uhr|tagesschau in 100|podcast\b|webinar|in eigener sache|newsletter|bilder des (tages|jahres)|latest news bulletin|^here.s the latest|br24 retro|in pictures|your pictures|quiz of the|karikatura e dit|übersicht für eilige|nachrichten des tages|news-überblick|testen sie ihr wissen|jahresquiz)/i;
// Rubriken und Schlagwörter, die eine Quelle selbst vergibt
const LEICHT_KAT = /^(lifestyle|horoskopi?|show-?biz\w*|magazina|argëtim|roze|kuriozitete|fun|leute|promis?|unterhaltung|ratgeber|anzeige|werbung|gewinnspiele?)$/i;
const SPORT_URL = /\/(sports?|fussball|football|soccer|nfl|nba|futboll|basketboll)\//i;
const SPORT = /(bundesliga|premier league|champions league|tabellenende|spieltag|elfmeter|dfb|handball|darts|vierschanzen|biathlon|weltcup|grand slam|transfer.*(fc|klub))/i;
// Telegrafi mischt viel Klatsch und Fußball darunter: nur Politik, Land und Leute, Wirtschaft, Welt
const TEL_JA = /(kosov|shqip[eë]ri|serbi|maqedoni|mal i zi|bosnj|evrop|bashkimi evropian|\bbe\b|shba|ukrain|rusi|\biran|izrael|gaza|lindja e mesme|gjermani|zvic|franc|itali|greqi|turqi|kub[eë]|kin[eë]|nato|qeveri|kuvend|parlament|zgjedh|kryemin|presiden|minist|polici|gjykat|prokuror|specialj?a|aksident|tërmet|zjarr|ekonomi|energj|rrym|bank|çmim|lokale|komuna|trump|zelensk|putin|kurti|osmani|rama\b)/i;
const TEL_NEIN = /(premier league|serie a|la liga|bundesliga|champions|ligue 1|futboll|transfer|chelsea|arsenal|milan|napoli|juventus|inter\b|barcelona|real madrid|tottenham|manchester|man utd|man city|liverpool|besiktas|roma\b|dua lipa|rita ora|big brother|vip\b|netflix|hollywood|\baktor|këngëtar|\bmoti\b|flok[eë]|recet|shampo)/i;
function seriös(title, link, feed) {
  let p = ''; try { p = new URL(link).pathname; } catch { }
  return !(LEICHT.test(title) || LEICHT_URL.test(p));
}
function goodTitle(title, feed, link = '', kat = null) {
  if (kat && kat.some(k => LEICHT_KAT.test(k))) return false;
  if (kat && feed.name === 'Telegrafi') { const x = title + ' ' + kat.join(' '); if (!TEL_JA.test(x) || TEL_NEIN.test(x)) return false; }
  if (feed.cat === 'boerse' && SPORT.test(title)) return false;
  if (!seriös(title, link, feed)) return false;
  // Google liefert auch Programm- und Übersichtsseiten: nur richtige Überschriften behalten.
  if (feed.url.includes('news.google.com') && title.split(/\s+/).filter(w => /\p{L}{2,}/u.test(w)).length < 4) return false;
  // Übersichts- und Programmseiten ohne eigene Nachricht
  if (/^(schlagzeilen|newsticker)$|^bayern [1-5]\b|^br24 ?live/i.test(title)) return false;
  if (feed.name === 'münchen.tv' && /^(türchen|münchen heute|das wetter|heimatgschichtn|m94|medien)/i.test(title)) return false;
  // Kosovo und Albanien nur auf Albanisch: englische Ausgaben derselben Seiten weglassen.
  if (feed.cat === 'sq' && ((title.match(EN) || []).length > 1 || (!SQ.test(title) && title.split(/\s+/).length > 4))) return false;
  return true;
}
function parseFeed(xml, feed) {
  const d = parser.parse(xml);
  const raw = [...arr(d?.rss?.channel?.item), ...arr(d?.['rdf:RDF']?.item), ...arr(d?.feed?.entry)];
  const out = [];
  for (const el of raw.slice(0, 40)) {
    let title = strip(val(el.title));
    let link = '';
    const L = arr(el.link).map(l => typeof l === 'object' ? [String(l['@_href'] || l['#t'] || '').trim(), l['@_rel'] ?? 'alternate', l['@_type'] || ''] : [String(l).trim(), 'alternate', '']).filter(l => l[0] && !/^image/.test(l[2]) && !/\.(jpe?g|png|webp|gif)(\?|$)/i.test(l[0]));
    link = (L.find(l => l[1] === 'alternate') || L[0] || [''])[0];
    const kat = arr(el.category).map(c => strip(typeof c === 'object' ? (c['#t'] ?? c['@_term'] ?? c['@_label']) : c)).filter(Boolean), platz = raw.indexOf(el);
    link = link.replace(/^http:\/\//, 'https://');
    if (!title || !safeUrl(link)) continue;
    let src = feed.name;
    if (feed.url.includes('news.google.com')) {
      const s = strip(val(el.source));
      const m = title.match(/^(.*) - ([^-]+)$/);
      if (m) { title = m[1]; src = s || m[2].trim(); } else if (s) src = s;
    }
    const t = Date.parse(val(el.pubDate) || val(el['dc:date']) || val(el.published) || val(el.updated)) || Date.now();
    let desc = feed.url.includes('news.google.com') ? '' : strip(val(el.description) || val(el.summary) || val(el['content:encoded']) || val(el.content));
    if (desc.length > 400) desc = desc.slice(0, 400).replace(/\s+\S*$/, '') + ' …';
    // Sport nur, wenn er auf einer Startseite steht, also eine große Nachricht ist
    if (feed.cat !== 'region' && SPORT_URL.test(link) && !(feed.top && platz < 12)) { globalThis.WEG?.push([feed.name, title, link]); continue; }
    if (!goodTitle(title, feed, link, kat)) { globalThis.WEG?.push([feed.name, title, link]); continue; }
    // BR24 mischt Bayern mit Welt und Sport: nur Bayern-Meldungen gehören zur Region.
    let cat = feed.cat, r = feed.r;
    if (feed.name === 'BR24' && !/br\.de\/nachrichten\/bayern\//.test(link)) { if (/\/(sport|netzwelt|kultur)\//.test(link)) continue; cat = 'de'; r = undefined; }
    if (feed.name === 'WirtschaftsWoche' && /wiwo\.de\/politik\/(ausland|deutschland)\//.test(link)) cat = 'de';
    // top: Platz auf der Startseite der Redaktion. Was dort oben steht, hält die Redaktion für wichtig.
    out.push({ title, link, src, t: Math.min(t, Date.now()), desc, cat, r, img: pic(el), k: feed.name === 'Telegrafi' ? 1 : undefined, top: feed.top && platz < 12 ? platz : undefined });
  }
  return out;
}

// ---------- Nachrichten ----------
const status = {}, seen = new Map(), geholt = {};
await pool(cfg.feeds, 8, async f => {
  try {
    const list = parseFeed(decode(await get(f.url)), f);
    status[f.id] = { ok: true, n: list.length };
    geholt[f.id] = list;
  } catch (e) { status[f.id] = { ok: false, msg: String(e.message || e).slice(0, 80) }; }
});
const now = Date.now();
// Feste Reihenfolge: erst die Rubriken, dann die Startseiten. Steht eine Meldung in beiden, bleibt ihre Rubrik und der Platz kommt dazu.
for (const f of [...cfg.feeds].sort((a, b) => (a.top ? 1 : 0) - (b.top ? 1 : 0))) for (const it of geholt[f.id] || []) {
  const o = seen.get(it.link);
  if (!o) seen.set(it.link, it); else if (it.top != null) o.top = Math.min(o.top ?? 99, it.top);
}
// Meldungen sammeln: Manche Quellen führen nur die letzten ein bis zwei Stunden, GitHub ruft aber oft seltener ab.
for (const it of (await prev('news.json'))?.items || []) {
  const f = cfg.feeds.find(x => x.name === it.src) || (/news\.google/.test(it.link) && cfg.feeds.find(x => x.url.includes('news.google') && x.r === it.r && it.src.toLowerCase().includes(x.name.toLowerCase().split(' ')[0])));
  if (!f || !goodTitle(it.title, f, it.link) || (it.cat !== 'region' && it.top == null && SPORT_URL.test(it.link)) || /\.(jpe?g|png|webp)(\?|$)/i.test(it.link)) continue;
  if (it.src === 'Telegrafi' && !it.k) continue; // vor der Umstellung gesammelt, Schlagwörter unbekannt
  delete it.top; if (it.cat === 'welt') it.cat = 'de';
  const o = seen.get(it.link);
  if (!o) seen.set(it.link, it);
  else if (it.src === 'Deutschlandfunk') o.t = Math.min(o.t, it.t); // Feed ohne echte Uhrzeit
}
let items = [...seen.values()].filter(i => now - i.t < 2 * 864e5).sort((a, b) => b.t - a.t);
// Gleiche Überschrift bei Schwesterportalen nur einmal zeigen (Reihenfolge aus config.json entscheidet).
const rank = i => { const n = cfg.feeds.findIndex(f => f.name === i.src); return n < 0 ? 999 : n; }, best = new Map();
const key = i => i.cat + '|' + i.title.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
for (const i of items) { const o = best.get(key(i)); if (!o || rank(i) < rank(o)) best.set(key(i), i); }
items = items.filter(i => best.get(key(i)) === i);
const perCat = {};
const cut = B.cutOf(now, await B.hours()), nB = {}, fuerB = new Set(), nurB = new Set();
let keep = items.filter(i => {
  const a = (perCat[i.cat + (i.r || '')] = (perCat[i.cat + (i.r || '')] || 0) + 1) <= (i.r ? 100 : i.cat === 'boerse' ? 150 : 260);
  const b = B.inWindow(i, cut) && (nB[i.cat] = (nB[i.cat] || 0) + 1) <= B.MAX;
  if (b) { fuerB.add(i.link); if (!a) nurB.add(i.link); }
  return a || b;
});

// ---------- Abo-Artikel aussortieren ----------
// Verlage müssen Bezahlartikel für Suchmaschinen mit isAccessibleForFree=false kennzeichnen.
const FREE = /(^|\.)(tagesschau\.de|br\.de|dw\.com|zdfheute\.de|deutschlandfunk\.de|bbc\.(com|co\.uk)|theguardian\.com|aljazeera\.com|npr\.org|france24\.com|cbc\.ca|google\.com)$/;
// NYT: Freikontingent statt fester Schranke, deshalb ohne Einzelprüfung behalten.
const METER = /(^|\.)nytimes\.com$/;
// Bei diesen Verlagen gilt: lässt sich ein Artikel nicht prüfen, wird er nicht gezeigt.
const MIXED = /(^|\.)(ovb-online\.de|sueddeutsche\.de|spiegel\.de|handelsblatt\.com|faz\.net|wiwo\.de)$/;
const stat = {}, note = (h, k) => { (stat[h] ??= { frei: 0, abo: 0, blind: 0 })[k]++; };
const MARK = /\bOVB\+|\bMerkur\+|\btz\+|\(S\+\)|CNBC Pro|nur für Abonnenten/i;
// rosenheim24, chiemgau24, tz, Merkur und Schwesterportale nutzen stattdessen isPaywallContent / paywall:"hard".
const PAYSIGN = /isAccessibleForFree["']?\s*:\s*["']?false|isPaywallContent["']?\s*:\s*["']?true|["']paywall["']\s*:\s*["']hard/i;
// Spiegel setzt isAccessibleForFree bei allen Artikeln auf false, nur Spiegel+ trägt "paywall_on".
const isPaid = (host, x) => /(^|\.)spiegel\.de$/.test(host) ? /["']paywall_on["']/.test(x) : PAYSIGN.test(x);
// Die SZ sperrt bei vielen gleichzeitigen Abfragen: einzeln mit Pause, nach drei Sperren aufhören.
let szQ = Promise.resolve(), szBad = 0;
const slow = url => { const p = szQ.then(async () => {
  if (szBad >= 3) throw new Error('Pause');
  await new Promise(r => setTimeout(r, 900));
  try { const b = await get(url, 9000); szBad = 0; return b; } catch (e) { szBad++; throw e; }
}); szQ = p.catch(() => {}); return p; };
const old = (await prev('checked3.json')) || Object.fromEntries(Object.entries((await prev('checked2.json')) || {}).filter(([k]) => !k.includes('spiegel.de'))), chk = {}, today = Date.now(); let nPaid = 0, nBlind = 0;
await pool(keep, 16, async i => {
  const u = new URL(i.link);
  if (MARK.test(i.title + ' ' + i.desc) || /cnbc\.com\/(pro|investingclub)\//.test(i.link)) { i.paid = 1; note(u.hostname, 'abo'); return; }
  if (FREE.test(u.hostname) || METER.test(u.hostname)) return;
  let v = old[i.link];
  if (v == null) {
    try { v = isPaid(u.hostname, (await (/(^|\.)sueddeutsche\.de$/.test(u.hostname) ? slow : x => get(x, 9000))(i.link)).toString('utf8').replace(/\\"/g, '"')) ? 1 : 0; }
    catch (e) { nBlind++; note(u.hostname, 'blind'); if (MIXED.test(u.hostname)) i.paid = 1; return; }
  }
  chk[i.link] = v; if (v) i.paid = 1;
  note(u.hostname, v ? 'abo' : 'frei');
});
nPaid = keep.filter(i => i.paid).length;
const bezahlt = new Set(keep.filter(i => i.paid).map(i => i.link));
keep = keep.filter(i => !i.paid);
const vorrat = B.pool(keep.filter(i => fuerB.has(i.link)), await prev('brief.json'), cut, bezahlt);
await fs.writeFile(OUT + '/brief.json', JSON.stringify(vorrat));
console.log('Briefing-Vorrat:', new Date(cut).toISOString(), vorrat.items.length);
keep = keep.filter(i => !nurB.has(i.link));
await fs.writeFile(OUT + '/checked3.json', JSON.stringify(chk));
console.log('Abo-Artikel entfernt:', nPaid, 'nicht prüfbar:', nBlind);
await fs.writeFile(OUT + '/news.json', JSON.stringify({ t: Date.now(), paid: nPaid, blind: nBlind, stat, items: keep, feeds: cfg.feeds.map(f => ({ id: f.id, cat: f.cat, name: f.name, ...status[f.id] })) }));
console.log('Nachrichten:', keep.length, 'aus', Object.values(status).filter(s => s.ok).length, '/', cfg.feeds.length, 'Feeds');

// ---------- Kurse ----------
const r6 = v => v == null ? null : +(+v).toPrecision(7);
const syms = [...new Set([...cfg.markets.map(m => m.s), ...cfg.extraSymbols])];
const q = {};
await pool(syms, 6, async s => {
  for (const host of ['query1', 'query2']) {
    try {
      const j = JSON.parse((await get(`https://${host}.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(s)}?interval=5m&range=1d`, 15000)).toString('utf8'));
      const r = j.chart?.result?.[0]; if (!r) throw new Error('leer');
      const m = r.meta, cl = r.indicators?.quote?.[0]?.close || [], ts = r.timestamp || [];
      let pts = ts.map((t, i) => [t * 1e3, cl[i]]).filter(p => p[1] != null);
      const step = Math.max(1, Math.ceil(pts.length / 80));
      pts = pts.filter((_, i) => i % step === 0 || i === pts.length - 1).map(p => [p[0], r6(p[1])]);
      const px = m.regularMarketPrice, pc = m.chartPreviousClose ?? m.previousClose;
      q[s] = { s, name: m.shortName || m.longName || s, px: r6(px), pc: r6(pc), p: pc ? (px / pc - 1) * 100 : null, cur: m.currency, t: (m.regularMarketTime || 0) * 1e3, pts,
        dh: r6(m.regularMarketDayHigh), dl: r6(m.regularMarketDayLow), yh: r6(m.fiftyTwoWeekHigh), yl: r6(m.fiftyTwoWeekLow), ex: m.exchangeName || m.fullExchangeName || '' };
      return;
    } catch (e) { q[s] = { s, err: String(e.message || e).slice(0, 60) }; }
  }
});
if (Object.values(q).some(x => x.err)) { const o = (await prev('markets.json'))?.q || {}; for (const s in q) if (q[s].err && o[s] && !o[s].err) q[s] = o[s]; }
// Schlusskurse der wichtigsten Aktien für die Blase „Vortag“: [Handelstag, Schlusskurs], nur abgeschlossene Tage
const tage = { ...((await prev('markets.json'))?.tage || {}) };
await pool((cfg.wichtig || []).map(x => x.s), 6, async s => {
  for (const host of ['query1', 'query2']) {
    try {
      const j = JSON.parse((await get(`https://${host}.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(s)}?interval=1d&range=10d`, 15000)).toString('utf8'));
      const r = j.chart?.result?.[0]; if (!r) throw new Error('leer');
      const m = r.meta, cl = r.indicators?.quote?.[0]?.close || [], tag = t => new Date((t + (m.gmtoffset || 0)) * 1e3).toISOString().slice(0, 10), now = Date.now() / 1e3;
      const l = (r.timestamp || []).map((t, i) => [tag(t), r6(cl[i])]).filter(x => x[1] != null);
      const zu = m.currentTradingPeriod?.regular?.end;           // läuft der Handel heute noch, zählt der Tag nicht
      if (l.length && l[l.length - 1][0] === tag(now) && !(zu && now > zu + 900)) l.pop();
      if (l.length > 1) tage[s] = l.slice(-5);
      return;
    } catch (e) { }
  }
});
await fs.writeFile(OUT + '/markets.json', JSON.stringify({ t: Date.now(), q, tage }));

// ---------- Verlauf (1 Monat / 1 Jahr / 5 Jahre) für die Detailansicht ----------
// Nur alle 6 Stunden neu, damit der Aktualisieren-Knopf schnell bleibt.
const oldH = await prev('history.json');
const reuse = oldH && Date.now() - oldH.t < 6 * 36e5 && Object.keys(oldH.h || {}).length >= syms.length * .8;
const hist = reuse ? oldH.h : {};
if (!reuse) await pool(syms.filter(s => !q[s]?.err), 6, async s => {
  const h = {};
  for (const [k, qs, max] of [['y', 'interval=1d&range=1y', 130], ['f', 'interval=1wk&range=5y', 130]]) {
    for (const host of ['query1', 'query2']) {
      try {
        const j = JSON.parse((await get(`https://${host}.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(s)}?${qs}`, 15000)).toString('utf8'));
        const r = j.chart?.result?.[0]; if (!r) throw new Error('leer');
        const cl = r.indicators?.quote?.[0]?.close || [], ts = r.timestamp || [];
        let pts = ts.map((t, i) => [t * 1e3, cl[i]]).filter(p => p[1] != null);
        if (k === 'y') h.m = pts.slice(-23).map(p => [p[0], r6(p[1])]);
        const step = Math.max(1, Math.ceil(pts.length / max));
        h[k] = pts.filter((_, i) => i % step === 0 || i === pts.length - 1).map(p => [p[0], r6(p[1])]);
        break;
      } catch (e) { }
    }
  }
  if (h.y || h.f) hist[s] = h;
});
await fs.writeFile(OUT + '/history.json', JSON.stringify({ t: reuse ? oldH.t : Date.now(), h: hist }));
console.log('Vortag:', Object.keys(tage).length, JSON.stringify(Object.entries(tage).map(([s, l]) => [s, l[l.length - 1][0]]).slice(0, 12)));
console.log('Verlauf:', Object.keys(hist).length);
console.log('Kurse:', Object.values(q).filter(x => !x.err).length, '/', syms.length);
