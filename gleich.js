/* up2date: erkennt dieselbe Geschichte bei verschiedenen Quellen, damit jede Nachricht nur einmal erscheint.
   Vergleicht Überschrift und Anfang des Textes. Seltene Wörter (Namen, Orte, Zahlen) zählen viel, häufige wenig. */
(root => {
'use strict';
// Gleiche Begriffe in Deutsch, Englisch und Albanisch (Wortanfänge, ohne Akzente)
const KON = `sturm:sturm storm stuhi schneestur winterstur unwett blizzard;ukraine:ukrain kiew kyjiw kyiv;russland:russland russisch russ russia rusi rusis ruse rusve;putin:putin;selenskyj:selensk zelensk;israel:israel izrael;libanon:libanon lebanon liban;hisbollah:hisbolla hezbolla hezboll;gaza:gaza gaze;hamas:hamas;iran:iran;irak:irak iraq;syrien:syri siri;tuerkei:turkei turk turq;china:china chines chinese kine kinez;taiwan:taiwan;japan:japan japon;korea:korea kore;indien:indien india indi;usa:usa amerika america amerik shba;trump:trump;weisseshaus:whitehouse;grossbritannien:britisch grossbrit britain british britan;frankreich:frankreich franzos france french franc;deutschland:germany german gjerman;italien:italien italy itali;spanien:spanien spain spanj;polen:polen poland poloni;finnland:finnland finnisch finland finnish finland;schweiz:schweiz switzerland swiss zvic;oesterreich:osterreich austria austri;serbien:serbien serbisch serbia serbian serbi serbe serbet;kosovo:kosov;albanien:albani shqip;kamerun:kamerun cameroon;papst:papst pope vatikan vatican;weihnacht:weihnacht christmas krishtlindj heiligab silvest;waffenruhe:waffenruh waffenstill feuerpaus ceasefire truce armepushim;angriff:angriff angreif attack strike sulm;tote:tote toten todesopfer getotet dead killed kills deaths vdekur vrare vdes viktima;verletzte:verletz injured wounded plagos lendua;drohne:drohn drone dron;rakete:raket missile rocket;hinrichtung:todesurteil todesstraf hinricht hingericht executes executed execution ekzekut;erdbeben:erdbeb earthquake quake termet;wahl:wahl wahlen gewahlt election elections vote zgjedhj;ruecktritt:rucktritt tritt resign resigns doreheq;zoll:zolle zoll tariff tariffs tarifa;chip:chip chips cip;gesetz:gesetz law bill ligj;unterschrift:unterschr unterzeich sign signs signed nenshkr;raumstation:raumstation iss astronaut kozmonaut;brand:brand feuer grossbrand fire wildfire zjarr;flugzeug:flugzeug plane aircraft avion aeroplan;zug:zug train tren;massenpanik:massenpanik gedrange stampede crush;hitzewelle:hitzewell heatwave;ueberschwemmung:uberschwemm hochwasser flood permbyt;schiff:schiff ship anij;atom:atom nuklear nuclear berthamor;zinsen:leitzins zinsen rates interest;inflation:inflation inflacion;oel:olpreis rohol crude naft;gold:goldpreis gold ari;streik:streik grev;festnahme:festnahm festgenomm arrested arrest arresto arrestoh;polizei:polizei police polici;gericht:gericht court gjykat;praesident:prasident president presiden;premier:premier ministerprasident kryeminist;minister:minister ministri ministr;protest:protest proteste demonstr;nato:nato;eu:eu;un:uno;microsoft:microsoft;nvidia:nvidia;tesla:tesla;belgien:belgi;niederlande:niederland netherland dutch holand;kuba:kuba cuba;venezuela:venezuel;pakistan:pakist;afghanistan:afghan;libyen:libyen libya libi;kongo:kongo congo;peru:peru;bolivien:bolivi;australien:austral sydney;aegypten:agypt egypt egjipt;griechenland:griech greece greek greqi;ungarn:ungarn ungari hungar;rumaenien:ruman romani;mexiko:mexik mexic meksik;brasilien:brasil brazil;argentinien:argentin;kanada:kanad canad;schweden:schwed sweden swedish suedi;norwegen:norweg norway norvegj;daenemark:danem dane denmark;moldau:moldau moldov moldav;jemen:jemen yemen huthi houthi;saudi:saudi;nepal:nepal;bangladesch:banglad;sudan:sudan;ruestung:rustung rustungsexp waffenausfuhr waffenexport waffenliefer;rekord:rekord;nigeria:nigeri;bulgarien:bulgar;kroatien:kroat croat;bosnien:bosni;mazedonien:mazedon macedon maqedon;montenegro:monteneg malazez`;
const kon = new Map(); for (const z of KON.split(';')) { const [id, w] = z.split(':'); for (const x of w.split(' ')) kon.set(x, '#' + id) }
const LEER = new Set(`der die das den dem des ein eine einen einem einer eines und oder aber auch auf aus bei bis durch fur gegen hat haben hatte ich ihr ihre ihren ihrer im in ins ist kann konnen machen mehr mit nach nicht nun nur ob ohne sagt sein seine seinen seiner sich sie sind so soll sollen uber um unter vom von vor war was weil wenn werden wer wie wieder will wir wird wurde wurden zu zum zur zwei drei noch schon jetzt heute gestern morgen neue neuen neuer neues alle alles viele diese dieser dieses dass denn doch dort hier immer keine kein beim damit davon jahr jahre jahren tag tage tagen woche uhr laut darum
 the a an and or but of to in on at by for from with as is are was were be been has have had it its his her their they he she we you who what when where why how not no new says said say after before over under more than into out up about amid this that these those will would could can may one two three first last year years day days week people
 dhe ne te e i me per nga nje se si ka jane eshte u qe do po pas para mbi nen kete kjo ky ato ata tij saj tyre nuk mund duke gjate vit viti vitin dite diten tre dy pese shume cdo edhe por kur ku cfare kush sot dje here cila cili tjeter lajm
 newsblog liveblog live ticker newsticker aktuell news video fotos bilder post appeared first read more krieg aktuelle nachrichten entwicklungen uberblick`.split(/\s+/));
const glatt = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ß/g, 'ss');
function stamm(w) {
  if (kon.has(w)) return kon.get(w);
  for (let n = Math.min(w.length, 12); n >= 4; n--) { const k = kon.get(w.slice(0, n)); if (k && w.length - n <= 5) return k }
  if (w.length > 5) w = w.replace(/(ungen|ung|ische[nrsm]?|isch|lichen?|ern|ers|ens|en|er|es|em|et|ve|it|in|ut|un|ne|s|e|n|a|i|u)$/, '');
  return w.slice(0, 11);
}
function worte(s) {
  const o = [];
  for (let w of glatt(s).replace(/(\d)[ .,](?=\d{3}\b)/g, '$1').split(/[^a-z0-9]+/)) {
    if (!w || LEER.has(w) || (w.length < 3 && !/^\d\d$/.test(w) && w !== 'eu')) continue;
    if (/^(19|20)\d\d$/.test(w)) continue;                    // Jahreszahlen sagen nichts aus
    const t = stamm(w); o.push(t); if (t === '#selenskyj') o.push('#ukraine');
    if (w.length > 8 && w.endsWith('gesetz')) o.push('#gesetz');
  }
  return o;
}
// Sagen für sich allein wenig darüber aus, ob es dieselbe Geschichte ist
const ALLG = new Set(['#weihnacht', '#usa', '#deutschland', '#polizei', '#minister', '#premier', '#praesident', '#eu', '#albanien', '#kosovo']);
const LAND = new Set('ukraine russland israel libanon gaza iran irak syrien tuerkei china taiwan japan korea indien usa trump putin grossbritannien frankreich deutschland italien spanien polen finnland schweiz oesterreich serbien kosovo albanien kamerun belgien niederlande kuba venezuela pakistan afghanistan libyen kongo peru bolivien australien aegypten griechenland ungarn rumaenien mexiko brasilien argentinien kanada schweden norwegen daenemark moldau jemen saudi nepal bangladesch sudan nigeria bulgarien kroatien bosnien mazedonien montenegro eu nato weihnacht polizei minister premier praesident'.split(' ').map(x => '#' + x));
const ORT = w => LAND.has(w) && !ALLG.has(w) && !/^#(trump|putin|nato|usa)$/.test(w);
// Orte in der Meldung: „in Leverkusen“, „in Jülich“. Zwei Unglücke in verschiedenen Städten sind zwei Ereignisse, auch wenn sonst viele Wörter gleich sind.
const KEINORT = new Set('nordrhein baden rheinland sachsen mecklenburg schleswig hessen bayern oberbayern niederbayern thueringen brandenburg niedersachsen saarland europa nahost asien afrika africa asia europe middle east west north south northern southern eastern western central truemmern haft kraft hoehe millionenhoehe milliardenhoehe zukunft gefahr sicherheit not planung arbeit kliniken krankenhaeusern wohnhaus wohnhaeusern flammen brand betrieb bewegung aussicht frage sachen form teilen zeiten januar februar maerz april mai juni juli august september oktober november dezember january february march june july october december'.split(' ').map(w => stamm(w.replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u'))));
function orte(i) { const o = new Set(), t = String(i.title) + '. ' + String(i.desc || '').slice(0, 260);
  for (const m of t.matchAll(/\b(?:in|In|im) (?:der Nähe von |San |Los |New |Bad )?([A-ZÄÖÜ][\p{L}]{3,})/gu)) { const w = stamm(glatt(m[1])); if (w[0] !== '#' && !KEINORT.has(w) && !LEER.has(w)) o.add(w) } return o }
const SPR = c => c === 'en' ? 'en' : c === 'sq' ? 'sq' : 'de';
/* Bereitet alle Meldungen vor: gewichtete Wörter je Meldung */
function vorbereiten(list, X) {
  const df = X ? X.df : new Map(), N = X ? X.N : list.length || 1;
  for (const i of list) {
    if (!i._w) {
      const t = worte(i.title), d = worte(String(i.desc || '').replace(/The post .*$/, '').slice(0, 260)), m = new Map();
      for (const w of new Set(d)) m.set(w, ALLG.has(w) ? .15 : .55); for (const w of new Set(t)) m.set(w, ALLG.has(w) ? .25 : 1);
      Object.defineProperty(i, '_w', { value: m, writable: true, configurable: true });
      Object.defineProperty(i, '_t', { value: new Set(t), writable: true, configurable: true });
    }
    if (!X) for (const w of i._w.keys()) df.set(w, (df.get(w) || 0) + 1);
  }
  const idf = w => Math.log(1 + N / (df.get(w) || 1));
  for (const i of list) { let n = 0; for (const [w, g] of i._w) { const x = g * idf(w); n += x * x } Object.defineProperty(i, '_n', { value: Math.sqrt(n) || 1, writable: true, configurable: true }) }
  return { idf, df, N };
}
function gleich(a, b, X) {
  if (Math.abs(a.t - b.t) > 1.7e8) return 0;
  const fremd = SPR(a.cat) !== SPR(b.cat), [k, g] = a._w.size < b._w.size ? [a, b] : [b, a];
  let s = 0, tt = 0, tg = 0, sel = 0, kn = 0;
  for (const [w, x] of k._w) {
    const y = g._w.get(w); if (!y) continue; const f = X.idf(w); s += x * y * f * f; kn++;
    if (a._t.has(w) && b._t.has(w) && !ALLG.has(w)) { tt++; tg += f }
    if (f > 3.6) sel++;                                        // seltenes gemeinsames Wort: Name, Ort, Zahl
  }
  const c = s / (a._n * b._n);
  if (c < .55) {                                                // verschiedene Länder: verschiedene Geschichten
    const oa = [...a._w.keys()].filter(ORT), ob = [...b._w.keys()].filter(ORT);
    if (oa.length && ob.length && !oa.some(w => b._w.has(w))) return 0;
  }
  if (fremd) return kn >= 4 && sel >= 1 && c > .2 ? c + .2 : kn >= 3 && sel >= 2 && c > .17 ? c + .2 : 0;
  if (c >= .34 && (tt >= 2 || (tt && sel) || c >= .5)) return c;
  if (c >= .24 && sel >= 2 && tt >= 2) return c + .1;           // gleiche Namen in beiden Überschriften
  if (c >= .19 && sel >= 3 && tt >= 2) return c + .15;
  return 0;
}
/* Am strengsten: Welche Meldungen einer Gruppe berichten sicher über dasselbe Ereignis wie i? Nur die dürfen zusammen in eine Zusammenfassung.
   Sie müssen direkt zu i passen oder zu zwei anderen, die sicher sind, und dürfen keinen anderen Ort nennen. */
function selbe(i, l, X) {
  const fern = b => { const p = orte(i), q = orte(b); return p.size && q.size && ![...p].some(w => b._w.has(w)) && ![...q].some(w => i._w.has(w)) };
  const o = [i]; let rest = l.filter(m => m !== i && m.link !== i.link && !fern(m));
  for (let k = 0; k < 2; k++) rest = rest.filter(m => { if (!(gleich(i, m, X) || (k && o.filter(x => gleich(x, m, X)).length > 1))) return true; o.push(m); return false });
  return o;
}
// Beide aus derselben kleineren Stadt: im Briefing reicht eine davon. In Berlin oder Washington passiert zu viel, das zählt nicht.
const GROSS = new Set('berlin hamburg muenchen koeln frankfurt duesseldorf stuttgart bruessel washington moskau moscow london paris rom rome peking beijing madrid wien vienna genf geneva york angeles manhattan karlsruhe strassburg teheran tehran jerusalem kiew'.split(' ').map(w => stamm(w.replace(/ue/g, 'u').replace(/oe/g, 'o'))));
const stadt = (a, b) => { const q = orte(b); return [...orte(a)].some(w => q.has(w) && !GROSS.has(w)) };
/* Fasst zusammen. Neueste Fassung wird gezeigt, die anderen hängen als «auch» daran. */
function gruppen(list, o = {}) {
  const X = api.X = vorbereiten(list), L = [], ix = new Map();
  const sort = list.slice().sort((a, b) => b.t - a.t);
  for (const i of sort) {
    const kand = new Set(); for (const w of i._w.keys()) if ((X.df.get(w) || 0) < list.length * .12) for (const g of ix.get(w) || []) kand.add(g);
    let best = null, bs = 0;
    for (const g of kand) {
      if (!o.sprachen && SPR(g.i.cat) !== SPR(i.cat)) continue;
      let s = gleich(g.i, i, X); if (!s && g.auch.length) for (const m of g.auch.slice(0, 4)) { const y = gleich(m, i, X); if (y >= .42) { s = y - .05; break } }
      if (s > bs) { bs = s; best = g }
    }
    if (best) { best.auch.push(i); for (const w of i._t) { const a = ix.get(w) || ix.set(w, new Set()).get(w); a.add(best) } }
    else { const g = { i, auch: [] }; L.push(g); for (const w of i._w.keys()) (ix.get(w) || ix.set(w, new Set()).get(w)).add(g) }
  }
  if (o.sprachen) for (const g of L) if (SPR(g.i.cat) !== 'de') { // gemischte Liste: deutsche Fassung zuerst, sonst englische
    const v = g.auch.find(m => SPR(m.cat) === 'de') || (SPR(g.i.cat) === 'sq' && g.auch.find(m => SPR(m.cat) === 'en')); if (v) { g.auch = [g.i, ...g.auch.filter(m => m !== v)]; g.i = v }
  }
  for (const g of L) {                                         // Fassung mit Text und Bild vorziehen, wenn sie fast gleich neu ist
    const w = m => (m.desc ? 2 : 0) + (m.img ? 1 : 0), v = [g.i, ...g.auch].filter(m => g.i.t - m.t < 108e5).sort((a, b) => w(b) - w(a) || b.t - a.t)[0];
    if (v !== g.i && w(v) > w(g.i) && !(g.i.desc)) { g.auch = [g.i, ...g.auch.filter(m => m !== v)]; g.i = v }
  }
  return L;
}
/* Für die Startseite strenger: dasselbe große Thema (z. B. Ukraine und Waffenruhe) nur einmal, je Land eine Meldung, eine zweite nur bei vielen Quellen. Nach gruppen() aufrufen. */
function thema(i) { const k = new Set(); for (const w of i._w.keys()) if (w[0] === '#') k.add(w); return k }
function auswahl(gr, max = 40, start = []) {
  const X = vorbereiten([...gr.map(g => g.i), ...start], api.X), T = start.map(i => ({ i, k: thema(i), s: 1 })), out = [];
  for (const g of gr) {
    if (out.length >= max) break; const k = thema(g.i); let weg = false, ort = {};
    for (const o of T) {
      if (nah(o.i, g.i, X, o.k, k)) { weg = true; break }
      for (const w of g.i._t) if (ORT(w) && o.i._t.has(w)) ort[w] = (ort[w] || 0) + 1;
    }
    const viel = (g.n || 1 + g.auch.length) >= 4;               // zweite Meldung zum selben Land nur, wenn viele berichten
    if (weg || Object.values(ort).some(n => n >= (viel ? 2 : 1))) continue;
    T.push({ i: g.i, k }); out.push(g);
  }
  return out;
}
/* Strenger als gleich(): auch dasselbe große Thema gilt als doppelt */
function nah(a, b, X, ka = thema(a), kb = thema(b)) {
  let sach = 0, land = 0, ti = 0, to = 0;
  for (const w of kb) if (ka.has(w)) { if (LAND.has(w)) { if (!ALLG.has(w)) land++ } else sach++ }
  let us = false, st = false;
  for (const w of b._t) if (a._t.has(w)) {
    if (w === '#usa') us = true; else if (w[0] === '#' && !LAND.has(w)) st = true;
    if (!ALLG.has(w)) { ti++; if (ORT(w)) to++ }
  }
  if (us && st) return true;                                 // z. B. USA und Sturm in beiden Überschriften
  if (to && ti >= 2) return true;                            // z. B. Trump und Kuba in beiden Überschriften
  if (((sach && land) || sach >= 2) && ti) return true;
  return !!gleich(a, b, X) || (SPR(a.cat) === SPR(b.cat) && kos(a, b, X) > .2);
}
function kos(a, b, X) { let s = 0; for (const [w, x] of a._w) { const y = b._w.get(w); if (y) { const f = X.idf(w); s += x * y * f * f } } return s / (a._n * b._n) }
const api = { auswahl, nah, selbe, stadt, orte, thema, gruppen, gleich, vorbereiten, worte, SPR, ORT };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.GLEICH = api;
})(typeof window !== 'undefined' ? window : globalThis);
