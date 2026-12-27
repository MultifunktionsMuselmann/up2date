const O='https://multifunktionsmuselmann.github.io';let n=0;
const zeig=(t,m)=>console.log(`::notice title=${String(++n).padStart(2,'0')} ${t}::${String(m).replace(/\r?\n/g,' ').replace(/%/g,'%25').slice(0,9000)}`);
const g=async(u)=>{const r=await fetch(u,{headers:{origin:O,referer:O+'/','user-agent':'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1'},signal:AbortSignal.timeout(15000)});return {s:r.status,c:r.headers.get('access-control-allow-origin'),k:r.headers.get('cache-control'),t:await r.text()}};
const w=ms=>new Promise(f=>setTimeout(f,ms));
const out=[];
for(const s of ['.GDAXI','NVDA','SAP-DE','EUR='])for(const [i,a,b] of [['1M','20261223','20261228'],['5M','20261220','20261228'],['5M','20261201','20261203'],['10M','20261218','20261228'],['30M','20261127','20261228'],['60M','20261127','20261228'],['1H','20261127','20261228'],['1D','20251227','20261228'],['1W','20211227','20261228'],['1MO','20000101','20261228']]){
  try{const r=await g(`https://ts-api.cnbc.com/harmony/app/bars/${encodeURIComponent(s)}/${i}/${a}000000/${b}000000/adjusted/EST5EDT.json`);let x=[];try{x=JSON.parse(r.t).barData.priceBars||[]}catch{}
  out.push([s,i,a,r.s,r.c,r.k,x.length,x[0]?.tradeTime,x[1]?.tradeTime,x.at(-1)?.tradeTime,x.at(-1)?.close,x.length?'':r.t.slice(0,80)].join(' '))}catch(e){out.push(s+i+' '+e.message)}await w(100)}
zeig('bars',out.join(' ; '));
const S='NVDA BRK.B MC-FR ASML-NL NOVO.B-DK NESN-CH RO-CH SHEL-GB TSM P911-DE HNR1-DE HEI-DE ENR-DE XAU= XAG= EURUSD= BTC= ETH= BTC.CB= .TX60 .FTMIB ENI-IT SAN-ES 7203.T-JP RY-CA AAPL BABA VOLV.B-SE'.split(' ');
const r=await g('https://quote.cnbc.com/quote-html-webservice/restQuote/symbolType/symbol?requestMethod=itv&noform=1&partnerId=2&fund=1&exthrs=1&output=json&symbols='+S.map(encodeURIComponent).join('|'));
zeig('Kurse',JSON.parse(r.t).FormattedQuoteResult.FormattedQuote.map(x=>[x.symbol,x.code,x.name,x.last,x.change_pct,x.last_time,x.realTime,x.currencyCode].join(',')).join(' ; '));
const roh=[];for(const s of ['NVDA','SAP-DE','.DJI','.VIX','.N225','XAU=']){const r=await g('https://ts-api.cnbc.com/harmony/app/charts/5D.json?symbol='+encodeURIComponent(s));let b=[];try{b=JSON.parse(r.t).barData.priceBars}catch{}
  const t=[];let v=null;for(const x of b){const k=x.tradeTime.slice(6,12);if(!v||x.tradeTimeinMills-v.tradeTimeinMills>9e5)t.push('| '+k+' '+x.close);v=x;}roh.push(s+' '+b.length+' '+t.join(' ')+' ENDE '+v?.tradeTime.slice(6,12)+' '+v?.close)}
zeig('Lücken',roh.join(' ;; '));
const r5=await g('https://ts-api.cnbc.com/harmony/app/charts/1D.json?symbol=EURGBP=');const j=JSON.parse(r5.t).barData;zeig('1D Beispiel',j.priceBars.length+' '+JSON.stringify(j).slice(0,300)+' … '+JSON.stringify(j.priceBars.slice(-2))+' jetzt '+new Date().toISOString());
