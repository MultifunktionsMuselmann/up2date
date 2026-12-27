/* Kursverläufe für das Diagramm mit dem Finger-Punkt. Läuft im Browser und in Node (Test).
   Quellen: CNBC (Börsen, Währungen, Rohstoffe) und Bitstamp (Krypto). Beide erlauben den Abruf direkt aus dem Browser.
   KURVEN.laden(symbol, zeitraum) → { p:[[Zeit in ms, Kurs], …], base:Vergleichskurs, tag:'JJJJ-MM-TT' (nur 1D), art } */
(function (g) {
  const T = 864e5, MIN = 6e4;
  const C = { '^GDAXI': '.GDAXI', '^MDAXI': '.MDAXI', '^TECDAX': '.TECDAX', '^SDAXI': '.SDAXI', '^STOXX50E': '.STOXX50E', '^FTSE': '.FTSE', '^FCHI': '.FCHI', '^SSMI': '.SSMI', 'FTSEMIB.MI': '.FTMIB',
    '^IBEX': '.IBEX', '^AEX': '.AEX', 'XU100.IS': '.XU100', '^GSPTSE': '.GSPTSE', '^BVSP': '.BVSP', '^MXX': '.MXX', '^N225': '.N225', '^HSI': '.HSI', '000001.SS': '.SSEC', '^KS11': '.KS11', '^NSEI': '.NSEI',
    '^AXJO': '.AXJO', '^TWII': '.TWII', '399001.SZ': '.SZSC', 'CN50': '.FTXIN9', '^STI': '.STI' };
  const US = { '^DJI': '.DJI', '^GSPC': '.SPX', '^IXIC': '.IXIC', '^NDX': '.NDX', '^RUT': '.RUT', '^VIX': '.VIX' };
  const RUND = { 'GC=F': 'XAU=', 'SI=F': 'XAG=', 'HG=F': '@HG.1', 'BZ=F': '@LCO.1', 'CL=F': '@CL.1', 'NG=F': '@NG.1', 'DXY': '.DXY', 'DX-Y.NYB': '.DXY', 'EURUSD=X': 'EUR=', 'GBPUSD=X': 'GBP=', 'USDJPY=X': 'JPY=', 'USDCHF=X': 'CHF=' };
  const LAND = { DE: 'DE', PA: 'FR', AS: 'NL', SW: 'CH', L: 'GB', MI: 'IT', MC: 'ES', CO: 'DK', ST: 'SE', TO: 'CA', HE: 'FI', BR: 'BE', OL: 'NO', LS: 'PT', T: 'JP', HK: 'HK' };
  function quelle(s) {
    let m;
    if (C[s]) return { c: C[s] };
    if (US[s]) return { c: US[s], us: 1615 };
    if (RUND[s]) return { c: RUND[s], rund: 1 };
    if ((m = s.match(/^([A-Z]{6})=X$/))) return { c: m[1] + '=', rund: 1 };
    if ((m = s.match(/^([A-Z0-9]{2,6})-(EUR|USD)$/))) return { b: (m[1] + m[2]).toLowerCase(), rund: 1 };
    if ((m = s.match(/^([A-Z0-9]+(?:-[A-Z])?)\.([A-Z]{1,2})$/)) && LAND[m[2]]) return { c: m[1].replace('-', m[2] === 'CO' ? "'" : '.') + '-' + LAND[m[2]] };
    if (/^[A-Z]{1,5}(-[A-Z])?$/.test(s)) return { c: s.replace('-', '.'), us: 1600 };
    return null;
  }
  const hol = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(12e3) }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); };
  const std = t => new Date(t).toISOString().slice(0, 10).replace(/-/g, '') + '000000';
  // k = Uhrzeit in New York als JJJJMMTTHHMM
  async function cnbc(c, takt, von) {
    const j = await hol(`https://ts-api.cnbc.com/harmony/app/bars/${encodeURIComponent(c)}/${takt}/${std(von)}/${std(Date.now() + T)}/adjusted/EST5EDT.json`);
    return (j.barData?.priceBars || []).map(b => ({ t: +b.tradeTimeinMills, k: b.tradeTime.slice(0, 12), o: +b.open, c: +b.close })).filter(b => b.t && b.c > 0);
  }
  async function bitstamp(p, sek, n) {
    const j = await hol(`https://www.bitstamp.net/api/v2/ohlc/${p}/?step=${sek}&limit=${n}`);
    return (j.data?.ohlc || []).map(b => ({ t: b.timestamp * 1e3, o: +b.open, c: +b.close })).filter(b => b.c > 0);
  }
  /* Einzelne Nachzügler außerhalb der Handelszeit entfernen (z. B. ein Punkt am Sonntag mit dem alten Kurs) */
  function putzen(a, takt, rund) {
    const G = []; for (const b of a) { const l = G[G.length - 1]; if (l && b.t - l[l.length - 1].t <= Math.max(16 * MIN, takt * 2.2)) l.push(b); else G.push([b]); }
    return G.filter((l, i) => { if (l.length > (rund ? 6 : 3)) return true;
      const vor = G[i - 1]?.slice(-1)[0].c; return i === G.length - 1 && i > 0 && Date.now() - l[l.length - 1].t < 45 * MIN && l.some(b => b.c !== vor); }).flat();
  }
  // Nach Börsenschluss wiederholt die Quelle manchmal den letzten Kurs: Diese gerade Strecke weglassen
  function ende(a) { let n = a.length; while (n > 1 && a[n - 2].c === a[n - 1].c) n--; return a.length - n >= 4 ? a.slice(0, n) : a; }
  const zahl = k => Date.UTC(+k.slice(0, 4), +k.slice(4, 6) - 1, +k.slice(6, 8), +k.slice(8, 10) || 0, +k.slice(10, 12) || 0);
  // Handelstag: New Yorker Zeit plus 7 Stunden trifft für Asien, Europa, Amerika und den Devisenhandel immer das richtige Datum
  const handelstag = b => b.k ? new Date(zahl(b.k) + 7 * 36e5).toISOString().slice(0, 10) : new Date(b.t).toISOString().slice(0, 10);
  // Kurze Börsentage in New York (bis 13 Uhr): 3. Juli, Tag nach Thanksgiving, 24. Dezember
  const kurz = k => { const t = k.slice(4, 8), d = +t.slice(2); return t === '0703' || t === '1224' || t.slice(0, 2) === '11' && d > 22 && d < 30 && new Date(zahl(k.slice(0, 8))).getUTCDay() === 5; };
  const offen = (b, us) => { const m = +b.k.slice(8, 12); return m >= 930 && m < (kurz(b.k) ? 1300 : us); };
  function gruppen(a) { const M = new Map(); for (const b of a) { const d = handelstag(b); if (!M.has(d)) M.set(d, []); M.get(d).push(b); } return [...M]; }
  // Ein Kurs steht am Ende seines Abschnitts, der allererste am Anfang
  const punkte = (a, takt) => a.length ? [[a[0].t, a[0].o || a[0].c], ...a.map(b => [Math.min(b.t + takt, Date.now()), b.c])] : [];
  function duenn(p, max) { if (p.length <= max) return p; const s = Math.ceil(p.length / max), n = p.length - 1; return p.filter((x, i) => !i || (n - i) % s === 0); }
  const datum = k => new Date(+k.slice(0, 4), +k.slice(4, 6) - 1, +k.slice(6, 8), 12).getTime();
  const strich = k => k.slice(0, 4) + '-' + k.slice(4, 6) + '-' + k.slice(6, 8);

  async function laden(s, z) {
    const q = quelle(s), jetzt = Date.now(); if (!q) throw new Error('kein Verlauf');
    if (q.b) return krypto(q.b, z);
    if (z === '1D' || z === '5D') {
      const takt = z === '1D' ? (q.rund ? 10 : 5) : (q.rund ? 60 : 30);
      const lies = async tage => { let a = putzen(await cnbc(q.c, takt === 60 ? '1H' : takt + 'M', jetzt - tage * T), takt * MIN, q.rund); if (q.us) a = a.filter(b => offen(b, q.us)); return gruppen(a).map(x => [x[0], q.rund ? x[1] : ende(x[1])]).filter(x => x[1].length > 1); };
      const tl = z === '1D' && !q.rund ? cnbc(q.c, '1D', jetzt - 24 * T).catch(() => []) : null;
      let G = await lies(z === '1D' ? 4 : 9); if (G.length < (z === '1D' ? 1 : 4)) G = await lies(z === '1D' ? 13 : 20);
      if (!G.length) throw new Error('keine Kurse');
      if (z === '5D') { const p = duenn(punkte(G.slice(-5).flatMap(x => x[1]), takt * MIN), 220); return { p, base: p[0][1], art: 'tag' }; }
      // Nur ein paar Kurse kurz vor dem Feiertag: lieber den letzten ganzen Tag zeigen
      if (q.rund) while (G.length > 1 && G[G.length - 1][1].length < 12 && jetzt - G[G.length - 1][1].slice(-1)[0].t > 3 * 36e5) G.pop();
      const [tag, a] = G[G.length - 1], L = tl ? await tl : [], alt = L.filter(b => strich(b.k) < tag).pop(), zu = L.find(b => strich(b.k) === tag);
      const p = punkte(a, takt * MIN), v = G[G.length - 2]?.[1].slice(-1)[0];
      if (zu && jetzt - p[p.length - 1][0] > 20 * MIN) p[p.length - 1][1] = zu.c; // Börse ist zu: Ende ist der offizielle Schlusskurs
      return { p, base: alt?.c ?? v?.c ?? p[0][1], tag, art: 'uhr' };
    }
    if (z === '1M') { const d = new Date(); d.setMonth(d.getMonth() - 1); let a = putzen(await cnbc(q.c, '1H', +d), 60 * MIN, 0); if (q.us) a = a.filter(b => offen({ k: b.k.slice(0, 10) + '59' }, q.us));
      const p = duenn(punkte(a, 60 * MIN), 240); if (p.length < 2) throw new Error('keine Kurse'); return { p, base: p[0][1], art: 'tag' }; }
    const [takt, von, art] = { '12M': ['1D', jetzt - 366 * T, 'datum'], '60M': ['1W', jetzt - 1827 * T, 'datum'], 'ALL': ['1MO', Date.UTC(1970, 0, 2), 'monat'] }[z];
    let a = await cnbc(q.c, takt, von); if (takt === '1D') a = a.filter(b => new Date(datum(b.k)).getDay() % 6);
    const p = duenn(a, 420).map(b => { let t = datum(b.k); if (takt === '1W') t += 5 * T; else if (takt === '1MO') { const d = new Date(t); t = +new Date(d.getFullYear(), d.getMonth() + 1, 0, 12); } return [Math.min(t, jetzt), b.c]; });
    if (p.length < 2) throw new Error('keine Kurse');
    return { p, base: p[0][1], art };
  }
  async function krypto(b, z) {
    const [sek, n, art, max] = { '1D': [600, 0, 'uhr', 400], '5D': [3600, 168, 'tag', 220], '1M': [14400, 186, 'tag', 220], '12M': [86400, 366, 'datum', 400], '60M': [259200, 609, 'datum', 320], 'ALL': [259200, 1000, 'datum', 340] }[z];
    if (z === '1D') { // wie TradingView: der Tag beginnt um 0 Uhr Weltzeit
      const a = await bitstamp(b, 300, 300), tag = new Date().toISOString().slice(0, 10); let h = a.filter(x => handelstag(x) === tag), v = a.filter(x => handelstag(x) < tag).pop();
      if (h.length < 2) h = a.slice(-288); const p = punkte(h, 5 * MIN); if (p.length < 2) throw new Error('keine Kurse'); return { p: duenn(p, 200), base: v?.c ?? p[0][1], tag, art };
    }
    const p = duenn(punkte(await bitstamp(b, sek, n), sek * 1e3), max); if (p.length < 2) throw new Error('keine Kurse');
    return { p, base: p[0][1], art };
  }
  g.KURVEN = { quelle, laden, duenn, _: { putzen, ende, gruppen, handelstag, punkte } };
})(typeof window !== 'undefined' ? window : globalThis);
