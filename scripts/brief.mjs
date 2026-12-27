// Vorrat für das Briefing: Meldungen vor 06:00 bzw. 18:00 Uhr aufheben, auch wenn sie später aus der normalen Liste fallen.
// So ist das Morgenbriefing vollständig, wenn man die App erst mittags öffnet.
import fs from 'node:fs/promises';

// Die Uhrzeiten stehen nur einmal: BR_H in index.html
export async function hours(file = 'index.html') {
  const m = /BR_H=\{mo:(\d+),ab:(\d+)\}/.exec(await fs.readFile(file, 'utf8'));
  if (!m) throw new Error('BR_H fehlt in ' + file);
  return [+m[1], +m[2]];
}
// Letzter Zeitpunkt vor jetzt, zu dem in Deutschland ein Briefing fällig war
export function cutOf(now, hs) {
  const f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', hour: 'numeric', hourCycle: 'h23' });
  for (let t = Math.floor(now / 36e5) * 36e5; ; t -= 36e5) if (hs.includes(+f.format(t))) return t;
}
export const MAX = 100;
export const inWindow = (i, cut) => i.cat !== 'sq' && i.t <= cut && i.t > cut - 864e5;
// Neue Meldungen und der Vorrat vom letzten Abruf zusammen, je Bereich höchstens MAX
export function pool(fresh, old, cut, weg = new Set()) {
  const seen = new Set(), n = {}, out = [];
  for (const i of [...(old && old.cut === cut ? old.items : []), ...fresh]) {
    if (seen.has(i.link) || weg.has(i.link) || !inWindow(i, cut) || (n[i.cat] || 0) >= MAX) continue;
    seen.add(i.link); n[i.cat] = (n[i.cat] || 0) + 1; out.push(i);
  }
  return { cut, items: out };
}
