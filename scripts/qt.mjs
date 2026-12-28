import * as T from './texte.mjs';let n=0;
const zeig=(t,m)=>console.log(`::notice title=${String(++n).padStart(2,'0')} ${t}::${String(m).replace(/\r?\n/g,' ').replace(/%/g,'%25').slice(0,3900)}`);
const M=process.env.MODELL.split('/')[1].slice(0,22),a=await T.auswahl(0);const L=[...a.p.wichtig.slice(0,3),a.p.de[0],...a.p.en.slice(0,2)];const o=[];let z0=Date.now();
for(const i of L){const t=Date.now(),r=await T.fasse(i);o.push(`${((Date.now()-t)/1e3).toFixed(0)}s ein ${r.u?.prompt_tokens} aus ${r.u?.completion_tokens} (${r.z?.predicted_per_second?.toFixed(1)} t/s) [${i.title.slice(0,70)}] ${r.s||'### '+r.fehler}`)}
zeig(M+' gesamt '+((Date.now()-z0)/1e3).toFixed(0)+'s',o.join(' ;; '));
