import { XMLParser } from 'fast-xml-parser';let n=0;
const zeig=(t,m)=>{m=String(m).replace(/\r?\n/g,' ').replace(/%/g,'%25');for(let k=0;k<m.length&&k<12000;k+=4000)console.log(`::notice title=${String(++n).padStart(2,'0')} ${t}::${m.slice(k,k+4000)}`)};
const get=async u=>(await fetch(u,{headers:{'user-agent':'Mozilla/5.0 (compatible; up2date-newsreader/1.0)'},signal:AbortSignal.timeout(15000)})).text();
const k=await get('https://www.koha.net/rss');zeig('koha',k.slice(k.indexOf('<item>'),k.indexOf('<item>')+2500));
for(const u of ['https://telegrafi.com/feed/','https://www.vizionplus.tv/feed/','https://abcnews.al/feed/','https://euronews.al/feed/']){const t=await get(u);zeig(u,[...t.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(m=>(m[1].match(/<title>([\s\S]*?)<\/title>/)||[])[1]?.slice(0,40)+' => '+[...m[1].matchAll(/<category>([\s\S]*?)<\/category>/g)].map(c=>c[1].replace(/<!\[CDATA\[|\]\]>/g,'')).slice(0,6).join(',')).join(' ;; '))}
