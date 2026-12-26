/* up2date: Lernbereich (Englisch und Albanisch)
   Jede Abteilung ist einsprachig: Knöpfe, Erklärungen und Grammatik stehen nur in der Sprache, die gelernt wird.
   Wörter: lernen/en.txt, lernen/sq.txt, lernen/en-gross.json. Grammatik: lernen/*-grammatik.txt, lernen/verben.txt */
(() => {
'use strict';
const VER = '3';
const box = document.getElementById('voc'); if (!box) return;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ld = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch (e) { return d } };
const sv = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} };
const rnd = n => Math.floor(Math.random() * n), pick = a => a[rnd(a.length)];
const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1);[a[i], a[j]] = [a[j], a[i]] } return a };
const uniq = a => [...new Set(a)];
const nf = n => n.toLocaleString(L === 'en' ? 'en-GB' : 'de-DE');
const day = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5);
const GAP = [0, 1, 1, 2, 4, 7, 14, 30];             // Tage bis zur nächsten Wiederholung je Stufe
const GOAL = 50;                                     // Antworten am Tag
const LANG = { en: 'English', sq: 'Shqip' };
const IC = { back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>', go: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>', snd: '<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.500zM15.500 9a4.200 4.200 0 010 6M18 6.500a8 8 0 010 11"/></svg>' };

let L = ld('u2d.deck', 'en'); if (!LANG[L]) L = 'en';
const D = {}, PP = {};
let view = { n: 'home' }, S = null, recent = [], busy = null, HELP = ld('u2d.lern.de', false);   // HELP: deutsche Übersetzung nach der Antwort zeigen
const TX = {
  en: {
    title: 'Vocabulary', go: 'Start learning', on: 'Keep learning', mix: 'A round mixes new words, repetition and grammar. It only ends when you have got everything right.', due: n => `${nf(n)} ${n === 1 ? 'word is' : 'words are'} due for repetition. ${n === 1 ? 'It comes' : 'They come'} first.`, start: 'Start a round', rep: 'Repeat now',
    today: (a, p) => `Today: ${nf(a)} of ${GOAL} answers${a ? `, ${p}% right` : ''}.`, known: (a, b) => `You know ${nf(a)} of ${nf(b)} words well.`, wd: ['Th', 'Fr', 'Sa', 'Su', 'Mo', 'Tu', 'We'], week: 'Answers in the last 7 days',
    ex: 'Exercises', lernen: 'Learning round', karten: 'Flashcards', karten2: 'turn over and check yourself', wahl: 'Multiple choice', wahl2: 'pick one of four answers', schreib: 'Writing', schreib2: 'type the word yourself', luecke: 'Gap sentences', luecke2: 'find the missing word', hoer: 'Listening', hoer2: 'hear a word and recognise it', news: 'From the news', news2: 'sentences from recent articles',
    gram: 'Grammar', all: 'Everything mixed', weak: 'Weak topics come up more often', errs: n => `${nf(n)} earlier ${n === 1 ? 'mistake comes' : 'mistakes come'} first`, inf: 'endless new questions', nq: n => `${n} questions with explanations`, done: (n, p) => `${nf(n)} answered, ${p}% right`,
    lists: 'Word lists', search: 'Search for a word', none: 'Nothing found. Try a shorter part of the word.', nw: n => `${nf(n)} words`, beg: (a, b, c) => `${nf(a)} of ${nf(b)} started, ${nf(c)} known well`, nw2: (a, b) => `${nf(a)} words, ${nf(b)} known well`, more: n => `Show ${nf(n)} more`, every: n => `Show all ${n} topics`, less: 'Show fewer', lv: n => 'Level ' + n, neu: 'new',
    rule: 'The rule', prac: 'Practise now', showr: 'Show the rule', tNew: 'New word', tRep: n => `Repetition, level ${n}`, tMean: 'What does it mean?', tWord: 'Which word is it?', tGap: 'Which word is missing?', tHear: 'What do you hear?', tType: 'Type the word', tX: x => `What does “${x}” mean?`, tPrep: 'Which preposition is missing?', hint: 'Meaning:',
    flip: 'Tap to turn over', no: 'Again', yes: 'I knew it', got: 'Got it, next', check: 'Check', dunno: 'I don’t know', next: 'Next', ok: 'Correct', bad: 'Not correct', is: 'Correct answer:', copy: 'Type the word once to continue', back2: 'It comes back until you get it right twice.', once: 'Right. It comes back one more time.', fix: 'Fixed phrase:', n1: w => 'Watch the spelling: ' + w, n2: w => 'Also possible. We were looking for: ' + w, n3: w => 'Small typo. Correct: ' + w, ans: 'Your answer',
    res: (a, b) => `${a} of ${b} right the first time`, r1: 'All correct.', r2: 'Now you have got everything right. You will see the difficult words again tomorrow.', again: 'Next round', end: 'Done', hard: 'These were difficult', empty: 'There are no suitable sentences right now.', empty2: 'Tap the refresh button at the top and try again.', load: 'Loading …', err: 'The lessons could not be loaded. Check your internet connection.', retry: 'Try again', say: 'Read aloud', back: 'Back', bad2: 'Practise mistakes only',
    help: 'Show German translations', note: 'The big vocabulary was built automatically from the free dictionaries <a href="https://en.wiktionary.org/" target="_blank" rel="noopener">Wiktionary</a> (<a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC BY-SA 3.0</a>) and WordNet 3.1 (Princeton University). Some entries may be inaccurate.'
  },
  sq: {
    title: 'Fjalori', go: 'Fillo të mësosh', on: 'Vazhdo të mësosh', mix: 'Një raund përzien fjalë të reja, përsëritje dhe gramatikë. Mbaron vetëm kur i ke të gjitha saktë.', due: n => n === 1 ? '1 fjalë duhet përsëritur. Ajo vjen e para.' : `${nf(n)} fjalë duhen përsëritur. Ato vijnë të parat.`, start: 'Fillo raundin', rep: 'Përsërit tani',
    today: (a, p) => `Sot: ${nf(a)} nga ${GOAL} përgjigje${a ? `, ${p} % të sakta` : ''}.`, known: (a, b) => `I di mirë ${nf(a)} nga ${nf(b)} fjalë.`, wd: ['Enj', 'Pre', 'Sht', 'Die', 'Hën', 'Mar', 'Mër'], week: 'Përgjigjet në 7 ditët e fundit',
    ex: 'Ushtrime', lernen: 'Raundi', karten: 'Karta', karten2: 'ktheje kartën dhe kontrollo veten', wahl: 'Zgjedhje', wahl2: 'zgjidh një nga katër përgjigjet', schreib: 'Shkrim', schreib2: 'shkruaje vetë fjalën', luecke: 'Fjali me boshllëk', luecke2: 'gjej fjalën që mungon', hoer: 'Dëgjim', hoer2: 'dëgjo fjalën dhe njihe', news: 'Nga lajmet', news2: 'fjali nga artikujt e fundit',
    gram: 'Gramatikë', all: 'Gjithçka e përzier', weak: 'Temat e dobëta vijnë më shpesh', errs: n => n === 1 ? '1 gabim i mëparshëm vjen i pari' : `${nf(n)} gabime të mëparshme vijnë të parat`, inf: 'ushtrime të reja pa fund', nq: n => `${n} pyetje me shpjegim`, done: (n, p) => `${nf(n)} të bëra, ${p} % saktë`,
    lists: 'Listat e fjalëve', search: 'Kërko një fjalë', none: 'Nuk u gjet asgjë. Provo një pjesë më të shkurtër të fjalës.', nw: n => `${nf(n)} fjalë`, beg: (a, b, c) => `${nf(a)} nga ${nf(b)} të nisura, ${nf(c)} i di mirë`, nw2: (a, b) => `${nf(a)} fjalë, ${nf(b)} i di mirë`, more: n => `Shfaq edhe ${nf(n)}`, every: n => `Shfaq të gjitha ${n} temat`, less: 'Shfaq më pak', lv: n => 'Niveli ' + n, neu: 'e re',
    rule: 'Rregulli', prac: 'Ushtro tani', showr: 'Shih rregullin', tNew: 'Fjalë e re', tRep: n => `Përsëritje, niveli ${n}`, tMean: 'Çfarë do të thotë?', tWord: 'Cila fjalë është?', tGap: 'Cila fjalë mungon?', tHear: 'Çfarë dëgjon?', tType: 'Shkruaje fjalën', tX: x => `Çfarë do të thotë «${x}»?`, tPrep: '', hint: 'Kuptimi:',
    flip: 'Preke për ta kthyer', no: 'Edhe një herë', yes: 'E dija', got: 'E mësova, vazhdo', check: 'Kontrollo', dunno: 'Nuk e di', next: 'Vazhdo', ok: 'Saktë', bad: 'Gabim', is: 'Përgjigjja e saktë:', copy: 'Shkruaje fjalën një herë për të vazhduar', back2: 'Kthehet derisa ta kesh saktë dy herë.', once: 'Saktë. Vjen edhe një herë.', fix: '', n1: w => 'Kujdes me drejtshkrimin: ' + w, n2: w => 'Edhe kjo shkon. Kërkohej: ' + w, n3: w => 'Gabim i vogël shkrimi. Saktë: ' + w, ans: 'Përgjigjja jote',
    res: (a, b) => `${a} nga ${b} saktë herën e parë`, r1: 'Të gjitha saktë.', r2: 'Tani i ke të gjitha saktë. Fjalët e vështira i sheh përsëri nesër.', again: 'Raundi tjetër', end: 'Mbaro', hard: 'Këto ishin të vështira', empty: 'Tani nuk ka fjali të përshtatshme.', empty2: 'Preke butonin e rifreskimit lart dhe provo përsëri.', load: 'Po ngarkohet …', err: 'Mësimet nuk u ngarkuan. Kontrollo internetin.', retry: 'Provo përsëri', say: 'Dëgjo', back: 'Kthehu', bad2: 'Ushtro vetëm gabimet',
    help: 'Trego përkthimin gjermanisht', note: 'Në Kosovë dhe në Shqipëri disa fjalë janë të ndryshme. Këtu gjendet kryesisht gjuha standarde.'
  }
};
const x = (k, ...a) => { const v = TX[L][k]; return typeof v === 'function' ? v(...a) : v };

/* ---------- Daten ---------- */
const txt = f => fetch(`lernen/${f}?v=${VER}`).then(r => { if (!r.ok) throw Error(r.status); return r.text() });
const parts = l => l.split('|').map(x => x.trim());
function parseWords(t, d) {
  let T = null;
  for (const l of t.split('\n')) {
    if (!l.trim()) continue;
    if (l[0] === '#') { const p = parts(l.slice(1)); T = { id: p[0], t: p[1], w: [] }; d.topics.push(T); continue }
    const p = parts(l); addWord(d, T, { w: p[0], de: p[1], ex: p[2] || '', x2: p[3] || '', f: p[4] || '', df: p[5] || '' });
  }
}
function addWord(d, T, o) { if (d.map[o.w]) return; o.t = T.id; o.sn = senses(o.de); d.map[o.w] = o; d.words.push(o); T.w.push(o) }
function parseGram(t) {
  const G = []; let g = null;
  for (const l of t.split('\n')) {
    if (!l.trim()) continue;
    if (l[0] === '#') { const p = parts(l.slice(1)); g = { id: p[0], t: p[1], r: [], q: [], gen: '' }; G.push(g) }
    else if (l[0] === '>') g.r.push(l.slice(1).trim());
    else if (l[0] === '!') g.gen = l.slice(1).trim();
    else { const p = parts(l); g.q.push({ q: p[0], o: p.slice(1, -1), e: p[p.length - 1], g: g.id }) }
  }
  return G;
}
function parseVerbs(t) {
  const [a, b] = t.split('# en'), sq = [];
  for (const l of a.split('\n')) {
    if (!l.trim() || l[0] === '#') continue; const p = parts(l);
    if (p[0] === '-oj') for (const e of p[1].split(';')) {
      const [de, v] = e.split('=').map(x => x.trim()), s = v.slice(0, -2);
      sq.push({ v, de, pr: ['oj', 'on', 'on', 'ojmë', 'oni', 'ojnë'].map(x => s + x), ao: ['ova', 'ove', 'oi', 'uam', 'uat', 'uan'].map(x => s + x), pt: s + 'uar' });
    } else sq.push({ v: p[0], de: p[1], pr: p[2].split(','), ao: p[3].split(','), pt: p[4] });
  }
  const en = b.split(';').map(x => x.trim()).filter(Boolean).map(x => { const m = x.split(','); return { v: m[0], a: m[1], b: m[2], de: m.slice(3).join(',').trim() } });
  return { sq, en };
}
async function load(l) {
  if (D[l]) return D[l];
  const d = { topics: [], words: [], map: {}, gram: [], verbs: null };
  const [w, g, v] = await Promise.all([txt(l + '.txt'), txt(l + '-grammatik.txt'), txt('verben.txt')]);
  parseWords(w, d); d.gram = parseGram(g); d.verbs = parseVerbs(v);
  if (l === 'en') d.gram.push({ id: 'unreg', t: 'Irregular verbs', r: ['Learn the three forms together: go, went, gone.', 'Past simple: I went home. Participle: I have gone home.', `${d.verbs.en.length} important verbs in random order.`], q: [], gen: 'irr' });
  D[l] = d; prog(l);
  if (l === 'en') txt('en-gross.json').then(t => {     // großer Wortschatz kommt danach, damit die Seite sofort da ist
    const a = JSON.parse(t), N = 500;
    for (let i = 0; i < a.length; i += N) {
      const T = { id: 'g' + (i / N + 1), t: `Big vocabulary ${i / N + 1}`, w: [], big: 1 }; d.topics.push(T);
      for (const x of a.slice(i, i + N)) addWord(d, T, { w: x[0], de: x[1], ex: x[3], x2: '', f: '', df: x[2], amb: !x[4] });
    }
    if (L === 'en' && view.n === 'home') draw();
  }).catch(() => {});
  return d;
}
function prog(l) {
  if (PP[l]) return PP[l];
  let p = ld('u2d.lern.' + l, null);
  if (!p) {                                             // früheren Lernstand übernehmen (war nach Position gespeichert)
    p = { w: {}, g: {}, f: {}, d: {} };
    const o = ld(l === 'en' ? 'u2d.voc' : 'u2d.voc.sq', {}), T = D[l].topics[0].w;
    for (const k in o) if (/^\d+$/.test(k) && T[k] && o[k]) p.w[T[k].w] = [o[k].box || 1, o[k].due || 0, 0, 0];
  }
  return PP[l] = p;
}
const save = () => sv('u2d.lern.' + L, PP[L]);
const senses = de => de.toLowerCase().replace(/\([^)]*\)/g, '').split(/[,;/:]/).map(x => x.replace(/^\s*(der|die|das|sich|ein|eine|etwas|jemanden|jemandem)\s+/g, '').trim()).filter(Boolean);
const SYN = [`bear market|correction|sell-off|rout|to slump|to plunge;to soar|rally|to rebound;ceasefire|truce;deadlock|stalemate;to hinder|to hamper;turmoil|unrest|upheaval;revenue|top line|turnover;recession|downturn|slowdown;guidance|forecast|outlook;to spur|to stoke|to foster;to curb|to dampen|to diminish|to trim;to turn up|to come across|to run into;to get by|to make ends meet;to give in|to give up|to throw in the towel;to end up|to wind up;nonetheless|notwithstanding|albeit;default|insolvency|to go bust;to call for|to urge;yield|dividend yield|bond yield|coupon;asset manager|wealth management;to enhance|to foster;sheer|massive;to outpace|to outperform;to level off|to bottom out|to hover around;to vow|to pledge;to look into|to scrutinise|probe|due diligence;futile|elusive;merger|joint venture;allegation|to allege|allegedly;to let the cat out of the bag|to spill the beans;to put off|to hold up;equities|stake;handy|feasible|viable;to call off|to overturn;shortage|scarce|bottleneck;to exacerbate|to stoke`,
  `sigurisht|me siguri|patjetër;komuna|bashkia;biri|djali;bija|vajza;kompania|ndërmarrja|firma|biznesi;huaja|kredia|borxhi|obligacioni|bonot e thesarit;aprovoj|miratoj|pranoj|lejoj;kontrolloj|verifikoj|testoj|analizoj;refuzoj|kundërshtoj;lajmi|njoftimi|deklarata;valuta|monedha|paraja;opinioni|mendimi|pikëpamja;punonjësi|punëtorët;dyqani|shitorja;shumë|mjaft|tepër|më shumë;i njohur / e njohur|i famshëm / e famshme;situata|gjendja|rrethana;besoj|mendoj;shpejt|menjëherë|së shpejti;takimi|mbledhja;populli|popullsia|shoqëria|qytetarët|banori;greva|protesta;më në fund|në fund|së fundi;gjykimi|gjykata|seanca;tregtia|tregtimi;rënia|ulja|në rënie|bie|ulet;rritja|në rritje|rritet;fitimi|fitimi neto|të ardhurat|kthimi;kriza|recesioni;mbaroj|përfundoj;filloj|në fillim;kurrë|asnjë|asgjë|askush;dikush|diçka|diku;ende|akoma|deri tani;pasi|pastaj|pas;ndërsa|gjatë|ndërkohë;prandaj|sepse|për shkak të;por|megjithatë|edhe pse;gjithashtu|edhe;nëse|në rast se;rreth|afërsisht|pothuajse;punëdhënësi|shefi|drejtori ekzekutiv;policia|ushtria|ushtari;i sigurt / e sigurt|i qëndrueshëm / e qëndrueshme;i lirë / e lirë|i pavarur / e pavarur;deficiti|humbja|me humbje;parashikimi|pritshmëritë;tatimi|tarifat doganore|tarifa|gjoba;mbyllja|mbyllet|mbyll;hapja|hapet|hap;kursimet|kursej|depozita;shpenzimet|shpenzoj;shkaku|arsyeja;pasoja|efekti|rezultatet|ndikimi;farmacia|barnatorja|ilaçi;dera|dhoma|dritarja|dollapi;xhaxhai|daja;halla|tezja;pema|pylli;tregoj|informoj|raportoj|them;ndërtimi|ndërtoj;i vështirë / e vështirë|i rëndë / e rëndë;veçanërisht|sidomos;i veçantë / e veçantë|i jashtëzakonshëm / e jashtëzakonshme;nga ana tjetër|nga njëra anë;më vjen keq.|më fal!;gëzimi|i lumtur / e lumtur;zemërimi|i zemëruar / e zemëruar;frika|paniku;lindja|perëndimi|veriu|jugu;televizioni|ekrani;libri|fjalori;artikulli|gazeta|shtypi;mundësia|i mundshëm / e mundshme;rreziku|i rrezikshëm / e rrezikshme;përmbytjet|stuhia;aksidenti|përplasja;viktima|të lënduar|i plagosur / e plagosur;kabineti|qeveria;presidenti / presidentja|kryetari|kryetari i kuvendit;dëshira|dëshiroj|dua;shpresa|shpresoj;ndihma|ndihmoj|mbështes|mbështetja|subvencioni;vlera|çmimi|vlera e tregut;kushton|sa kushton?;ndjenja|gëzimi|frika|dashuria|trishtimi|zemërimi;rënia|tregu në rënie;rritja|tregu në rritje`]
  .map(t => { const m = {}; t.split(';').forEach((g, i) => g.split('|').forEach(w => (m[w] = m[w] || []).push(i))); return m });
const overlap = (a, b) => { const M = SYN[L === 'en' ? 0 : 1], x = M[a.w.toLowerCase()], y = M[b.w.toLowerCase()]; return a.sn.some(z => b.sn.includes(z)) || (x && y && x.some(z => y.includes(z))) || (a.df && a.df === b.df) };
const mean = w => w.df || w.de;
function hide(w) {                                      // Erklärung ohne das gesuchte Wort selbst
  let t = mean(w); for (const g of w.w.replace(/\([^)]*\)/g, '').split(' / ')) for (const k of g.toLowerCase().replace(/^(to|i|e|të) /, '').split(/[^\p{L}]+/u)) if (k.length > 3 && !/^(with|that|from|your|their|have|into)$/.test(k)) t = t.replace(new RegExp('(?<!\\p{L})' + k.slice(0, Math.max(4, k.length - 1)) + '\\p{L}*', 'giu'), '…');
  return t;
}
const plain = ex => ex.replace(/[[\]]/g, '');
const markd = ex => esc(ex).replace(/\[/g, '<b>').replace(/\]/g, '</b>');

/* ---------- Auswahl der Wörter ---------- */
function pickWords(n, o = {}) {
  const d = D[L], p = PP[L], t = day(), ok = o.f || (() => true);
  const pool = (o.topic ? d.topics.find(x => x.id === o.topic).w : d.words).filter(ok);
  const seen = pool.filter(w => p.w[w.w]), due = shuf(seen.filter(w => p.w[w.w][1] <= t)).sort((a, b) => p.w[a.w][1] - p.w[b.w][1]);
  const fresh = [];
  if (o.topic) fresh.push(...pool.filter(w => !p.w[w.w]));
  else {                                                // reihum aus allen Themen, damit es abwechslungsreich bleibt
    const left = T => T.w.filter(w => !p.w[w.w] && ok(w)).slice(0, 12), q = d.topics.filter(T => !T.big).map(left).filter(a => a.length);
    const s = rnd(Math.max(1, q.length)), big = d.topics.filter(T => T.big).map(left).find(a => a.length), all = q.slice(s).concat(q.slice(0, s)); if (big) all.splice(3, 0, big);
    for (let r = 0; r < 12; r++) for (const a of all) if (a[r]) fresh.push(a[r]);
  }
  const out = [], add = (a, m) => { for (const w of a) { if (out.length >= n || m <= 0) break; if (!out.includes(w) && !recent.includes(w.w)) { out.push(w); m-- } } };
  add(due, o.due ?? n); add(fresh, o.neu ?? Math.ceil(n / 2));
  add(shuf(seen).sort((a, b) => p.w[a.w][0] - p.w[b.w][0]).slice(0, n * 3), n); add(fresh, n);
  if (out.length < n) { recent = []; add(shuf(pool), n) }
  recent = recent.concat(out.map(w => w.w)).slice(-30);
  return out;
}
const kind = w => w.w.startsWith('to ') ? 'v' : / \/ /.test(w.w) ? 'a' : /[.!?]$/.test(w.w) ? 's' : /^(der|die|das) /.test(w.de) ? 'n' : 'x';
function others(w, get, n = 3) {
  const d = D[L], k = kind(w), T = d.topics.find(x => x.id === w.t), right = get(w), used = [right.toLowerCase()], out = [];
  const go = (arr, strict) => { for (const c of arr) { if (out.length >= n) return; if (c === w || (strict && kind(c) !== k) || overlap(c, w)) continue; const g = get(c); if (!g || used.includes(g.toLowerCase())) continue; if (strict && g.length > right.length * 2.6 + 12) continue; used.push(g.toLowerCase()); out.push(g) } };
  go(shuf(T.w), true); if (out.length < n) go(shuf(d.words).slice(0, 400), true); if (out.length < n) go(shuf(d.words), false);
  return out;
}
const gapOf = w => { const m = w.ex && w.ex.match(/\[([^\]]+)\]/g); return m && m.length === 1 ? m[0].slice(1, -1) : '' };
const low = (w, g) => /^[A-ZÇË]/.test(w.w.replace(/^to /, '')) || /^[A-Z]{2}/.test(g) || /^I\b/.test(g) ? g : g[0].toLowerCase() + g.slice(1);
const typable = w => kind(w) !== 's' && w.w.split(' / ')[0].replace(/\([^)]*\)/g, '').replace(/^to /, '').trim().split(' ').length <= 3 && w.w.length <= 44 && !/…|\.\.\./.test(w.w);

/* ---------- Fragen ---------- */
const qWahl = (w, dir) => { const get = dir === 'd' ? x => x.w : mean; return { t: 'wahl', w, dir, a: get(w), o: shuf([get(w), ...others(w, get)]) } };
const qLuecke = w => { const g = gapOf(w); const get = x => { const y = gapOf(x); return y ? low(x, y) : '' }; return { t: 'luecke', w, a: low(w, g), o: shuf([low(w, g), ...others(w, get)]) } };
const qHoer = w => ({ ...qWahl(w, 'f'), t: 'hoer' });
const qSchreib = w => ({ t: 'schreib', w, a: w.w });
const qKarte = w => ({ t: 'karte', w });
function qFor(w) {                                      // passende Übung je nach Lernstufe
  const b = PP[L].w[w.w]?.[0] || 0;
  if (b >= 3 && typable(w) && Math.random() < .6) return qSchreib(w);
  if (b >= 1 && gapOf(w) && Math.random() < .4) return qLuecke(w);
  return qWahl(w, b >= 2 && Math.random() < .6 ? 'd' : 'f');
}
const SQN = ['', 'një', 'dy', 'tre', 'katër', 'pesë', 'gjashtë', 'shtatë', 'tetë', 'nëntë', 'dhjetë', 'njëmbëdhjetë', 'dymbëdhjetë', 'trembëdhjetë', 'katërmbëdhjetë', 'pesëmbëdhjetë', 'gjashtëmbëdhjetë', 'shtatëmbëdhjetë', 'tetëmbëdhjetë', 'nëntëmbëdhjetë'];
const SQT = ['', '', 'njëzet', 'tridhjetë', 'dyzet', 'pesëdhjetë', 'gjashtëdhjetë', 'shtatëdhjetë', 'tetëdhjetë', 'nëntëdhjetë'];
function sqNum(n) {
  if (n === 0) return 'zero';
  const a = [];
  if (n >= 1000) { a.push(sqNum(Math.floor(n / 1000)) + ' mijë'); n %= 1000 }
  if (n >= 100) { a.push(SQN[Math.floor(n / 100)] + 'qind'); n %= 100 }
  if (n >= 20) { a.push(SQT[Math.floor(n / 10)]); n %= 10 }
  if (n) a.push(SQN[n]);
  return a.join(' e ');
}
const PERS = ['unë', 'ti', 'ai', 'ne', 'ju', 'ata'], PDE = ['ich', 'du', 'er', 'wir', 'ihr', 'sie'];
const KAM = ['kam', 'ke', 'ka', 'kemi', 'keni', 'kanë'], JAM = ['jam', 'je', 'është', 'jemi', 'jeni', 'janë'];
const ADJ = [['i madh', 'e madhe', 'groß'], ['i vogël', 'e vogël', 'klein'], ['i mirë', 'e mirë', 'gut'], ['i keq', 'e keqe', 'schlecht'], ['i ri', 'e re', 'neu'], ['i vjetër', 'e vjetër', 'alt'], ['i shtrenjtë', 'e shtrenjtë', 'teuer'], ['i lirë', 'e lirë', 'billig'], ['i rëndësishëm', 'e rëndësishme', 'wichtig'], ['i njohur', 'e njohur', 'bekannt'], ['i sigurt', 'e sigurt', 'sicher'], ['i veçantë', 'e veçantë', 'besonders']];
const NOM = [['libër', 'ein Buch', 0], ['qytet', 'eine Stadt', 0], ['çmim', 'ein Preis', 0], ['aksion', 'eine Aktie', 0], ['projekt', 'ein Projekt', 0], ['investim', 'eine Investition', 0], ['telefon', 'ein Telefon', 0], ['shtëpi', 'ein Haus', 1], ['kompani', 'eine Firma', 1], ['bankë', 'eine Bank', 1], ['banesë', 'eine Wohnung', 1], ['makinë', 'ein Auto', 1], ['ide', 'eine Idee', 1], ['shkollë', 'eine Schule', 1]];
const mk = (g, q, a, wrong, e) => { const o = uniq([a, ...wrong.filter(x => x && x !== a)]).slice(0, 4); return { q, o, e, g, gen: 1 } };
const GEN = {
  irr(g) {
    const v = pick(D[L].verbs.en), past = v.v !== 'be' && Math.random() < .5, a = past ? v.a : v.b;
    const soft = 'show shrink spring sink'.includes(v.v) || v.v === 'hang', reg = /e$/.test(v.v) ? v.v + 'd' : v.v + 'ed', w = shuf(soft ? [v.v, v.v + 'en', v.v + 'eded'] : [v.a, v.b, reg, v.v]).concat([v.v.replace(/e$/, '') + 'en', v.v + 's']).filter(x => !x.includes('/'));
    return mk(g, past ? `Yesterday they ___ . (${v.v}, past simple)` : `They have ___ . (${v.v}, participle)`, a, w, `${v.v}, ${v.a}, ${v.b}`);
  },
  praes(g) { const v = pick(D[L].verbs.sq), i = rnd(6); return mk(g, `${PERS[i]} ___ (${v.v})`, v.pr[i], shuf(v.pr).concat(shuf(v.ao)), 'E tashmja: ' + v.pr.join(', ')) },
  aor(g) { const v = pick(D[L].verbs.sq), i = rnd(6); return mk(g, `Dje ${PERS[i]} ___ (${v.v})`, v.ao[i], shuf(v.ao).concat(shuf(v.pr)), 'E kryera e thjeshtë: ' + v.ao.join(', ')) },
  perf(g) {
    const v = pick(D[L].verbs.sq.filter(x => !['jam', 'kam'].includes(x.v))), i = rnd(6), refl = v.ao[0].startsWith('u '), aux = refl ? JAM : KAM, r = Math.random();
    if (r < .4) return mk(g, `${PERS[i]} ${aux[i]} ___ (${v.v})`, v.pt, [v.ao[2].replace(/^u /, ''), v.pr[2], v.pr[0], v.ao[3].replace(/^u /, '')], `E kryera: ${PERS[i]} ${aux[i]} ${v.pt}`);
    if (r < .7) return mk(g, `${PERS[i]} ___ ${v.pt} (${v.v}, e kryera)`, aux[i], shuf(aux), `E kryera me «${refl ? 'jam' : 'kam'}»: ${aux.join(', ')}`);
    const j = pick([0, 3, 5]); return mk(g, `Nesër ${PERS[j]} do të ___ (${v.v})`, v.pr[j], shuf(v.pr.filter((_, k) => k !== j)).concat(v.pt, v.ao[2]), `E ardhmja: do të ${v.pr[j]}`);
  },
  zahl(g) {
    const n = pick([() => 11 + rnd(89), () => 101 + rnd(899), () => (1 + rnd(39)) * 1000 + rnd(10) * 100 + rnd(100)])(), s = String(n), alt = [];
    for (let k = 0; alt.length < 6 && k < 60; k++) { let x; const a = s.split(''), i = rnd(a.length), j = rnd(a.length); if (k % 3 === 0) { [a[i], a[j]] = [a[j], a[i]]; x = +a.join('') } else if (k % 3 === 1) { a[i] = String((+a[i] + 1 + rnd(8)) % 10); x = +a.join('') } else x = n + pick([-10, 10, -1, 1, 100, -100, 1000]); if (x > 0 && x !== n && String(x).length === s.length && !alt.includes(x)) alt.push(x) }
    return Math.random() < .5 ? mk(g, `${n >= 1000 ? 'Indeksi u mbyll në' : 'Kushton'} ${sqNum(n)} ${n >= 1000 ? 'pikë' : 'euro'}. Cili numër është?`, nf(n), alt.map(nf), `${nf(n)} = ${sqNum(n)}`)
      : mk(g, `Si shkruhet ${nf(n)} me fjalë?`, sqNum(n), alt.map(sqNum), `${nf(n)} = ${sqNum(n)}`);
  },
  uhr(g) {
    const say = (h, m) => { const H = x => SQN[(x - 1) % 12 + 1]; return m === 0 ? H(h) : m === 30 ? H(h) + ' e gjysmë' : m === 15 ? H(h) + ' e një çerek' : m === 45 ? H(h + 1) + ' pa një çerek' : m < 30 ? H(h) + ' e ' + sqNum(m) : H(h + 1) + ' pa ' + sqNum(60 - m) };
    const f = (h, m) => h + ':' + String(m).padStart(2, '0'), M = [0, 5, 10, 15, 20, 30, 40, 45, 50, 55], h = 1 + rnd(12), m = pick(M);
    const alt = [[h, 60 - m === 60 ? 30 : 60 - m], [h % 12 + 1, m], [(h + 10) % 12 + 1, m], [h, pick(M)]].filter(x => x[1] < 60 && (x[0] !== h || x[1] !== m));
    return Math.random() < .5 ? mk(g, `Ora është ${say(h, m)}. Cila orë është?`, f(h, m), alt.map(x => f(...x)), `${f(h, m)} = ${say(h, m)}`) : mk(g, `Sa është ora? (${f(h, m)})`, say(h, m), alt.map(x => say(...x)), `${f(h, m)} = ${say(h, m)}`);
  },
  bestimmt(g) {
    const w = pick(D[L].words.filter(x => x.f.startsWith('e pashquar: ') && !x.w.includes(' '))), i = w.f.slice(12), s = i.replace(/[ëe]$/, '');
    return mk(g, `një ${i} → ___ (trajta e shquar)`, w.w, shuf([i + 'i', i + 'u', s + 'a', i + 'ja', s + 'i', s + 'u', i + 'a']).filter(x => !/ëi|ëu|ëa|ëja|aa|ii$/.test(x) || Math.random() < .2), `${i} → ${w.w}`);
  },
  artikel(g) { const n = pick(NOM), a = pick(ADJ), x = a[n[2]]; return mk(g, `një ${n[0]} ___ · ${a[0].slice(2) === a[1].slice(2) ? a[0].slice(2) : a[0].slice(2) + ' / ' + a[1].slice(2)}`, x, [a[1 - n[2]], 'të' + x.slice(1), 'së' + x.slice(1)], `«${n[0]}» është ${n[2] ? 'femëror: e' : 'mashkullor: i'}. një ${n[0]} ${x}`) }
};
function qGram(id) {
  const G = D[L].gram, p = PP[L]; let g = G.find(x => x.id === id);
  if (!g) {                                             // gemischt: schwache Themen kommen öfter
    const wt = G.map(x => { const s = p.g[x.id]; return s ? 1 + 3 * s[1] / (s[0] + s[1]) : 2 }), sum = wt.reduce((a, b) => a + b, 0); let r = Math.random() * sum; g = G[G.length - 1]; for (let i = 0; i < G.length; i++) { r -= wt[i]; if (r <= 0) { g = G[i]; break } }
  }
  if (g.gen && (!g.q.length || Math.random() < .5)) return gq(GEN[g.gen](g.id));
  const old = g.q.filter(q => p.f[q.q + q.o[0]] && !recent.includes(q.q + q.o[0]));       // früher falsch: zuerst
  let c = old.length && Math.random() < .5 ? old : g.q.filter(q => !recent.includes(q.q + q.o[0]));
  if (!c.length) { recent = recent.filter(r => !g.q.some(q => q.q + q.o[0] === r)); c = g.q }
  const q = pick(c); recent = recent.concat(q.q + q.o[0]).slice(-60);
  return gq(q);
}
const gq = q => ({ t: 'gram', q: q.q, a: q.o[0], o: shuf(q.o), e: q.e, g: q.g, key: q.gen ? '' : q.q + q.o[0] });

/* ---------- Aus den Nachrichten ---------- */
const COL = 'according to|of from;responsible for|to;accused of|;charged with|;due to|;based on|in;depends on|;depend on|;because of|;thousands of|;hundreds of|;dozens of|;millions of|;tens of|;a number of|;in response to|;instead of|;focus on|;focused on|;linked to|with;leading to|;led to|;aimed at|;capable of|;interested in|;increase in|of by;rise in|of by to;decline in|of;drop in|of by;as a result of|;in front of|;ahead of|;in addition to|;access to|;threat to|from of;attack on|by in at from;attacks on|by in at from;ban on|;crackdown on|;invest in|;invested in|;sentenced to|;part of|;series of|;end of|to in;in the wake of|;in favour of|;in favor of|;committed to|;accusing of|;impact on|of;pressure on|from to by;according with|;victims of|;relations with|;member of|;members of|;most of|;one of|;some of|;group of|;thanks to|;belongs to|;known as|for to;instead of|;the use of|;lack of|;risk of|for to;number of|;similar to|;access for|;war on|with in;ready for|to;search for|by in;reasons for|;demand for|from in;call for|by to;calls for|by to from;calling for|;suspected of|;died of|from in at;prevent from|;suffering from|;recover from|;protect from|;separate from|;withdraw from|to;far from|;consists of|;agreed on|to with;agreement on|with by;talks with|on in;deal with|on in to for'.split(';').map(x => { const [c, no] = x.split('|'), i = c.lastIndexOf(' '); return { a: c.slice(0, i), p: c.slice(i + 1), no: (no || '').split(' ') } });
const NOTIN = new Set('flat session exchange options futures current handy spread listing settlement correction rally default custody yield coupon clearing provision novel stake maturity goodwill kaluar turnover bill benchmark floor commodity chef gift para mall kur por që se nëse sepse mund duhet pas mes lart afër larg mbi nën rreth dy ari vit gjatë prej disa shumë vetëm tjetër mirë këtu tani'.split(' '));
let NW = { k: '', list: [] };
const sents = i => [i.title, ...String(i.desc || '').split(/(?<=[.!?])\s+/)].map(s => s.trim()).filter(s => s.length > 24 && s.length < 230 && !/…$|\.\.\.$/.test(s));
function sqForms(w) {
  const f = new Set(), a = w.w.toLowerCase(), P = [];
  if (/ \/ /.test(a)) { for (const x of a.split(' / ')) { const y = x.replace(/^(i|e) /, ''); if (y.length > 5 && !y.includes(' ')) f.add(y) } return f }
  if (a.includes(' ')) { if (a.split(' ').length <= 3) f.add(a); return f }
  f.add(a); const m = w.f.match(/^(?:një (.+?), disa (.+)|e pashquar: (.+))$/), ind = m ? (m[1] || m[3]) : '';
  if (m) { f.add(ind); if (m[2]) { P.push(m[2]) } }
  if (/[iu]$/.test(a) && ind) { f.add(a + 'n'); f.add(a + 't') }
  if (/a$/.test(a) && ind) { if (/ë$/.test(ind)) { f.add(ind + 'n'); f.add(ind + 's') } else if (/e$/.test(ind)) { f.add(ind + 'n'); f.add(ind + 's') } else if (/i$/.test(ind)) { f.add(ind + 'në'); f.add(ind + 'së') } }
  for (const p of P) for (const e of ['t', 've', 'vet', 'ët']) f.add(p + e);
  if (/oj$/.test(a)) { const s = a.slice(0, -2); for (const e of ['oi', 'on', 'ojnë', 'uan', 'uar', 'ojë']) f.add(s + e) }
  return f;
}
function newsIndex() {
  const l = L, it = (window.U2D?.news?.() || []).filter(i => i.cat === l), k = l + it.length + (it[0]?.link || '') + D[l].words.length;
  if (NW.k === k) return NW.list;
  const idx = new Map();
  for (const w of D[l].words) {
    if (w.amb || NOTIN.has(w.w)) continue; let F;
    if (l === 'en') { const b = w.w.toLowerCase().replace(/\([^)]*\)/g, '').replace(/^to /, '').trim(); if (b.includes(' / ')) continue; F = [b]; if (w.w.startsWith('to ')) { const f = b.split(' ')[0], r = b.slice(f.length), s = f.replace(/e$/, ''); if (!/[^aeiou][aeiou][^aeiouwxy]$/.test(f) || f.length > 6) F.push(f + 's' + r, s + 'ed' + r, s + 'ing' + r) } else if (!b.includes(' ') && /^(der|die|das) /.test(w.de)) F.push(b + 's') }
    else F = [...sqForms(w)];
    for (const f of F) if (f.length > 3 && !NOTIN.has(f) && !idx.has(f)) idx.set(f, w);
  }
  const out = [], per = {};
  for (const i of it) for (const s of uniq(sents(i))) {
    if (l === 'sq' && !/[ëç]/i.test(s)) continue;
    const tk = [...s.matchAll(/[\p{L}'’-]+/gu)];
    for (let a = 0; a < tk.length; a++) for (let n = 3; n > 0; n--) {
      if (a + n > tk.length) continue; const b = tk[a + n - 1], st = tk[a].index, en = b.index + b[0].length, t = s.slice(st, en); if (n > 1 && /[^\p{L}'’ -]/u.test(t)) continue;
      const w = idx.get(t.toLowerCase()); if (!w || (per[w.w] = (per[w.w] || 0) + 1) > 3) continue;
      if (l === 'en' && a > 0 && /^[A-Z]/.test(t) && !/^[A-Z]{2}/.test(t)) continue;
      out.push({ t: 'nwort', w, s: [s.slice(0, st), t, s.slice(en)], i }); break;
    }
    if (l === 'en') for (const c of COL) { const m = s.match(new RegExp('\\b(' + c.a + ') (' + c.p + ')\\b', 'i')); if (m) { const x = m.index + m[1].length + 1; out.push({ t: 'npraep', c, s: [s.slice(0, x), m[2], s.slice(x + m[2].length)], i }) } }
  }
  NW = { k, list: out }; return out;
}
function qNews(n) {
  const all = shuf(newsIndex()), out = [], used = new Set();
  const w = all.filter(x => x.t === 'nwort').sort((a, b) => (PP[L].w[a.w.w] ? 1 : 0) - (PP[L].w[b.w.w] ? 1 : 0)), p = all.filter(x => x.t === 'npraep');
  const add = x => { const k = x.w ? x.w.w : x.c.a + x.i.link; if (used.has(k) || recent.includes('n' + k)) return; used.add(k); recent = recent.concat('n' + k).slice(-60); if (x.w) out.push({ ...x, a: mean(x.w), o: shuf([mean(x.w), ...others(x.w, mean)]) }); else { const o = shuf(['to', 'of', 'on', 'in', 'for', 'with', 'at', 'from', 'by']).filter(y => y !== x.c.p && !x.c.no.includes(y)).slice(0, 3); out.push({ ...x, a: x.c.p, o: shuf([x.c.p, ...o]) }) } };
  const np = Math.min(p.length, Math.round(n * .3)); for (const x of p) { if (out.length >= np) break; add(x) } for (const x of w) { if (out.length >= n) break; add(x) } for (const x of p) { if (out.length >= n) break; add(x) }
  if (out.length < Math.min(n, 5)) recent = recent.filter(x => x[0] !== 'n');
  return shuf(out);
}

/* ---------- Runden ---------- */
function build(m, o) {
  const N = 10, T = { topic: o.topic };
  if (m === 'karten') return pickWords(N, T).map(qKarte);
  if (m === 'wahl') return pickWords(N, T).map((w, i) => qWahl(w, i % 2 ? 'd' : 'f'));
  if (m === 'schreib') return pickWords(N, { ...T, f: typable }).map(qSchreib);
  if (m === 'luecke') return pickWords(N, { ...T, f: w => !!gapOf(w) }).map(qLuecke);
  if (m === 'hoer') return pickWords(N, { ...T, f: w => w.w.length < 40 }).map(qHoer);
  if (m === 'gram') return Array.from({ length: N }, () => qGram(o.g));
  if (m === 'news') return qNews(N);
  // Lernrunde: erst fällige Wörter. Neue kommen dazu, wenn wenig fällig ist, und jedes neue Wort wird dreimal abgefragt.
  const p = PP[L], t = day(), due = D[L].words.filter(w => p.w[w.w] && p.w[w.w][1] <= t).length, nn = due >= 10 ? 0 : due >= 5 ? 2 : 4;
  const ws = pickWords(due >= 10 ? 10 : Math.min(due, 9) + nn || 4, { due: 10, neu: nn }), nw = ws.filter(w => !p.w[w.w]).slice(0, Math.max(nn, 0)), old = ws.filter(w => p.w[w.w]);
  const q = shuf([...old.map(qFor), qGram(), qGram(), qGram()]);
  nw.forEach((w, i) => {
    let at = Math.min(q.length, i * 4); q.splice(at, 0, { t: 'neu', w });
    for (const y of [qWahl(w, 'f'), gapOf(w) ? qLuecke(w) : qWahl(w, 'd'), typable(w) ? qSchreib(w) : qWahl(w, 'd')]) { at = Math.min(q.length, at + 3); q.splice(at, 0, y) }
  });
  return q;
}
function start(m, o = {}) {
  if (m === 'gram' && o.g === undefined) o.g = '';
  S = { m, o, q: build(m, o), i: 0, ok: 0, n: 0, bad: [], done: null, flip: false };
  view = { n: 'ueb', back: view.n === 'ueb' ? view.back : view }; draw(); top();
}
const top = () => window.scrollTo({ top: 0 });
function grade(q, ok) {
  const p = PP[L], t = day(), d = p.d[t] || (p.d[t] = [0, 0]);
  d[0]++; if (ok) d[1]++;
  for (const k in p.d) if (+k < t - 60) delete p.d[k];
  if (q.w) {
    const s = p.w[q.w.w] || (p.w[q.w.w] = [0, 0, 0, 0]);
    if (ok) { if (s[1] <= t) { s[0] = Math.min(s[0] + 1, GAP.length - 1); s[1] = t + GAP[s[0]] } s[2]++ } else { s[0] = 1; s[1] = t + 1; s[3]++ }
  } else if (q.g) { const s = p.g[q.g] || (p.g[q.g] = [0, 0]); s[ok ? 0 : 1]++; if (q.key) { if (ok) delete p.f[q.key]; else p.f[q.key] = 1 } }
  save();
}
const fold = s => s.toLowerCase().replace(/ë/g, 'e').replace(/ç/g, 'c');
const norm = s => s.toLowerCase().replace(/\([^)]*\)/g, '').replace(/[’`´]/g, "'").replace(/[.,!?…]/g, '').replace(/^\s*(to|the|an?|një)\s+/, '').replace(/\s+/g, ' ').trim();
function lev(a, b) { const d = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const c = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c } } return d[b.length] }
function goals(w) { const a = w.w.split(' / ').flatMap(y => [y, y.replace(/\([^)]*\)/g, ' ')]); const m = w.f.match(/^(?:një (.+?), disa (.+)|e pashquar: (.+))$/); if (m) a.push(m[1] || m[3]); const k = w.w.match(/\(([A-Z]{2,})\)/); if (k) a.push(k[1]); return uniq(a.map(norm)).filter(Boolean) }
function check(w, v) {
  const y = norm(v), g = goals(w); if (!y) return { ok: false };
  if (g.includes(y)) return { ok: true };
  if (g.some(z => fold(z) === fold(y))) return { ok: true, note: x('n1', w.w) };
  const alt = D[L].words.find(c => c !== w && overlap(c, w) && goals(c).includes(y)); if (alt) return { ok: true, note: x('n2', w.w) };
  if (g.some(z => z.length > 5 && lev(fold(z), fold(y)) === 1)) return { ok: true, note: x('n3', w.w) };
  return { ok: false };
}
/* Was falsch war, kommt in derselben Runde so oft zurück, bis es zweimal richtig war. */
function again(q, need, dist) {
  let n = { ...q, ...(q.o ? { o: shuf(q.o) } : {}) };
  if (q.w && /^(wahl|luecke|schreib)$/.test(q.t)) n = S.m === 'schreib' || (need === 1 && typable(q.w)) ? qSchreib(q.w) : need === 1 ? qWahl(q.w, 'd') : qWahl(q.w, 'f');
  S.q.splice(Math.min(S.q.length, S.i + 1 + dist), 0, { ...n, rep: 1, need });
}
function judge(q, ok) {
  if (!q.rep) { S.n++; if (ok) S.ok++; else if (!S.bad.some(b => q.w ? b.w === q.w : b.q && b.q === q.q && b.a === q.a)) S.bad.push(q) }
  if (!ok) again(q, 2, 2); else if (q.need > 1) again(q, q.need - 1, 4);
  grade(q, ok);
}
const mustCopy = (q, d) => d && !d.ok && !d.copied && q.w && q.t !== 'karte' && typable(q.w);
function answer(ok, given, note) {
  const q = S.q[S.i]; if (S.done) return;
  S.done = { ok, given, note }; judge(q, ok); draw();
  const c = box.querySelector('#lCopy'), b = box.querySelector('#lNext'); if (c) c.focus({ preventScroll: true }); else if (b) b.focus({ preventScroll: true });
  if (b) { const r = b.getBoundingClientRect(), nb = document.getElementById('bbar'), h = innerHeight - (nb && getComputedStyle(nb).display !== 'none' ? 100 : 16); if (r.bottom > h) window.scrollBy({ top: r.bottom - h, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }) }
}
function next() { S.i++; S.done = null; S.flip = false; S.rule = false; draw(); top(); const i = box.querySelector('#lIn'); if (i) i.focus({ preventScroll: true }) }

/* ---------- Vorlesen ---------- */
let voices = []; const vs = () => { try { voices = speechSynthesis.getVoices() } catch (e) {} };
if ('speechSynthesis' in window) { vs(); speechSynthesis.addEventListener?.('voiceschanged', () => { const h = !!voice(); vs(); if (h !== !!voice() && view.n === 'home' && D[L]) draw() }) }
const voice = () => { const v = voices.filter(y => y.lang.toLowerCase().replace('_', '-').startsWith(L)); return L === 'en' ? v.find(y => /Samantha|Daniel|Google UK English Female|Google US/.test(y.name)) || v.find(y => /en-(gb|us)/i.test(y.lang.replace('_', '-'))) || v[0] : v[0] };
function say(t) { const v = voice(); if (!v) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t.replace(/\([^)]*\)/g, '').replace(/ \/ /g, ', ')); u.voice = v; u.lang = v.lang; u.rate = .92; speechSynthesis.speak(u) } catch (e) {} }
const snd = t => voice() ? `<button class="lsnd" data-say="${esc(t)}" aria-label="${x('say')}">${IC.snd}</button>` : '';

/* ---------- Anzeige ---------- */
const head = (t, s) => `<div class="lhead"><button class="ib" id="lBack" aria-label="${x('back')}">${IC.back}</button><div><h2>${esc(t)}</h2>${s ? `<span>${esc(s)}</span>` : ''}</div></div>`;
const sure = w => (PP[L].w[w.w]?.[0] || 0) >= 4;
const pct = s => Math.round(s[0] / (s[0] + s[1]) * 100);
const bar = (a, b) => `<i class="lbar"><i style="width:${b ? Math.max(a ? 2 : 0, Math.min(100, a / b * 100)) : 0}%"></i></i>`;
const german = w => HELP ? `<p class="lger" lang="de">${esc(w.de)}${w.x2 ? `<br>${esc(w.x2)}` : ''}</p>` : '';
const wInfo = (w, noex) => `${w.f ? `<p class="lf">${esc(w.f)}</p>` : ''}${w.ex && !noex ? `<p class="lex">${markd(w.ex)}</p>` : ''}${german(w)}`;
const open2 = {};                                       // lange Listen: erst sechs Zeilen, Rest auf Wunsch
const fold2 = (a, k, f) => (open2[k] ? a : a.slice(0, 6)).map(f).join('') + (a.length > 6 ? `<button class="lmore" data-op="${k}">${open2[k] ? x('less') : x('every', a.length)}</button>` : '');
function vHome() {
  const d = D[L], p = PP[L], t = day(), due = d.words.filter(w => p.w[w.w] && p.w[w.w][1] <= t).length, known = d.words.filter(sure).length, seen = d.words.filter(w => p.w[w.w]).length, td = p.d[t] || [0, 0];
  const wk = Array.from({ length: 7 }, (_, i) => { const k = t - 6 + i; return { v: p.d[k]?.[0] || 0, l: x('wd')[k % 7] } }), mx = Math.max(20, ...wk.map(y => y.v));
  const M = ['karten', 'wahl', 'schreib', 'luecke']; if (voice()) M.push('hoer'); if ((window.U2D?.news?.() || []).some(i => i.cat === L)) M.push('news');
  const TP = T => { const s = T.w.filter(sure).length, g = T.w.filter(w => p.w[w.w]).length; return `<button class="lrow" data-topic="${T.id}"><span><b>${esc(T.t)}</b><small>${g ? x('beg', g, T.w.length, s) : x('nw', T.w.length)}</small></span>${bar(g, T.w.length)}${IC.go}</button>` };
  const er = Object.keys(p.f).length;
  return `<section class="glass lstart"><div><h2>${seen ? x('on') : x('go')}</h2><p>${due ? x('due', due) + ' ' : ''}${x('mix')}</p><button class="pri" data-ue="lernen">${due >= 10 ? x('rep') : x('start')}</button></div>
   ${wk.some(y => y.v) ? `<div class="lweek" role="img" aria-label="${x('week')}: ${wk.map(y => y.l + ' ' + y.v).join(', ')}">${wk.map((y, i) => `<span class="${i === 6 ? 'on' : ''}"><i style="height:${Math.max(4, y.v / mx * 100)}%"></i><small>${y.l}</small></span>`).join('')}</div>` : ''}
   <div class="lsum">${bar(td[0], GOAL)}<p>${x('today', td[0], td[0] ? Math.round(td[1] / td[0] * 100) : 0)} ${x('known', known, d.words.length)}</p></div></section>
  <h3 class="lh">${x('ex')}</h3><div class="lgrid">${M.map(k => `<button class="glass" data-ue="${k}"><b>${x(k)}</b><small>${x(k + '2')}</small></button>`).join('')}</div>
  <h3 class="lh">${x('gram')}</h3><section class="glass lbox"><button class="lrow" data-gram=""><span><b>${x('all')}</b><small>${er ? x('errs', er) : x('weak')}</small></span>${IC.go}</button>${fold2(d.gram, 'og', g => { const s = p.g[g.id]; return `<button class="lrow" data-gt="${g.id}"><span><b>${esc(g.t)}</b><small>${s ? x('done', s[0] + s[1], pct(s)) : g.gen ? x('inf') : x('nq', g.q.length)}</small></span>${IC.go}</button>` })}</section>
  <h3 class="lh">${x('lists')}</h3><input class="lsearch" id="lSearch" type="search" placeholder="${x('search')}" autocomplete="off" autocapitalize="off" aria-label="${x('search')}"><div id="lHits"></div>
  <section class="glass lbox">${fold2(d.topics, 'ow', TP)}</section>
  <label class="lhelp"><input type="checkbox" id="lHelp" ${HELP ? 'checked' : ''}> ${x('help')}</label><p class="lnote">${x('note')}</p>`;
}
const wRow = w => { const s = PP[L].w[w.w]; return `<div class="vrow"><span class="lv">${s ? x('lv', s[0]) : x('neu')}</span><b>${esc(w.w)}</b>${snd(w.w)}<div class="m">${esc(mean(w))}</div>${w.f ? `<div class="x2">${esc(w.f)}</div>` : ''}${w.ex ? `<div class="x">${esc(plain(w.ex))}</div>` : ''}${HELP ? `<div class="x2" lang="de">${esc(w.de)}</div>` : ''}</div>` };
function vTopic() {
  const T = D[L].topics.find(y => y.id === view.id), n = view.n2 || 60, o = `data-tid="${T.id}"`;
  return head(T.t, x('nw2', T.w.length, T.w.filter(sure).length)) + `<div class="lgrid s"><button class="glass" data-ue="karten" ${o}><b>${x('karten')}</b></button><button class="glass" data-ue="wahl" ${o}><b>${x('wahl')}</b></button><button class="glass" data-ue="schreib" ${o} ${T.w.filter(typable).length < 5 ? 'hidden' : ''}><b>${x('schreib')}</b></button><button class="glass" data-ue="luecke" ${o} ${T.w.filter(gapOf).length < 8 ? 'hidden' : ''}><b>${x('luecke')}</b></button></div>
  <section class="glass lbox lw">${T.w.slice(0, n).map(wRow).join('')}${T.w.length > n ? `<button id="lMore">${x('more', Math.min(200, T.w.length - n))}</button>` : ''}</section>`;
}
function vRegel() {
  const g = D[L].gram.find(y => y.id === view.id), s = PP[L].g[g.id];
  return head(g.t, s ? x('done', s[0] + s[1], pct(s)) : '') + `<section class="glass lrule"><h3>${x('rule')}</h3><ul>${g.r.map(r => `<li>${esc(r)}</li>`).join('')}</ul><button class="pri" data-gram="${g.id}">${x('prac')}</button></section>`;
}
const keys = () => L === 'sq' ? '<button type="button" class="lch" data-ch="ë">ë</button><button type="button" class="lch" data-ch="ç">ç</button>' : '';
function vUeb() {
  const q = S.q[S.i], g = S.m === 'gram' && S.o.g ? D[L].gram.find(y => y.id === S.o.g).t : S.o.topic ? D[L].topics.find(y => y.id === S.o.topic).t : '';
  const H = g ? head(g, x(S.m)) : head(x(S.m));
  if (!S.q.length) return H + `<section class="glass lq"><p class="lbig">${x('empty')}</p><p class="ldf">${x('empty2')}</p></section>`;
  if (!q) return H + `<section class="glass lq lend"><p class="lbig">${x('res', S.ok, S.n)}</p><p class="ldf">${S.bad.length ? x('r2') : x('r1')}</p><div class="lact"><button class="pri" id="lAgain">${x('again')}</button>${S.bad.length ? `<button id="lBad">${x('bad2')}</button>` : ''}<button id="lEnd">${x('end')}</button></div></section>${S.bad.length ? `<h3 class="lh">${x('hard')}</h3><section class="glass lbox lw">${S.bad.map(b => b.w ? wRow(b.w) : `<div class="vrow"><b>${esc(b.t === 'npraep' ? b.s.join('') : b.q.includes('___') ? b.q.replace(/___/, b.a) : b.a)}</b><div class="m">${esc(b.e || b.c.a + ' ' + b.c.p)}</div></div>`).join('')}</section>` : ''}`;
  const pr = `<div class="lprog"><i style="width:${S.i / S.q.length * 100}%"></i></div>`, d = S.done; let b = '', task = '';
  const opts = () => `<div class="lopts">${q.o.map((o, i) => `<button data-o="${i}" class="${d ? o === q.a ? 'r' : o === d.given ? 'f' : 'z' : ''}" ${d ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>`;
  const gap = (s, a) => esc(s).replace(/___ (?=[.,?!])/, '___').replace('___', d ? `<b class="lgap">${esc(a)}</b>` : '<span class="lgap">&nbsp;</span>');
  if (q.t === 'neu') { task = x('tNew'); b = `<p class="lbig">${esc(q.w.w)} ${snd(q.w.w)}</p><p class="lde">${esc(mean(q.w))}</p>${wInfo(q.w)}<div class="lact"><button class="pri" id="lNext">${x('got')}</button></div>` }
  else if (q.t === 'karte') { task = PP[L].w[q.w.w] ? x('tRep', PP[L].w[q.w.w][0]) : x('tNew'); b = `<button class="lcard" id="lFlip"><span class="lbig">${esc(q.w.w)}</span>${S.flip ? `<span class="lde">${esc(mean(q.w))}</span>${wInfo(q.w).replace(/<(\/?)p/g, '<$1span')}` : `<span class="ltap">${x('flip')}</span>`}</button>${snd(q.w.w)}${S.flip ? `<div class="lact two"><button class="no" id="lNo">${x('no')}</button><button class="yes" id="lYes">${x('yes')}</button></div>` : ''}` }
  else if (q.t === 'wahl') { task = q.dir === 'd' ? x('tWord') : x('tMean'); b = `<p class="${q.dir === 'd' ? 'lsent' : 'lbig'}">${esc(q.dir === 'd' ? hide(q.w) : q.w.w)} ${q.dir === 'd' ? '' : snd(q.w.w)}</p>${opts()}` }
  else if (q.t === 'hoer') { task = x('tHear'); b = `<p class="lbig">${d ? esc(q.w.w) + ' ' : ''}${snd(q.w.w)}</p>${opts()}` }
  else if (q.t === 'luecke') { task = x('tGap'); b = `<p class="lsent">${gap(q.w.ex.replace(/\[[^\]]+\]/, '___'), gapOf(q.w))}</p><p class="ldf">${x('hint')} ${esc(hide(q.w))}</p>${opts()}` }
  else if (q.t === 'schreib') { const m = q.a.split(' / ')[0].replace(/\([^)]*\)/g, '').replace(/^to /, '').trim(), hint = m.split(' ').map((y, i) => (i ? '' : y[0]) + '_'.repeat(y.length - (i ? 0 : 1))).join('  '); task = x('tType'); b = `<p class="lsent">${esc(hide(q.w))}</p>${d ? '' : `<p class="lhint">${esc(hint)}</p>`}<form class="lForm"><input id="lIn" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="${x('ans')}" value="${d ? esc(d.given) : ''}" ${d ? 'disabled' : ''} class="${d ? d.ok ? 'r' : 'f' : ''}">${d ? '' : `<div class="lact">${keys()}<button class="pri">${x('check')}</button><button type="button" id="lSkip">${x('dunno')}</button></div>`}</form>` }
  else if (q.t === 'gram') { const y = D[L].gram.find(z => z.id === q.g); task = y ? y.t : x('gram'); b = `<p class="lsent">${gap(q.q, q.a)}</p>${opts()}` }
  else if (q.t === 'nwort') { task = x('tX', q.s[1]); b = `<p class="lsent">${esc(q.s[0])}<b>${esc(q.s[1])}</b>${esc(q.s[2])}</p>${opts()}` }
  else if (q.t === 'npraep') { task = x('tPrep'); b = `<p class="lsent">${gap(q.s[0] + '___' + q.s[2], q.s[1])}</p>${opts()}` }
  let fb = '';
  if (d && q.t !== 'karte') {
    const inf = q.t === 'gram' ? `<p class="lexp">${esc(q.e)}</p>` : q.t === 'npraep' ? `<p class="lexp">${x('fix')} ${esc(q.c.a + ' ' + q.c.p)}</p>` : `<p class="lde2"><b>${esc(q.w.w)}</b> ${snd(q.w.w)}</p>${q.t === 'wahl' && q.dir === 'f' && d.ok ? '' : `<p class="ldf">${esc(mean(q.w))}</p>`}${wInfo(q.w, q.t === 'luecke')}`;
    const src = q.i ? `<p class="lsrc">${esc(q.i.src)}: <a href="${esc(q.i.link)}" target="_blank" rel="noopener">${esc(q.i.title)}</a></p>` : '', mc = mustCopy(q, d);
    fb = `<div class="lfb ${d.ok ? 'r' : 'f'}" role="status"><b>${d.ok ? x('ok') : x('bad')}</b>${d.note ? `<p>${esc(d.note)}</p>` : ''}${!d.ok && !q.w ? `<p>${x('is')} ${esc(q.a)}</p>` : ''}${inf}${src}<p class="lsrc">${!d.ok ? x('back2') : q.need > 1 ? x('once') : ''}</p></div>
    ${mc ? `<form class="lForm" id="lCform"><label for="lCopy">${x('copy')}</label><input id="lCopy" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="next" placeholder="${esc(q.w.w.split(' / ')[0].replace(/ \([^)]*\)/, ''))}"></form>` : ''}<div class="lact">${mc ? keys() : ''}<button class="pri" id="lNext" ${mc ? 'disabled' : ''}>${x('next')}</button>${q.t === 'gram' && !d.ok ? `<button id="lRule">${x('showr')}</button>` : ''}</div>${S.rule && q.t === 'gram' ? `<ul class="lrul">${D[L].gram.find(y => y.id === q.g).r.map(r => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}`;
  }
  return H + pr + `<section class="glass lq"><p class="ltask">${esc(task)}</p>${b}${fb}</section>`;
}
function draw() {
  document.body.dataset.lv = view.n; box.lang = L;
  if (document.body.dataset.mv === 'voc') { const h = document.getElementById('scr'), u = document.getElementById('scrSub'); if (h) { h.textContent = x('title'); h.lang = L } if (u) u.textContent = '' }
  const sw = view.n === 'home' ? `<div class="tabs lsw">${Object.keys(LANG).map(k => `<button data-lang="${k}" class="${L === k ? 'on' : ''}">${LANG[k]}</button>`).join('')}</div>` : '';
  if (!D[L]) { box.innerHTML = sw + `<p class="ldf">${busy === 'err' ? x('err') : x('load')}</p>${busy === 'err' ? `<button id="lRetry">${x('retry')}</button>` : ''}`; return }
  box.innerHTML = sw + (view.n === 'topic' ? vTopic() : view.n === 'regel' ? vRegel() : view.n === 'ueb' ? vUeb() : vHome());
  const q = S && view.n === 'ueb' && S.q[S.i]; if (q && q.t === 'hoer' && !S.done && S.said !== S.i) { S.said = S.i; say(q.w.w) }
}
async function show() { if (D[L]) { draw(); return } const l = L; busy = '1'; draw(); try { await load(l); busy = null } catch (e) { busy = 'err' } if (l === L) draw() }

box.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const s = b.dataset, i = b.id;
  if (s.lang) { L = s.lang; sv('u2d.deck', L); recent = []; view = { n: 'home' }; S = null; show(); return }
  if (s.say !== undefined) { say(s.say); return }
  if (s.ch) { const f = box.querySelector('#lCopy') || box.querySelector('#lIn'), p = f.selectionStart ?? f.value.length; f.value = f.value.slice(0, p) + s.ch + f.value.slice(f.selectionEnd ?? p); f.focus(); f.setSelectionRange(p + 1, p + 1); f.dispatchEvent(new Event('input', { bubbles: true })); return }
  if (s.op) { open2[s.op] = !open2[s.op]; draw(); return }
  if (s.ue) { start(s.ue, s.tid ? { topic: s.tid } : {}); return }
  if (s.gram !== undefined) { start('gram', { g: s.gram }); return }
  if (s.gt) { view = { n: 'regel', id: s.gt, y: scrollY }; draw(); top(); return }
  if (s.topic) { view = { n: 'topic', id: s.topic, y: scrollY }; draw(); top(); return }
  if (s.o !== undefined) { const q = S.q[S.i], g = q.o[+s.o]; answer(g === q.a, g); return }
  if (i === 'lBack' || i === 'lEnd') { const o = view; view = view.n === 'ueb' ? view.back || { n: 'home' } : { n: 'home' }; S = null; try { speechSynthesis.cancel() } catch (y) {} draw(); window.scrollTo({ top: o.n !== 'ueb' && o.y || 0 }) }
  else if (i === 'lNext') { const q = S.q[S.i]; if (q.t === 'neu' && !PP[L].w[q.w.w]) { PP[L].w[q.w.w] = [0, 0, 0, 0]; save() } next() }
  else if (i === 'lRule') { S.rule = !S.rule; draw() }
  else if (i === 'lFlip') { S.flip = !S.flip; draw() }
  else if (i === 'lYes' || i === 'lNo') { judge(S.q[S.i], i === 'lYes'); next() }
  else if (i === 'lSkip') answer(false, '');
  else if (i === 'lAgain') start(S.m, S.o);
  else if (i === 'lBad') { const q = shuf(S.bad).map(y => ({ ...y, ...(y.o ? { o: shuf(y.o) } : {}) })); S = { ...S, q, i: 0, ok: 0, n: 0, bad: [], done: null, flip: false, said: -1 }; draw(); top() }
  else if (i === 'lMore') { view.n2 = (view.n2 || 60) + 200; draw() }
  else if (i === 'lRetry') show();
});
box.addEventListener('submit', e => {
  e.preventDefault(); if (e.target.id === 'lCform') { const b = box.querySelector('#lNext'); if (!b.disabled) b.click(); return }
  const q = S.q[S.i], v = box.querySelector('#lIn').value; if (!v.trim()) return; const r = check(q.w, v); answer(r.ok, v, r.note);
});
box.addEventListener('change', e => { if (e.target.id === 'lHelp') { HELP = e.target.checked; sv('u2d.lern.de', HELP) } });
box.addEventListener('input', e => {
  if (e.target.id === 'lCopy') { const q = S.q[S.i], v = fold(norm(e.target.value)), ok = goals(q.w).some(g => fold(g) === v); e.target.className = ok ? 'r' : ''; box.querySelector('#lNext').disabled = !ok; return }
  if (e.target.id !== 'lSearch') return; const fs = y => fold(y).replace(/ä/g, 'a').replace(/ö|oe/g, 'o').replace(/ü|ue/g, 'u').replace(/ß/g, 'ss'), v = fs(e.target.value.trim()), h = box.querySelector('#lHits'); if (v.length < 2) { h.innerHTML = ''; return }
  const sc = w => { const a = fs(w.w).replace(/^(to|i|e) /, ''), b = w.sn.map(fs); return a === v || b.includes(v) ? 0 : a.startsWith(v) || b.some(y => y.startsWith(v)) ? 1 : a.includes(v) ? 2 : v.length > 3 && fs(mean(w)).includes(v) ? 3 : 9 };
  const r = D[L].words.map(w => [sc(w), w]).filter(y => y[0] < 9).sort((a, b) => a[0] - b[0]).slice(0, 30);
  h.innerHTML = r.length ? `<section class="glass lbox lw">${r.map(y => wRow(y[1])).join('')}</section>` : `<p class="ldf">${x('none')}</p>`;
});
document.addEventListener('keydown', e => {
  if (document.body.dataset.mv !== 'voc' || view.n !== 'ueb' || !S || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('#ov:not([hidden])')) return; const q = S.q[S.i]; if (!q || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if (/^[1-4]$/.test(e.key) && q.o && !S.done) box.querySelector(`[data-o="${e.key - 1}"]`)?.click();
  else if (e.key === ' ' && q.t === 'karte' && e.target.tagName !== 'BUTTON') { e.preventDefault(); box.querySelector('#lFlip').click() }
});
window.LERN = { show, news: () => { if (view.n === 'home' && D[L] && document.body.dataset.mv === 'voc' && !box.querySelector('[data-ue=news]') && !box.querySelector('#lSearch')?.value) draw() }, _: () => ({ D, PP, S, view, GEN, TX, build, newsIndex, check, hide, mean, sqNum, L }) };
if (document.body.dataset.mv === 'voc') show();
})();
