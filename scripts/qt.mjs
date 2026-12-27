import './kurven.js';import {readFileSync} from 'fs';let n=0;
const K=globalThis.KURVEN,zeig=(t,m)=>console.log(`::notice title=${String(++n).padStart(2,'0')} ${t}::${String(m).replace(/\r?\n/g,' ').replace(/%/g,'%25').slice(0,20000)}`),w=ms=>new Promise(f=>setTimeout(f,ms));
const c=JSON.parse(readFileSync('config.json'));const S=[...new Set([...c.markets.map(m=>m.s),'CN50','DXY','ETH-EUR',...c.extraSymbols])];
const z2=t=>new Date(t).toLocaleString('de-DE',{timeZone:'Europe/Berlin',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}).replace(', ','_');
const ein=async(s,z)=>{try{const r=await K.laden(s,z);const p=r.p;return `${z} ${p.length} ${z2(p[0][0])}→${z2(p.at(-1)[0])} ${p[0][1]}→${p.at(-1)[1]} b${r.base} ${((p.at(-1)[1]/r.base-1)*100).toFixed(2)}%`}catch(e){return z+' FEHLER '+e.message}};
const a=[],f=[];for(const s of S){const q=K.quelle(s);if(!q){f.push(s+' keine Quelle');continue}const r=await ein(s,'1D');a.push(s+' ['+(q.c||q.b)+'] '+r);await w(60)}
zeig('ohne',f.join(' ; '));zeig('1D',a.slice(0,45).join(' ; '));zeig('1D b',a.slice(45).join(' ; '));
const b=[];for(const s of ['^GDAXI','^MDAXI','^GSPC','^VIX','^N225','^HSI','GC=F','BZ=F','EURUSD=X','DXY','BTC-EUR','SAP.DE','NVDA','BRK-B','CN50','ENR.DE'])for(const z of ['5D','1M','12M','60M','ALL']){b.push(s+' '+await ein(s,z));await w(60)}
zeig('lang',b.join(' ; '));
const r=await fetch('https://ts-api.cnbc.com/harmony/app/bars/.GDAXI/5M/20260706000000/20260708000000/adjusted/EST5EDT.json').then(r=>r.json());const x=r.barData.priceBars;zeig('Sommer',[x[0],x.at(-1)].map(b=>b.tradeTime+' '+new Date(b.tradeTimeinMills).toISOString()).join(' ')+' '+x.length);
const t=[];for(const s of ['NOVO.B-DK','NOVOB-DK','NOVO-B-DK','NOVO B-DK','NVO','.ATX','.ATXF','.BSESN','.JKSE','.BSE30']){const r=await fetch(`https://ts-api.cnbc.com/harmony/app/bars/${encodeURIComponent(s)}/1D/20261201000000/20261228000000/adjusted/EST5EDT.json`).then(r=>r.json()).catch(e=>({}));t.push(s+' '+(r.barData?.priceBars?.length||0)+' '+(r.barData?.priceBars?.at(-1)?.close||''))}zeig('andere Namen',t.join(' ; '));
