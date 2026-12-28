import * as T from './texte.mjs';let n=0;
const zeig=(t,m)=>console.log(`::notice title=${String(++n).padStart(2,'0')} ${t}::${String(m).replace(/\r?\n/g,' ').replace(/%/g,'%25').slice(0,3900)}`);
const a=await T.auswahl(0),L=[...a.p.wichtig,...a.p.de,...a.p.en].filter(i=>/Giffey|Japan|Leverkusen|Ukraine|Nahost|Kamerun|Himalaya|Hezbollah|Sudan/.test(i.title)).slice(0,8);const o=[];let z0=Date.now();
for(const i of L){if(Date.now()-z0>12*6e4)break;const t=Date.now();try{const r=await T.fasse(i);o.push(`${((Date.now()-t)/1e3).toFixed(0)}s [${i.title.slice(0,60)}] VOR: ${r.vor||'-'} NACH: ${r.s||'### '+r.fehler} ${r.k||''}`+(/Giffey/.test(i.title)?' QUELLE: '+r.q.slice(0,900):''))}catch(e){o.push('### '+e.message)}
if(o.length===3){zeig('x',o.join(' ;; '));o.length=0}}
if(o.length)zeig('gesamt '+((Date.now()-z0)/1e3).toFixed(0)+'s',o.join(' ;; '));
