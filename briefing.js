/* up2date: wählt die Meldungen für das Morgen- und Abendbriefing aus. Läuft im Browser und in Node (Test). Braucht gleich.js.
   Ganz oben steht „Das Wichtigste“: Meldungen, bei denen man nach dem Aufstehen sagt „Ok, krass“.
   Wichtig heißt: Viele Redaktionen berichten, sie steht auf den Startseiten weit oben, und es ist wirklich etwas passiert. */
(root => {
'use strict';
const G = () => root.GLEICH;
const BEREICHE = [['wichtig', 'Das Wichtigste', 4], ['region', 'Region', 3], ['de', 'Deutschland', 3], ['en', 'World', 3], ['boerse', 'Börse', 2]];
// Mehrere Feeds desselben Hauses zählen als eine Redaktion
const HAUS = [[/^tagesschau/i, 'tagesschau'], [/^n-tv/i, 'n-tv'], [/^spiegel/i, 'Spiegel'], [/^(süddeutsche|sz\b)/i, 'SZ'], [/^bbc/i, 'BBC'], [/^new york times/i, 'NYT'], [/^faz/i, 'FAZ'], [/^handelsblatt/i, 'Handelsblatt'], [/^br(24)?$/i, 'BR'], [/^(dw|deutsche welle)/i, 'DW'], [/^(rosenheim24|chiemgau24|wasserburg24|innsalzach24|bgland24|merkur|tz|ovb)/i, 'Ippen']];
const haus = s => (HAUS.find(h => h[0].test(s)) || [0, s])[1];
// Es ist wirklich etwas passiert
const KRASS = /(eilmeldung|\bkrieg\b|kriegserkl|angriff|angegriffen|greift\b.*\ban\b|schlag gegen|militärschlag|luftschl|anschlag|attentat|attacke|explosion|explodier|eingestürzt|einsturz|stürzt ein|erdbeben|tsunami|vulkan|überschwemm|hochwasser|lawine|erdrutsch|orkan|hurrikan|abgestürzt|absturz|entgleis|\btote[nr]?\b|tödlich|getötet|ermordet|erschossen|schüsse|amok|geisel|vermisst|verschüttet|evakuier|katastroph|notstand|ausnahmezustand|putsch|rücktritt|tritt zurück|zurückgetreten|gestürzt|festgenommen|verhaftet|haftbefehl|todesurteil|hingerichtet|historisch|rekord|durchbruch|erstmals|insolvenz|\bpleite|crash|kurssturz|waffenruhe|waffenstillstand|friedens(abkommen|vertrag|plan)|gewinnt .*wahl|wahlsieg|wahl in |neuwahl|\bkapituliert|marschflugkörper|\brakete)/i;
const KRASS_EN = /(\bwar\b|\bstrikes?\b|attack|invasion|invades?|explosion|blast|collaps|earthquake|tsunami|flood|landslide|stampede|crush\b|crash|derail|killed|kills|\bdead\b|\bdies\b|death toll|shooting|gunman|hostage|missing|evacuat|state of emergency|\bcoup\b|resigns?|ousted|arrested|convicted|sentenced|executes?|historic|\brecord\b|breakthrough|first country|ceasefire|truce|nuclear|wins .*(election|presidency|vote)|victory in|outbreak|ebola)/i;
// Einordnung, Meinung, Ratgeber, Unterhaltung: gut zu lesen, aber keine Eilmeldung
const EINORD = /(^(warum|wie|was|wer|wieso|why|how|what|who|when|inside|opinion|analysis|explainer)\b|: (warum|wie|was|wer|wieso|why|how|what) |kommentar|meinung|analyse|interview|im gespräch|porträt|reportage|rückblick|ausblick|überblick|hintergrund|jahreswechsel|ändert sich|das ändert|\bfaq\b|fragen und antworten|was wir wissen|what we know|was washington|quiz|\?$|\?:|»|^„)/i;
const TICKER = /(live-?blog|ticker|\blive\b|live updates|here’s the latest|here's the latest|newsletter\/|aktuelles zum|alle nachrichten im)/i;
const LEICHT = /(horoskop|das sind die|video\/newsfeed|lotto|gewinnspiel|podcast|anzeige\b|netflix|kreuzworträtsel|eqs-|ad-hoc|original-research|aktie im fokus|im blick|kursziel|belässt|rezept|promi|royals?\b|tv-programm|tatort|wetten, dass|oper\b|premiere|museum|ausstellung|toupet)/i;
const LOKAL = /(unfall|brand\b|brennt|feuer|polizei|gericht|prozess|festnahme|festgenommen|haftbefehl|vermisst|klinik|krankenhaus|bürgermeister|stadtrat|schule|insolvenz|unwetter|hochwasser|schwer verletzt|förderung|sperrung|gesperrt|streik|starbulls|bahn\b|warnung|sprengung|großeinsatz|explosion|tödlich)/i;
const VEREIN = /(lädt ein|einladung|laden ein|veranstaltung|termine|dank an|ehrung|jahreshauptversammlung|konzert|ausstellung|tipps?\b|rückblick|retro|nur wenige|interview|podcast|party|christbaum|neujahrsanblasen|stephan|dreikönig|hühner|opernpremiere|musikclubs|nachtleben|pokémon)/i;
const SPORTLICH = /(sportschau\.de|\/sports?\/|darts|bundesliga|premier league|neundarter|achtelfinale|viertelfinale|halbfinale|weltcup|vierschanzen|biathlon|\bnba\b|\bnfl\b)/i;
const MARKT = /(\bdax\b|börse|aktien?\b|aktienmarkt|marktbericht|\bfed\b|\bezb\b|notenbank|leitzins|zinsen|inflation|ölpreis|goldpreis|rohstoff|konjunktur|rezession|übernahme|gewinnwarnung|milliarden|insolvenz|stellenabbau|zölle|chip-?(gesetz|export)|bitcoin|euro\b|dollar|wall street)/i;
const krass = (i, s = i.title) => (KRASS.test(s) ? 1 : 0) + (KRASS_EN.test(s) ? 1 : 0) > 0;
const platz = l => Math.min(99, ...l.map(i => i.top ?? 99));

// Welche Fassung einer Geschichte zeigen: deutsch, von einer öffentlich-rechtlichen oder großen Redaktion, eine richtige Meldung statt Liveticker
function fassung(l, cut, nurCat, belegt = {}) {
  const w = i => (/^(tagesschau|ZDFheute|Deutschlandfunk|Deutsche Welle|BR)/.test(i.src) ? 2 : /^(Spiegel|Süddeutsche|FAZ|BBC|New York)/.test(i.src) ? 1.5 : 0) + (i.cat === 'boerse' ? -.5 : 0)
    - (EINORD.test(i.title) ? 4 : 0) - (TICKER.test(i.title + ' ' + i.link) ? 2.5 : 0) - (/^sz am morgen/i.test(i.title) ? 6 : 0) + (i.desc ? .6 : 0) + (krass(i) ? 1 : 0) + ((i.top ?? 99) < 6 ? .8 : 0) - Math.max(0, cut - i.t) / 36e5 * .12 - (belegt[haus(i.src)] || 0) * 1.5;
  const k = l.filter(i => nurCat ? i.cat === nurCat : i.cat !== 'en' && i.cat !== 'sq');
  return (k.length ? k : l).slice().sort((a, b) => w(b) - w(a) || b.t - a.t)[0];
}
const wichtig = (g, cut, seit = 0) => {
  const l = [g.i, ...g.auch], n = new Set(l.map(i => haus(i.src))).size, p = platz(l), T = l.filter(i => krass(i)).length / l.length, ein = l.filter(i => EINORD.test(i.title)).length / l.length;
  const neu = Math.max(...l.map(i => i.t));
  return { n, p, krass: T, alt: neu < seit, v: Math.min(n - 1, 9) * 1.1 + (p < 12 ? (12 - p) * .28 : 0) + (T ? 1 + T * 2.6 : 0) - ein * 4 + (cut - neu < 432e5 ? 1.2 : -1.5) - (neu < seit ? 2.5 : 0) - (l.some(i => LEICHT.test(i.title)) ? 4 : 0) - (l.some(i => SPORTLICH.test(i.title + ' ' + i.link)) ? 4 : 0) };
};
function passt(i) { // Feinabstimmung je Bereich
  const x = i.title, p = i.link;
  if (i.cat === 'region') return (i.r === 'ro' || /rosenheim|inntal|chiemsee|wendelstein|sudelfeld/i.test(x) ? 2.5 : i.r === 'ch' || i.r === 'mu' || /münchen/i.test(x) ? 1.5 : .5) + (LOKAL.test(x) ? 2.5 : 0) + (/tödlich|großeinsatz|großbrand|explosion|schwer verletzt|haftbefehl|schuss/i.test(x) ? 1.5 : 0) - (VEREIN.test(x) ? 5 : 0) - (/mülltonne|geschenk|circus|drei-gänge/i.test(x) ? 3 : 0) - (/Samerberger/.test(i.src) ? 1 : 0);
  let v = (krass(i) ? 1.6 : 0) - (SPORTLICH.test(x + ' ' + p) ? 6 : 0); if (EINORD.test(x)) v -= 2.5; if (TICKER.test(x + ' ' + p)) v -= 1.5;
  if (i.cat === 'de') return v - (i.src === 'finanzen.net' ? 3 : 0) + (/tagesschau|ZDF|Deutschlandfunk/.test(i.src) ? 1 : 0) - (/\/(sport|gesundheit|wissen|kultur|feuilleton|netzwelt|panorama|digital|mobilitaet)[\/-]/.test(p) ? 1.5 : 0);
  if (i.cat === 'en') return v + (/^BBC$|York Times$|DW/.test(i.src) ? 1 : 0) - (/Business/.test(i.src) ? 3 : 0);
  if (i.cat === 'boerse') return v + (/tagesschau/.test(i.src) ? 2.5 : /n-tv|Süddeutsche|Handelsblatt|Spiegel|FAZ/.test(i.src) ? 1.5 : 0) + (MARKT.test(x) ? 3 : -2) - (/Ratgeber|Depots? im Vergleich|in dieser Woche/i.test(x) ? 4 : 0);
  return v;
}
const kurz = (i, cat, n) => ({ title: i.title, link: i.link, src: i.src, t: i.t, cat: cat || i.cat, r: i.r, n, desc: (i.desc || '').slice(0, 190).replace(/\s+\S*$/, m => (i.desc || '').length > 190 ? ' …' : m) });

/* items: alle Meldungen, cut: Ende des Zeitraums, alt: was in früheren Briefings stand */
function waehlen(items, cut, alt = []) {
  const L = G(), src = items.filter(i => i.cat !== 'sq' && i.t <= cut && i.t > cut - 864e5), out = {}, used = [];
  if (!src.length) return out;
  const GX = L.gruppen(src, { sprachen: true }), GR = L.gruppen(src), X = L.vorbereiten([...src, ...alt]);
  // Kam die Geschichte schon im letzten Briefing? Dann nur noch einmal, wenn viele Redaktionen seither neu berichten.
  const kennt = g => { const l = [g.i, ...g.auch];
    return alt.some(u => l.some(i => i.link === u.link || L.gleich(u, i, X)) || L.nah(u, g.i, X)) && new Set(l.filter(i => i.t > seit && !alt.some(u => u.link === i.link)).map(i => haus(i.src))).size < 4 };
  const seit = alt.length ? Math.max(...alt.map(u => u.c || u.t)) : 0; // was davor schon alt war, zählt weniger
  // Dasselbe Land wie bei „Das Wichtigste“ oder Deutschland: nicht noch einmal
  const land = i => [...(out.wichtig || []), ...(out.de || [])].some(w => used.some(u => u.link === w.link && [...u._t].some(x => L.ORT(x) && i._t.has(x))));
  const doppelt = i => used.some(u => u.link === i.link || L.nah(u, i, X));
  const nimm = (cat, i, n, k) => { used.push(i); (out[cat] ??= []).push(kurz(i, k, n)) };
  // 1. Das Wichtigste, egal aus welchem Bereich
  const W = GX.map(g => ({ g, w: wichtig(g, cut, seit) })).filter(x => (x.w.n >= 3 || x.w.p <= 2) && !kennt(x.g));
  for (const { g, w } of W) if (![g.i, ...g.auch].some(i => i.cat !== 'en')) w.v -= w.v >= 8 ? 3 : 99; // nur auf Englisch gemeldet: gehört zu World, außer es ist riesig
  W.sort((a, b) => b.w.v - a.w.v);
  const wer = {};
  for (const { g, w } of W) { if (w.v < -20 || (out.wichtig || []).length >= BEREICHE[0][2] || (w.v < 5 && (out.wichtig || []).length >= 3)) break;
    const i = fassung([g.i, ...g.auch], cut, '', wer); if (doppelt(i) || land(i) || [g.i, ...g.auch].some(m => used.some(u => u.link === m.link))) continue; wer[haus(i.src)] = (wer[haus(i.src)] || 0) + 1; nimm('wichtig', i, w.n) }
  // 2. Je Bereich das Wichtigste, das oben noch nicht steht
  const A = GR.map(g => { const l = [g.i, ...g.auch], w = wichtig(g, cut, seit), c = {}; for (const i of l) c[i.cat] = (c[i.cat] || 0) + (i.cat === 'region' && i.r !== 'by' ? 5 : 1);
    const cat = Object.keys(c).sort((a, b) => c[b] - c[a] || (a === 'boerse') - (b === 'boerse'))[0], i = fassung(l, cut, cat); return { g, l, i, cat, w, v: passt(i) + (cat === 'region' ? Math.min(w.n - 1, 3) + (cut - i.t < 432e5 ? 1 : 0) : w.v * .6 - (w.alt ? 2 : 0)) - (LEICHT.test(i.title) ? 5 : 0) } }).sort((a, b) => b.v - a.v);
  for (const [cat, , n] of BEREICHE.slice(1)) { const per = {};
    for (const { g, l, i: i0, w, v } of A.filter(a => a.cat === cat)) { if ((out[cat] || []).length >= n || (v < 0 && out[cat])) break;
      const max = cat === 'region' ? 2 : 1, frei = l.filter(m => (per[haus(m.src)] || 0) < max); if (!frei.length) continue; // jede Redaktion nur einmal je Bereich
      const i = frei.includes(i0) ? i0 : fassung(frei, cut, frei.some(m => m.cat === cat) ? cat : ''), h = haus(i.src);
      if (kennt(g) || doppelt(i) || (cat !== 'region' && land(i))) continue; per[h] = (per[h] || 0) + 1; nimm(cat, i, w.n) } }
  return out;
}
const api = { BEREICHE, waehlen, haus, wichtig, krass };
if (typeof module !== 'undefined' && module.exports) module.exports = api; root.BRIEF = api;
})(typeof window !== 'undefined' ? window : globalThis);
