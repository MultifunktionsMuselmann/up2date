// Vorrat für das Briefing: Meldungen bis 09:00 bzw. 20:00 Uhr aufheben, auch wenn sie später aus der normalen Liste fallen.
// So ist das Morgenbriefing vollständig, wenn man die App erst mittags öffnet.
import fs from 'node:fs/promises';

// Die Zeitfenster stehen nur einmal: BR_Z in index.html, z. B. {mo:[6,9],ab:[18,20]}
export async function hours(file = 'index.html') {
  const m = /BR_Z=\{mo:\[(\d+),(\d+)\],ab:\[(\d+),(\d+)\]\}/.exec(await fs.readFile(file, 'utf8'));
  if (!m) throw new Error('BR_Z fehlt in ' + file);
  return [[+m[1], +m[2]], [+m[3], +m[4]]];
}
// Ende des Zeitfensters, zu dem das aktuelle Briefing gehört (deutsche Zeit). Morgens um 7 also 9 Uhr, mittags ebenfalls 9 Uhr.
export function cutOf(now, zs) {
  const f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', hour: 'numeric', hourCycle: 'h23' });
  for (let t = Math.floor(now / 36e5) * 36e5; ; t -= 36e5) { const z = zs.find(z => z[0] === +f.format(t)); if (z) return t + (z[1] - z[0]) * 36e5; }
}
export const MAX = 140;
export const inWindow = (i, cut) => (i.cat === 'de' || i.cat === 'en' || i.cat === 'welt') && i.t <= cut && i.t > cut - 864e5;
// Neue Meldungen und der Vorrat vom letzten Abruf zusammen, je Bereich höchstens MAX
export function pool(fresh, old, cut, weg = new Set()) {
  const seen = new Set(), n = {}, out = [], alt = old && old.cut === cut ? old.items : [], ab = new Map(alt.map(i => [i.link, i]));
  // Der beste Platz auf einer Startseite während des Zeitfensters zählt
  for (const i of fresh) { const o = ab.get(i.link); if (o && i.top != null) o.top = Math.min(o.top ?? 99, i.top); }
  for (const i of [...alt, ...fresh]) {
    if (i.cat === 'welt') i.cat = 'de';
    if (seen.has(i.link) || weg.has(i.link) || !inWindow(i, cut) || (n[i.cat] || 0) >= MAX) continue;
    seen.add(i.link); n[i.cat] = (n[i.cat] || 0) + 1; out.push(i);
  }
  return { cut, items: out };
}
